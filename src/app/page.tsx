import { Playground } from "@/features/playground/playground";

export default function Page() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-dots">
      <div className="mx-auto max-w-page p-4 sm:px-8 sm:py-6">
        <h1 className="sr-only">RestLab playground</h1>
        <Playground />
      </div>
    </main>
  );
}
