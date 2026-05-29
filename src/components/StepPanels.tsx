"use client";

import { useProjectStore, type Step } from "@/store/project";
import { Button } from "@/components/ui/button";

const PLACEHOLDER: Record<Step, { title: string; body: string; phase: string }> = {
  upload: {
    title: "Upload a content file",
    body: "Drop an .html or .docx file. It will be stored and parsed into sections.",
    phase: "Phase 1–2",
  },
  summary: {
    title: "Section summary",
    body: "See how many sections were detected and what type each one is. Override any misdetected type.",
    phase: "Phase 3",
  },
  map: {
    title: "Map sections to layouts",
    body: "For each source section, choose a new-design layout from the library.",
    phase: "Phase 5",
  },
  generate: {
    title: "Generate layouts",
    body: "Assemble the chosen layouts into one on-brand page skeleton.",
    phase: "Phase 6",
  },
  preview: {
    title: "Preview",
    body: "Review the populated page and tweak any mapping before export.",
    phase: "Phase 7–8",
  },
  download: {
    title: "Download",
    body: "Export the final self-contained .html file.",
    phase: "Phase 8",
  },
};

export function StepPanels() {
  const step = useProjectStore((s) => s.step);
  const next = useProjectStore((s) => s.next);
  const back = useProjectStore((s) => s.back);
  const isFirst = step === "upload";
  const isLast = step === "download";

  const p = PLACEHOLDER[step];

  return (
    <section className="mt-10 rounded-xl border bg-card p-10">
      <span className="inline-block rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        {p.phase} · placeholder
      </span>
      <h2 className="mt-6 text-2xl font-semibold tracking-tight">{p.title}</h2>
      <p className="mt-3 max-w-prose text-muted-foreground">{p.body}</p>

      <div className="mt-10 flex items-center gap-3">
        <Button variant="outline" onClick={back} disabled={isFirst}>
          Back
        </Button>
        <Button onClick={next} disabled={isLast}>
          {isLast ? "Done" : "Next"}
        </Button>
      </div>
    </section>
  );
}
