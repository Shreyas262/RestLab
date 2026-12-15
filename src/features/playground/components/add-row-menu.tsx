import { ChevronDownIcon, PlusIcon, type LucideIcon } from "lucide-react";
import { Fragment, useId, useRef, type Ref } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Adds an enabled row and focuses its name or its value. A value that is focused is selected, so typing replaces it. */
export type AddRow = (
  row: { key: string; value: string },
  focus: "key" | "value",
) => void;

export type AddMenuItem =
  | {
      kind: "row";
      label: string;
      /** Shown below the label, and read after it rather than as part of it. */
      description?: string;
      icon?: LucideIcon;
      monospace?: boolean;
      row: { key: string; value: string };
      focus: "key" | "value";
    }
  | { kind: "action"; label: string; icon: LucideIcon; onSelect: () => void };

export interface AddMenuSection {
  label?: string;
  items: readonly AddMenuItem[];
}

interface AddRowMenuProps {
  label: string;
  sections: readonly AddMenuSection[];
  buttonRef: Ref<HTMLButtonElement>;
  onAdd: AddRow;
}

/** An Add button that offers rows to choose from (ADR-049). */
export function AddRowMenu({
  label,
  sections,
  buttonRef,
  onAdd,
}: AddRowMenuProps) {
  const id = useId();
  const chosen = useRef<AddMenuItem | null>(null);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
        >
          <PlusIcon aria-hidden="true" />
          {label}
          <ChevronDownIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-72 max-w-[calc(100vw-2rem)]"
        onCloseAutoFocus={(event) => {
          const item = chosen.current;
          chosen.current = null;
          if (item === null) return;
          // Only now, or the menu would take focus back to its button after the new row got it.
          event.preventDefault();
          if (item.kind === "action") item.onSelect();
          else onAdd(item.row, item.focus);
        }}
      >
        {sections.map((section, sectionIndex) => (
          <Fragment key={sectionIndex}>
            {sectionIndex > 0 && <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              {section.label && (
                <DropdownMenuLabel>{section.label}</DropdownMenuLabel>
              )}
              {section.items.map((item, itemIndex) => {
                const Icon = item.icon;
                const description =
                  item.kind === "row" ? item.description : undefined;
                const descriptionId = `${id}-${sectionIndex}-${itemIndex}`;
                return (
                  <DropdownMenuItem
                    key={item.label}
                    aria-describedby={description ? descriptionId : undefined}
                    className={
                      description ? "flex-col items-start gap-0.5" : undefined
                    }
                    onSelect={() => {
                      chosen.current = item;
                    }}
                  >
                    {Icon && <Icon aria-hidden="true" />}
                    <span
                      className={
                        item.kind === "row" && item.monospace
                          ? "font-mono"
                          : undefined
                      }
                    >
                      {item.label}
                    </span>
                    {description && (
                      // Out of the name, so the name is the visible label; still read as the description.
                      <span
                        id={descriptionId}
                        aria-hidden="true"
                        className="text-xs text-muted-foreground"
                      >
                        {description}
                      </span>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
