import { BookmarkIcon, ChevronDownIcon, HistoryIcon } from "lucide-react";
import { useId, useState, type ReactNode, type Ref } from "react";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface SidePanelProps {
  templateCount: number;
  historyCount: number;
  /** The tabs take focus when the button that had it is gone from their list. */
  templatesTabRef: Ref<HTMLButtonElement>;
  historyTabRef: Ref<HTMLButtonElement>;
  templates: ReactNode;
  history: ReactNode;
}

/** Saved templates and sent requests, beside the editor or collapsed above it on small screens. */
export function SidePanel({
  templateCount,
  historyCount,
  templatesTabRef,
  historyTabRef,
  templates,
  history,
}: SidePanelProps) {
  const contentId = useId();
  const [tab, setTab] = useState("templates");
  const [open, setOpen] = useState(false);

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        setTab(next);
        // On small screens, choosing a list also shows it.
        setOpen(true);
      }}
      className="min-w-0 xl:h-full"
    >
      <Panel
        title="Templates and history"
        titleHidden
        titleNote={
          // As tall as the buttons in the other panels' strips.
          <TabsList
            aria-label="Templates and history"
            className="group-data-horizontal/tabs:h-7"
          >
            <TabsTrigger ref={templatesTabRef} value="templates">
              <BookmarkIcon aria-hidden="true" />
              Templates
            </TabsTrigger>
            <TabsTrigger ref={historyTabRef} value="history">
              <HistoryIcon aria-hidden="true" />
              History
            </TabsTrigger>
          </TabsList>
        }
        actions={
          // The sidebar is always open on wide screens.
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((current) => !current)}
          >
            {open
              ? "Hide"
              : `Show (${tab === "history" ? historyCount : templateCount})`}
            <ChevronDownIcon
              aria-hidden="true"
              className={cn("transition-transform", open && "rotate-180")}
            />
          </Button>
        }
        collapsed={!open}
      >
        <div id={contentId}>
          <TabsContent value="templates">{templates}</TabsContent>
          <TabsContent value="history">{history}</TabsContent>
        </div>
      </Panel>
    </Tabs>
  );
}
