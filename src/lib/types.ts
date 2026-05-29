/**
 * Core data models for the Edstellar Page Builder.
 * Mirrors the Supabase schema (see supabase/migrations) and the
 * architecture in edstellarpageplan.md.
 */

/** Catalogue of content-type "shapes" — the summary vocabulary. */
export type SectionType =
  | "hero"
  | "text-only"
  | "text+icon"
  | "text+stock-image"
  | "text+infographic"
  | "text+framework"
  | "2-column"
  | "3-column"
  | "card-grid"
  | "stat-band"
  | "timeline"
  | "quote"
  | "cta"
  | "footer"
  | "unknown";

/** Background families available in the new-design system. */
export type Background =
  | "paper"
  | "paper-warm"
  | "near-white"
  | "navy"
  | "navy-deep"
  | "navy-soft";

export type ProjectStatus =
  | "uploaded"
  | "parsed"
  | "classified"
  | "mapped"
  | "generated";

export interface Project {
  id: string;
  fileName: string;
  fileType: "html" | "docx";
  storagePath: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SourceSectionText {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  body: string[];
  listItems?: string[];
}

export interface SourceSectionMedia {
  images: { src: string; alt?: string }[];
  icons: number;
  hasInfographic: boolean;
}

export interface SourceSection {
  id: string;
  projectId: string;
  order: number;
  rawHtml: string;
  text: SourceSectionText;
  media: SourceSectionMedia;
  detectedType: SectionType;
  columnCount: 1 | 2 | 3 | 4 | 5;
  confidence: number;
}

export interface SlotSchema {
  key: string;
  kind: "text" | "richtext" | "list" | "image" | "repeatable";
  maxChars?: number;
  required: boolean;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  compatibleTypes: SectionType[];
  background: Background;
  previewSvg: string;
  slots: SlotSchema[];
  render: (content: Record<string, unknown>) => string;
}

export interface Mapping {
  id: string;
  projectId: string;
  sourceSectionId: string;
  layoutTemplateId: string;
  slotAssignments: Record<string, string | string[]>;
}
