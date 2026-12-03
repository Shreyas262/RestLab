"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpFromLineIcon } from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { Panel } from "@/components/panel";
import { requestSchema, type RequestConfig } from "@/domain/request/schema";
import type { Executor } from "@/execution/contract/executor";
import { LoadedTemplate } from "@/features/templates/components/loaded-template";
import {
  TemplateSaveActions,
  type PendingSave,
} from "@/features/templates/components/template-save-actions";
import { TemplatesPanel } from "@/features/templates/components/templates-panel";
import {
  useTemplates,
  type TemplateServices,
} from "@/features/templates/hooks/use-templates";
import { FinalUrlPreview } from "./components/final-url-preview";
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
import { SampleLoader } from "./sample-loader";

/**
 * A plain reset forgets every field and relies on a re-render to register them
 * again. React Compiler memoizes `register`, so that never happens and the
 * inputs would stay disconnected from the form.
 */
const KEEP_FIELDS = { keepFieldsRef: true } as const;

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
  // reset() makes the loaded template the form's defaults, so isDirty means "differs from the template".
  const { isDirty, errors } = useFormState({ control: form.control });

  const [activeTab, setActiveTab] = useState<RequestTab>("params");
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // The attempt makes the same problem a new announcement after another Send.
  const [refusedSend, setRefusedSend] = useState({ attempt: 0, problem: "" });
  const stillRefused =
    refusedSend.problem !== "" &&
    refusedSend.problem === firstErrorMessage(errors);
  // Changes whenever the editor gets other content, so a save that finishes later can tell.
  const editorContent = useRef(0);
  const loaded =
    templates.templates.find((template) => template.id === loadedId) ?? null;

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

  function loadRequest(request: RequestConfig, templateId: string | null) {
    editorContent.current += 1;
    form.reset(request, KEEP_FIELDS);
    setLoadedId(templateId);
    setSaveError(null);
    setActiveTab(request.body.type === "none" ? "params" : "body");
  }

  function detachTemplate(id: string) {
    if (id !== loadedId) return;
    editorContent.current += 1;
    setLoadedId(null);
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
        setLoadedId(id);
      },
    };
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <SampleLoader onLoad={(request) => loadRequest(request, null)} />
      </Suspense>
      <TemplatesPanel
        templates={templates}
        loadedId={loadedId}
        onLoad={(id, request) => loadRequest(request, id)}
        onDetach={detachTemplate}
      />
      <SplitPane
        label="Request editor width"
        start={
          <Panel title="Request" icon={ArrowUpFromLineIcon}>
            <form
              aria-label="Request"
              noValidate
              onSubmit={(event) => void onSubmit(event)}
              className="flex flex-col gap-4"
            >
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
              <LoadedTemplate
                name={loaded?.name ?? null}
                modified={isDirty}
                saveError={saveError}
              />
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
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            </form>
          </Panel>
        }
        end={<ResponseInspector state={state} />}
      />
    </div>
  );
}
