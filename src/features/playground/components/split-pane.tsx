import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

const MIN_SHARE = 30;
const MAX_SHARE = 70;
const DEFAULT_SHARE = 50;
const KEY_STEP = 2;

function clamp(share: number): number {
  return Math.min(MAX_SHARE, Math.max(MIN_SHARE, share));
}

interface SplitPaneProps {
  start: ReactNode;
  end: ReactNode;
  /** Names the divider for assistive technology, for example "Request editor width". */
  label: string;
}

/**
 * Two panes side by side with a draggable divider on wide screens, stacked below
 * that. Only CSS switches between the two, so both panes keep their state (ADR-034).
 */
export function SplitPane({ start, end, label }: SplitPaneProps) {
  const startId = useId();
  const container = useRef<HTMLDivElement>(null);
  // Where on the divider it was grabbed, so it does not jump under the pointer.
  const grabOffset = useRef(0);
  /** Width of the first pane, in percent of what the two panes share. */
  const [share, setShare] = useState(DEFAULT_SHARE);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const divider = event.currentTarget;
    grabOffset.current = event.clientX - divider.getBoundingClientRect().left;
    // Moves keep arriving here when the pointer leaves the narrow divider.
    divider.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const divider = event.currentTarget;
    if (!container.current || !divider.hasPointerCapture(event.pointerId)) {
      return;
    }
    const area = container.current.getBoundingClientRect();
    const available = area.width - divider.getBoundingClientRect().width;
    if (available <= 0) return;
    const startWidth = event.clientX - grabOffset.current - area.left;
    setShare(clamp((startWidth / available) * 100));
  }

  function moveWithKey(event: KeyboardEvent<HTMLDivElement>) {
    const next = {
      ArrowLeft: share - KEY_STEP,
      ArrowRight: share + KEY_STEP,
      Home: MIN_SHARE,
      End: MAX_SHARE,
    }[event.key];
    if (next === undefined) return;
    // Home and End would scroll the page.
    event.preventDefault();
    setShare(clamp(next));
  }

  const columns = {
    "--start": `${share}fr`,
    "--end": `${100 - share}fr`,
  } as CSSProperties; // CSSProperties has no custom properties.

  return (
    <div
      ref={container}
      style={columns}
      className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,var(--start))_auto_minmax(0,var(--end))] xl:h-full xl:grid-rows-[minmax(0,1fr)] xl:gap-0"
    >
      <div id={startId} className="min-w-0">
        {start}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-controls={startId}
        aria-orientation="vertical"
        aria-valuemin={MIN_SHARE}
        aria-valuemax={MAX_SHARE}
        aria-valuenow={Math.round(share)}
        aria-valuetext={`${Math.round(share)}%`}
        title="Drag to resize, double-click to reset"
        onPointerDown={startDrag}
        onPointerMove={drag}
        onDoubleClick={() => setShare(DEFAULT_SHARE)}
        onKeyDown={moveWithKey}
        // Its grip grows on focus instead of getting the global outline.
        className="group hidden w-6 cursor-col-resize touch-none items-center justify-center outline-none! select-none xl:flex"
      >
        <div className="h-10 w-1 rounded-full bg-input transition-all group-hover:h-16 group-hover:bg-foreground group-focus-visible:h-16 group-focus-visible:w-1.5 group-focus-visible:bg-foreground group-active:bg-foreground" />
      </div>
      <div className="min-w-0">{end}</div>
    </div>
  );
}
