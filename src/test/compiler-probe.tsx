import { useState } from "react";

function Child({ onRender }: { onRender: () => void }) {
  onRender();
  return null;
}

/** Re-renders on click. Compiled, it reuses the child element, so the child renders only once. */
export function CompilerProbe({ onRender }: { onRender: () => void }) {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setCount(count + 1)}>
        {count}
      </button>
      <Child onRender={onRender} />
    </>
  );
}
