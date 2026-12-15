"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpFromLineIcon, PlusIcon } from "lucide-react";
import { Suspense, useRef, useState, type KeyboardEvent } from "react";
import { useForm, useFormState, type FieldErrors } from "react-hook-form";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { toCurl } from "@/domain/request/curl/export-curl";
import { importCurl } from "@/domain/request/curl/import-curl";
import { prepareRequest } from "@/domain/request/prepare-request";
import { requestSchema, type RequestConfig } from "@/domain/request/schema";
import { TEMPLATE_ERROR_MESSAGES } from "@/domain/templates/errors";
import { hasTemplateUrl } from "@/domain/templates/model";
import type { Executor } from "@/execution/contract/executor";
import type { PublicApi } from "@/features/guide/public-apis";
import { HistoryList } from "@/features/history/components/history-list";
import { outcomeOf, type HistoryEntry } from "@/features/history/history";
import { useHistory } from "@/features/history/use-history";
import {
  TemplateSaveActions,
  type PendingSave,
} from "@/features/templates/components/template-save-actions";
import { TemplatesPanel } from "@/features/templates/components/templates-panel";
import {
  useTemplates,
  type TemplateServices,
} from "@/features/templates/hooks/use-templates";
import { CurlMenu } from "./components/curl-menu";
import {
  EditorSource,
  type EditorContent,
  type EditorNotice,
} from "./components/editor-source";
import { FinalUrlPreview } from "./components/final-url-preview";
import {
  ImportCurlDialog,
  type CurlDraft,
  type SuccessfulImport,
} from "./components/import-curl-dialog";
import { ImportNotes } from "./components/import-notes";
import { ReplaceEditsDialog } from "./components/replace-edits-dialog";
import { RequestBar } from "./components/request-bar";
import { RequestTabs } from "./components/request-tabs";
import { ResponseInspector } from "./components/response/response-inspector";
import { SidePanel } from "./components/side-panel";
import { SplitPane } from "./components/split-pane";
import { StrategySelect } from "./components/strategy-select";
import { DEFAULT_REQUEST } from "./default-request";
import {
  firstErrorMessage,
  tabToShowForErrors,
  type RequestTab,
} from "./first-error-tab";
import { useExecution } from "./hooks/use-execution";
import { useLeaveWarning } from "./hooks/use-leave-warning";
import { useReplaceConfirmation } from "./hooks/use-replace-confirmation";
import { SampleLoader } from "./sample-loader";

/**
 * A plain reset forgets every field and relies on a re-render to register them
 * again. React Compiler memoizes `register`, so that never happens and the
 * inputs would stay disconnected from the form.
 */
const KEEP_FIELDS = { keepFieldsRef: true } as const;

/** Marks the URL error of a refused save, which Send's validation does not set or clear. */
const SAVE_REFUSED = "saveRefused";

/** Where the editor's content came from. A template is kept by id, because it can be renamed. */
type EditorOrigin =
  | { kind: "new" }
  | { kind: "template"; id: string }
  | { kind: "sample"; name: string }
  | { kind: "history"; entry: HistoryEntry };

interface PlaygroundProps {
  /** Injected by tests; the page uses the executor of the chosen strategy. */
  executor?: Executor;
  /** Injected by tests; the page uses IndexedDB. Must keep the same identity between renders. */
  templateServices?: TemplateServices;
}

export function Playground({ executor, templateServices }: PlaygroundProps) {
  const { state, send, cancel, clear } = useExecution(executor);
  const templates = useTemplates(templateServices);
  const history = useHistory();
  const form = useForm<RequestConfig>({
    resolver: zodResolver(requestSchema),
    defaultValues: DEFAULT_REQUEST,
  });
  // reset() makes what was loaded or saved the form's defaults, so isDirty means "differs from that".
  const { isDirty, errors } = useFormState({ control: form.control });

  const [activeTab, setActiveTab] = useState<RequestTab>("params");
  const [origin, setOrigin] = useState<EditorOrigin>({ kind: "new" });
  // Imported, or its template was deleted: the content is saved nowhere even if nobody edited it.
  const [onlyCopy, setOnlyCopy] = useState(false);
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const confirmation = useReplaceConfirmation();
  const [actionError, setActionError] = useState<string | null>(null);
  const [importNotes, setImportNotes] = useState<readonly string[]>([]);
  const [curlDraft, setCurlDraft] = useState<CurlDraft | null>(null);
  // The attempt makes the same problem a new announcement after another try.
  const [refused, setRefused] = useState({
    attempt: 0,
    outcome: "",
    problem: "",
  });
  const stillRefused =
    refused.problem !== "" && refused.problem === firstErrorMessage(errors);
  const templatesTabRef = useRef<HTMLButtonElement>(null);
  const historyTabRef = useRef<HTMLButtonElement>(null);
  // Changes whenever the editor gets other content, so a save that finishes later can tell.
  const editorContent = useRef(0);
  const loadedId = origin.kind === "template" ? origin.id : null;
  const loaded =
    templates.templates.find((template) => template.id === loadedId) ?? null;
  const loadedEntry =
    origin.kind === "history" &&
    history.entries.some(({ id }) => id === origin.entry.id)
      ? origin.entry
      : null;
  // An entry that left the history is kept nowhere else, like a deleted template.
  const unsaved =
    isDirty || onlyCopy || (origin.kind === "history" && loadedEntry === null);
  useLeaveWarning(unsaved);
  const content: EditorContent = loaded
    ? { kind: "template", name: loaded.name }
    : origin.kind === "sample"
      ? origin
      : { kind: loadedEntry ? "history" : "new" };

  function showErrors(errors: FieldErrors<RequestConfig>, outcome: string) {
    setActiveTab((current) => tabToShowForErrors(errors, current));
    setRefused(({ attempt }) => ({
      attempt: attempt + 1,
      outcome,
      problem: firstErrorMessage(errors) ?? "",
    }));
  }

  /** An entry sent again still comes from the encrypted template it was first sent from. */
  function encryptedSource(): string | null {
    if (origin.kind === "history") return origin.entry.encryptedTemplateId;
    return loaded?.encrypted ? loaded.id : null;
  }

  function sendAndRecord(request: RequestConfig) {
    const encryptedTemplateId = encryptedSource();
    void send(request, (result, sentAt) =>
      history.add({
        request,
        sentAt,
        outcome: outcomeOf(result),
        encryptedTemplateId,
      }),
    );
  }

  const onSubmit = form.handleSubmit(
    (request) => sendAndRecord(request),
    (errors) => showErrors(errors, "Request not sent."),
  );

  async function confirmReplace(consequence: string): Promise<boolean> {
    if (!unsaved) return true;
    return confirmation.ask(
      `The request in the editor has changes that aren't saved. ${consequence}`,
    );
  }

  function loadRequest(
    request: RequestConfig,
    from: EditorOrigin,
    message: EditorNotice,
  ) {
    editorContent.current += 1;
    form.reset(request, KEEP_FIELDS);
    setOrigin(from);
    setOnlyCopy(false);
    setNotice(message);
    setActionError(null);
    setImportNotes([]);
    setActiveTab(request.body.type === "none" ? "params" : "body");
  }

  async function loadSample(api: PublicApi) {
    const confirmed = await confirmReplace(
      `Loading the ${api.name} sample replaces them.`,
    );
    if (!confirmed) return;
    loadRequest(
      api.sample,
      { kind: "sample", name: api.name },
      { label: "Loaded", text: "Sample loaded into the editor" },
    );
  }

  async function loadFromHistory(entry: HistoryEntry) {
    const confirmed = await confirmReplace(
      "Loading the request from the history replaces them.",
    );
    if (!confirmed) return;
    loadRequest(
      entry.request,
      { kind: "history", entry },
      { label: "Loaded", text: "Request loaded from the history" },
    );
  }

  async function startNewRequest() {
    if (!(await confirmReplace("Starting a new request clears them."))) return;
    loadRequest(
      DEFAULT_REQUEST,
      { kind: "new" },
      { label: "Cleared", text: "Started a new request" },
    );
    form.setFocus("url");
  }

  async function loadImport({
    request,
    notes,
  }: SuccessfulImport): Promise<boolean> {
    const confirmed = await confirmReplace(
      "Importing the command replaces them.",
    );
    if (!confirmed) return false;
    loadRequest(
      // A command does not say where it is sent from, so that stays as chosen (ADR-005).
      { ...request, strategy: form.getValues("strategy") },
      { kind: "new" },
      {
        label: "Imported",
        text: ["Command imported into the editor.", ...notes].join(" "),
      },
    );
    setOnlyCopy(true);
    setImportNotes(notes);
    return true;
  }

  function pasteCurl(command: string) {
    const result = importCurl(command);
    if (result.ok) void loadImport(result);
    else setCurlDraft({ command, error: result.message });
  }

  /** Returns false when the request has errors. */
  function copyAsCurl(): boolean {
    setActionError(null);
    const request = requestSchema.safeParse(form.getValues());
    if (!request.success) return false;
    const command = toCurl(prepareRequest(request.data));
    if (command === null) {
      setActionError(
        "The body has a null character, which a command can't hold.",
      );
    } else {
      void copyCommand(command);
    }
    return true;
  }

  async function copyCommand(command: string) {
    try {
      // Throws when the Clipboard API is missing, as on insecure origins.
      await navigator.clipboard.writeText(command);
      setNotice({ label: "Copied", text: "Copied as cURL" });
    } catch {
      setActionError("The browser did not allow copying the command.");
    }
  }

  function detachTemplate(id: string, reason: "locked" | "deleted") {
    history.forgetTemplate(id);
    if (id !== loadedId) return;
    editorContent.current += 1;
    setOrigin({ kind: "new" });
    if (reason === "deleted") setOnlyCopy(true);
  }

  function sendWithShortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    // Dialogs opened from the panel are elsewhere on the page, but React still passes their events up here.
    if (!(event.target instanceof Node)) return;
    if (!event.currentTarget.contains(event.target)) return;
    // Otherwise the focused button would be pressed, or the form sent twice.
    event.preventDefault();
    if (!event.repeat) void onSubmit();
  }

  /** A template needs a URL. A refused save is shown like a refused Send (ADR-050). */
  function checkSave(): boolean {
    if (hasTemplateUrl(form.getValues("url"))) return true;
    const message = TEMPLATE_ERROR_MESSAGES.URL_REQUIRED;
    form.setError(
      "url",
      { type: SAVE_REFUSED, message },
      { shouldFocus: true },
    );
    setRefused(({ attempt }) => ({
      attempt: attempt + 1,
      outcome: "Template not saved.",
      problem: message,
    }));
    return false;
  }

  /** Before a Send, nothing validates while typing, so the save's message is removed here. */
  function clearSaveRefusal(url: string) {
    if (!hasTemplateUrl(url)) return;
    if (form.getFieldState("url").error?.type !== SAVE_REFUSED) return;
    form.clearErrors("url");
  }

  /** Saving takes a moment, and the user can keep editing or load something else meanwhile. */
  function beginSave(): PendingSave {
    const request = structuredClone(form.getValues());
    const content = editorContent.current;
    return {
      request,
      onSaved(id) {
        if (editorContent.current !== content) return;
        // What was saved becomes the baseline; edits made since stay, and count as modified.
        form.reset(request, { ...KEEP_FIELDS, keepValues: true });
        setOrigin({ kind: "template", id });
        setOnlyCopy(false);
      },
    };
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:h-workspace xl:grid-rows-[minmax(0,1fr)] xl:items-stretch">
      <Suspense fallback={null}>
        <SampleLoader onLoad={(api) => void loadSample(api)} />
      </Suspense>
      <SidePanel
        templateCount={templates.templates.length}
        historyCount={history.entries.length}
        templatesTabRef={templatesTabRef}
        historyTabRef={historyTabRef}
        templates={
          <TemplatesPanel
            templates={templates}
            loadedId={loadedId}
            confirmLoad={(name) =>
              confirmReplace(`Loading the template “${name}” replaces them.`)
            }
            onLoad={({ id }, request) =>
              loadRequest(
                request,
                { kind: "template", id },
                { label: "Loaded", text: "Template loaded into the editor" },
              )
            }
            onDetach={detachTemplate}
            onFocusLost={() => templatesTabRef.current?.focus()}
          />
        }
        history={
          <HistoryList
            history={history}
            loadedId={loadedEntry?.id ?? null}
            onLoad={(entry) => void loadFromHistory(entry)}
            onEmptied={() => historyTabRef.current?.focus()}
          />
        }
      />
      <SplitPane
        label="Request editor width"
        start={
          <div onKeyDown={sendWithShortcut} className="xl:h-full">
            <Panel
              title="Request"
              icon={ArrowUpFromLineIcon}
              titleNote={
                <EditorSource
                  content={content}
                  edited={unsaved}
                  notice={notice}
                  onNoticeEnd={() => setNotice(null)}
                />
              }
              actions={
                <>
                  <TemplateSaveActions
                    templates={templates}
                    loadedId={loaded?.id ?? null}
                    checkSave={checkSave}
                    beginSave={beginSave}
                    onError={setActionError}
                  />
                  <CurlMenu
                    onImport={() => setCurlDraft({ command: "", error: null })}
                    onCopy={copyAsCurl}
                    onCopyRefused={() =>
                      void form.handleSubmit(
                        () => {},
                        (errors) => showErrors(errors, "Command not copied."),
                      )()
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="New request"
                    title="New request"
                    className="shadow-xs"
                    onClick={() => void startNewRequest()}
                  >
                    <PlusIcon aria-hidden="true" />
                    <span>
                      New
                      <span className="hidden @xl/card-header:inline">
                        {" "}
                        request
                      </span>
                    </span>
                  </Button>
                </>
              }
              footer={
                <StrategySelect
                  control={form.control}
                  register={form.register}
                />
              }
            >
              <form
                aria-label="Request"
                noValidate
                onSubmit={(event) => void onSubmit(event)}
                className="flex flex-col gap-4 xl:min-h-0 xl:flex-1"
              >
                {actionError && (
                  <p role="alert" className="text-destructive">
                    {actionError}
                  </p>
                )}
                <ImportNotes
                  notes={importNotes}
                  onDismiss={() => {
                    setImportNotes([]);
                    form.setFocus("url");
                  }}
                />
                <div className="flex flex-col gap-2">
                  <RequestBar
                    control={form.control}
                    register={form.register}
                    executing={state.status === "executing"}
                    onCancel={cancel}
                    onPasteCurl={pasteCurl}
                    onUrlChange={clearSaveRefusal}
                  />
                  <FinalUrlPreview control={form.control} />
                </div>
                {/* Focus moves to the first problem, but Enter in that field leaves focus where it is and nothing is read. */}
                <div aria-live="assertive" className="sr-only">
                  {stillRefused && (
                    <p key={refused.attempt}>
                      {refused.outcome} {refused.problem}
                    </p>
                  )}
                </div>
                <RequestTabs
                  control={form.control}
                  register={form.register}
                  setValue={form.setValue}
                  clearErrors={form.clearErrors}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                />
              </form>
            </Panel>
          </div>
        }
        end={<ResponseInspector state={state} onClear={clear} />}
      />
      <ImportCurlDialog
        draft={curlDraft}
        onClose={() => setCurlDraft(null)}
        onImport={loadImport}
      />
      <ReplaceEditsDialog {...confirmation.dialog} />
    </div>
  );
}
