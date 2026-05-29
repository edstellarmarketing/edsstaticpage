"use client";

import { create } from "zustand";
import type { Mapping, Project, SourceSection } from "@/lib/types";

/** The 6 wizard steps, in order. */
export const STEPS = [
  "upload",
  "summary",
  "map",
  "generate",
  "preview",
  "download",
] as const;

export type Step = (typeof STEPS)[number];

interface ProjectState {
  step: Step;
  project: Project | null;
  sections: SourceSection[];
  mappings: Mapping[];

  setStep: (step: Step) => void;
  next: () => void;
  back: () => void;

  setProject: (project: Project | null) => void;
  setSections: (sections: SourceSection[]) => void;
  setMappings: (mappings: Mapping[]) => void;
  reset: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  step: "upload",
  project: null,
  sections: [],
  mappings: [],

  setStep: (step) => set({ step }),
  next: () => {
    const i = STEPS.indexOf(get().step);
    if (i < STEPS.length - 1) set({ step: STEPS[i + 1] });
  },
  back: () => {
    const i = STEPS.indexOf(get().step);
    if (i > 0) set({ step: STEPS[i - 1] });
  },

  setProject: (project) => set({ project }),
  setSections: (sections) => set({ sections }),
  setMappings: (mappings) => set({ mappings }),
  reset: () =>
    set({ step: "upload", project: null, sections: [], mappings: [] }),
}));
