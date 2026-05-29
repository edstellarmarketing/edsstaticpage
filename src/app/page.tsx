import { Stepper } from "@/components/Stepper";
import { StepPanels } from "@/components/StepPanels";

export default function Home() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-6 py-16">
      <header className="mb-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Edstellar
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Page Builder</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Upload an existing page, map its sections onto the Edstellar design
          system, and generate a brand-new HTML page.
        </p>
      </header>

      <Stepper />
      <StepPanels />
    </main>
  );
}
