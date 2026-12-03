"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpFromLineIcon, FilePlusIcon } from "lucide-react";
import { Suspense, useRef, useState, type KeyboardEvent } from "react";
import { useForm, useFormState } from "react-hook-form";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { requestSchema, type RequestConfig } from "@/domain/request/schema";
import type { Executor } from "@/execution/contract/executor";
import type { PublicApi } from "@/features/guide/public-apis";
import {
  TemplateSaveActions,
  type PendingSave,
} from "@/features/templates/components/template-save-actions";
import { TemplatesPanel } from "@/features/templates/components/templates-panel";
import {
  useTemplates,
  type TemplateServices,
} from "@/features/templates/hooks/use-templates";
import {
  EditorSource,
  type EditorContent,
  type EditorNotice,
} from "./components/editor-source";
import { FinalUrlPreview } from "./components/final-url-preview";
import { ReplaceEditsDialog } from "./components/replace-edits-dialog";
import { RequestBar } from "./components/request-bar";
import { RequestTabs } from "./components/request-tabs";
import { ResponseInspector } from "./components/response/response-inspector";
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

/** Where the editor's content came from. A template is kept by id, because it can be renamed. */
type EditorOrigin =
  | { kind: "new" }
  | { kind: "template"; id: string }
  | { kind: "sample"; name: string };

interface PlaygroundProps {
  /** Injected by tests; the page uses the executor of the chosen strategy. */
  executor?: Executor;
  /** Injected by tests; the page uses IndexedDB. Must keep the same identity between renders. */
  templateServices?: TemplateServices;
}

export function Playground({ executor, templateServices }: PlaygroundProps) {
  const { state, send, cancel } = useExecution(executor);
  const templates = useTemplates(templateServices);
  const form = useForm<RequestConfig>({
    resolver: zodResolver(requestSchema),
    defaultValues: DEFAULT_REQUEST,
  });
  // reset() makes what was loaded or saved the form's defaults, so isDirty means "differs from that".
  const { isDirty, errors } = useFormState({ control: form.control });

  const [activeTab, setActiveTab] = useState<RequestTab>("params");
  const [origin, setOrigin] = useState<EditorOrigin>({ kind: "new" });
  // Its template was deleted, so the content is saved nowhere even if nobody edited it.
  const [onlyCopy, setOnlyCopy] = useState(false);
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const confirmation = useReplaceConfirmation();
  const [saveError, setSaveError] = useState<string | null>(null);
  // The attempt makes the same problem a new announcement after another Send.
  const [refusedSend, setRefusedSend] = useState({ attempt: 0, problem: "" });
  const stillRefused =
    refusedSend.problem !== "" &&
    refusedSend.problem === firstErrorMessage(errors);
  // Changes whenever the editor gets other content, so a save that finishes later can tell.
  const editorContent = useRef(0);
  const unsaved = isDirty || onlyCopy;
  useLeaveWarning(unsaved);
  const loadedId = origin.kind === "template" ? origin.id : null;
  const loaded =
    templates.templates.find((template) => template.id === loadedId) ?? null;
  const content: EditorContent = loaded
    ? { kind: "template", name: loaded.name }
    : origin.kind === "sample"
      ? origin
      : { kind: "new" };

  const onSubmit = form.handleSubmit(
    (request) => send(request),
    (errors) => {
      setActiveTab((current) => tabToShowForErrors(errors, current));
      setRefusedSend(({ attempt }) => ({
        attempt: attempt + 1,
        problem: firstErrorMessage(errors) ?? "",
      }));
    },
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
    message: string,
  ) {
    editorContent.current += 1;
    form.reset(request, KEEP_FIELDS);
    setOrigin(from);
    setOnlyCopy(false);
    setNotice({ text: message });
    setSaveError(null);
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
      "Sample loaded into the editor",
    );
  }

  async function startNewRequest() {
    if (!(await confirmReplace("Starting a new request clears them."))) return;
    loadRequest(DEFAULT_REQUEST, { kind: "new" }, "Started a new request");
    form.setFocus("url");
  }

  function detachTemplate(id: string, reason: "locked" | "deleted") {
    if (id !== loadedId) return;
    editorContent.current += 1;
    setOrigin({ kind: "new" });
    if (reason === "deleted") setOnlyCopy(true);
  }

  function sendWithShortcut(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    // Dialogs opened from the form are elsewhere on the page, but React still passes their events up here.
    if (!(event.target instanceof Node)) return;
    if (!event.currentTarget.contains(event.target)) return;
    // Otherwise the focused button would be pressed, or the form sent twice.
    event.preventDefault();
    if (!event.repeat) void onSubmit();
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
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <SampleLoader onLoad={(api) => void loadSample(api)} />
      </Suspense>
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
            "Template loaded into the editor",
          )
        }
        onDetach={detachTemplate}
      />
      <SplitPane
        label="Request editor width"
        start={
          <Panel
            title="Request"
            icon={ArrowUpFromLineIcon}
            actions={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void startNewRequest()}
              >
                <FilePlusIcon aria-hidden="true" />
                New request
              </Button>
            }
          >
            <form
              aria-label="Request"
              noValidate
              onSubmit={(event) => void onSubmit(event)}
              onKeyDown={sendWithShortcut}
              className="flex flex-col gap-4"
            >
              <EditorSource
                content={content}
                edited={unsaved}
                notice={notice}
                onNoticeEnd={() => setNotice(null)}
                saveError={saveError}
              />
              <RequestBar
                control={form.control}
                register={form.register}
                executing={state.status === "executing"}
                onCancel={cancel}
                actions={
                  <TemplateSaveActions
                    templates={templates}
                    loadedId={loaded?.id ?? null}
                    beginSave={beginSave}
                    onError={setSaveError}
                  />
                }
              />
              <StrategySelect control={form.control} register={form.register} />
              {/* Focus moves to the first problem, but Enter in that field leaves focus where it is and nothing is read. */}
              <div aria-live="assertive" className="sr-only">
                {stillRefused && (
                  <p key={refusedSend.attempt}>
                    Request not sent. {refusedSend.problem}
                  </p>
                )}
              </div>
              <FinalUrlPreview control={form.control} />
              <RequestTabs
                control={form.control}
                register={form.register}
                setValue={form.setValue}
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            </form>
          </Panel>
        }
        end={<ResponseInspector state={state} />}
      />
      <ReplaceEditsDialog {...confirmation.dialog} />
    </div>
  );
}
