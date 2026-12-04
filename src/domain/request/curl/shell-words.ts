export interface ShellCommand {
  words: string[];
  /** The first variable or command the shell would have filled in, as typed. */
  variable: string | null;
  /** Something other than white space follows the command, such as a pipe. */
  hasMore: boolean;
}

export type ShellResult =
  { ok: true; command: ShellCommand } | { ok: false; message: string };

const UNFINISHED: ShellResult = {
  ok: false,
  message: "A quote in the command is never closed. Copy the whole command.",
};

/** Splits the first command in the text into words, as bash or cmd would. Runs and fills in nothing. */
export function splitCommand(text: string): ShellResult {
  const lines = text.replace(/\r\n/g, "\n");
  return isCmd(lines) ? splitCmd(lines) : splitBash(lines);
}

/** In cmd, a caret escapes quotes and line ends. Bash has no use for one there. */
function isCmd(text: string): boolean {
  if (/^[^'"]*\^"/.test(text)) return true;
  return /\s\^[ \t]*$/m.test(text) && !/\s\\$/m.test(text);
}

/**
 * Whether an operator ends the command here. An `&` inside a word is kept,
 * because a URL with several parameters is often pasted without quotes.
 */
function endsCommand(text: string, index: number): boolean {
  const char = text.charAt(index);
  if (char === "&") return /^[\s&>]?$/.test(text.charAt(index + 1));
  return char !== "" && "|;<>\n".includes(char);
}

function hasMoreAfter(text: string, index: number): boolean {
  return text.slice(index).trim() !== "";
}

function splitBash(text: string): ShellResult {
  const words: string[] = [];
  let variable: string | null = null;
  let word = "";
  // Separate from `word`, because '' is a word too.
  let inWord = false;
  let index = 0;

  function append(part: string) {
    word += part;
    inWord = true;
  }

  function endWord() {
    if (inWord) words.push(word);
    word = "";
    inWord = false;
  }

  /** Keeps `$NAME`, `${NAME}`, `$(command)`, and `` `command` `` as typed. */
  function appendExpansion(): boolean {
    const end = expansionEnd(text, index);
    if (end === index) return false;
    const typed = text.slice(index, end);
    variable ??= /^(?:\$\(|`)/.test(typed) ? "$(…)" : typed;
    append(typed);
    index = end;
    return true;
  }

  while (index < text.length) {
    const char = text.charAt(index);
    const next = text.charAt(index + 1);

    if (char === "\\") {
      // Before a line end, a backslash continues the command on the next line.
      if (next !== "\n" && next !== "") append(next);
      index += 2;
    } else if (char === "'") {
      const end = text.indexOf("'", index + 1);
      if (end === -1) return UNFINISHED;
      append(text.slice(index + 1, end));
      index = end + 1;
    } else if (char === "$" && next === "'") {
      const end = ansiEnd(text, index + 2);
      if (end === -1) return UNFINISHED;
      append(decodeAnsi(text.slice(index + 2, end)));
      index = end + 1;
    } else if (char === '"') {
      append("");
      index += 1;
      while (text.charAt(index) !== '"') {
        if (index >= text.length) return UNFINISHED;
        const escaped = text.charAt(index + 1);
        if (
          text.charAt(index) === "\\" &&
          escaped !== "" &&
          '"\\$`\n'.includes(escaped)
        ) {
          if (escaped !== "\n") append(escaped);
          index += 2;
        } else if (!appendExpansion()) {
          append(text.charAt(index));
          index += 1;
        }
      }
      index += 1;
    } else if (endsCommand(text, index)) {
      // The number in `2>file` belongs to the redirection.
      if ((char === ">" || char === "<") && /^\d$/.test(word)) inWord = false;
      break;
    } else if (char === " " || char === "\t") {
      endWord();
      index += 1;
    } else if (char === "#" && !inWord) {
      const end = text.indexOf("\n", index);
      index = end === -1 ? text.length : end;
    } else if (!appendExpansion()) {
      append(char);
      index += 1;
    }
  }

  endWord();
  return {
    ok: true,
    command: { words, variable, hasMore: hasMoreAfter(text, index) },
  };
}

/** The index after the expansion that starts at `start`, or `start` when there is none. */
function expansionEnd(text: string, start: number): number {
  const char = text.charAt(start);
  if (char === "`") {
    const end = text.indexOf("`", start + 1);
    return end === -1 ? start : end + 1;
  }
  if (char !== "$") return start;

  if (text.charAt(start + 1) === "(") {
    let depth = 0;
    for (let index = start + 1; index < text.length; index++) {
      if (text.charAt(index) === "(") depth += 1;
      if (text.charAt(index) === ")") depth -= 1;
      if (depth === 0) return index + 1;
    }
    return start;
  }
  const name = /^\$(?:\w+|\{[^}]*\})/.exec(text.slice(start, start + 200));
  return name ? start + name[0].length : start;
}

/** The index of the quote that closes a `$'…'` string, or -1. */
function ansiEnd(text: string, start: number): number {
  for (let index = start; index < text.length; index++) {
    if (text.charAt(index) === "'") return index;
    if (text.charAt(index) === "\\") index += 1;
  }
  return -1;
}

const ANSI_ESCAPES = new Map([
  ["a", "\x07"],
  ["b", "\b"],
  ["e", "\x1b"],
  ["E", "\x1b"],
  ["f", "\f"],
  ["n", "\n"],
  ["r", "\r"],
  ["t", "\t"],
  ["v", "\v"],
  ["\\", "\\"],
  ["'", "'"],
  ['"', '"'],
  ["?", "?"],
]);

/** The content of a `$'…'` string, which browsers use for quotes and control characters. */
function decodeAnsi(text: string): string {
  return text.replace(
    /((?:\\x[0-9a-fA-F]{1,2}|\\[0-7]{1,3})+)|\\u([0-9a-fA-F]{1,4})|\\U([0-9a-fA-F]{1,8})|\\([^])/g,
    (
      typed: string,
      bytes: string | undefined,
      short: string | undefined,
      long: string | undefined,
      letter: string | undefined,
    ) => {
      // Several bytes can make up one character.
      if (bytes !== undefined) return decodeBytes(bytes);
      const hex = short ?? long;
      if (hex !== undefined) {
        const codePoint = parseInt(hex, 16);
        return codePoint <= 0x10ffff
          ? String.fromCodePoint(codePoint)
          : "\ufffd";
      }
      return ANSI_ESCAPES.get(letter ?? "") ?? typed;
    },
  );
}

function decodeBytes(escapes: string): string {
  const bytes = Array.from(
    escapes.matchAll(/\\x([0-9a-fA-F]+)|\\([0-7]+)/g),
    ([, hex, octal]) =>
      hex === undefined ? parseInt(octal ?? "0", 8) : parseInt(hex, 16),
  );
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(
    new Uint8Array(bytes),
  );
}

function splitCmd(text: string): ShellResult {
  let line = "";
  let inQuotes = false;
  let index = 0;

  // First cmd itself: it takes the carets away and finds the end of the command.
  while (index < text.length) {
    const char = text.charAt(index);
    if (char === "^" && !inQuotes) {
      // At a line end, the caret also takes the line break away and escapes what follows it.
      if (text.charAt(index + 1) === "\n") index += 1;
      line += text.charAt(index + 1);
      index += 2;
      continue;
    }
    if (char === '"') inQuotes = !inQuotes;
    if (char === "\n" || (!inQuotes && endsCommand(text, index))) break;
    line += char;
    index += 1;
  }

  const words = splitWindowsArguments(line);
  if (words === null) return UNFINISHED;
  return {
    ok: true,
    command: {
      words,
      // At least three characters, so that percent-encoded text doesn't match.
      variable: /%[A-Z_][A-Z0-9_]{2,}%/.exec(line)?.[0] ?? null,
      hasMore: hasMoreAfter(text, index),
    },
  };
}

/** Then the program: the rules of the Microsoft C runtime for quotes and backslashes. */
function splitWindowsArguments(line: string): string[] | null {
  const words: string[] = [];
  let word = "";
  let inWord = false;
  let inQuotes = false;
  let index = 0;

  while (index < line.length) {
    const char = line.charAt(index);
    if ((char === " " || char === "\t") && !inQuotes) {
      if (inWord) words.push(word);
      word = "";
      inWord = false;
      index += 1;
      continue;
    }

    inWord = true;
    if (char === "\\") {
      let count = 1;
      while (line.charAt(index + count) === "\\") count += 1;
      index += count;
      // Backslashes are only special in front of a quote.
      if (line.charAt(index) === '"') {
        word += "\\".repeat(Math.floor(count / 2));
        if (count % 2 === 1) {
          word += '"';
          index += 1;
        }
      } else {
        word += "\\".repeat(count);
      }
    } else if (char === '"') {
      if (inQuotes && line.charAt(index + 1) === '"') {
        word += '"';
        index += 2;
      } else {
        inQuotes = !inQuotes;
        index += 1;
      }
    } else {
      word += char;
      index += 1;
    }
  }

  if (inQuotes) return null;
  if (inWord) words.push(word);
  return words;
}
