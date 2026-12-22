import type {ComponentType, SVGProps} from "react";

import type {GenerateGgRequest, GgItem} from "@/api/gg";
import {
  IconPostCreative,
  IconPostCreativeSolid,
  IconPostDaily,
  IconPostDailySolid,
  IconPostDeep,
  IconPostDeepSolid,
} from "@/assets/icons";

export type MaterialType = "daily" | "creative" | "deep";

type Material = {
  type: MaterialType;
  mood: GenerateGgRequest["selectedMood"];
  // Shown on the picker.
  Shape: ComponentType<SVGProps<SVGSVGElement>>;
  // Shown with the generated material.
  Badge: ComponentType<SVGProps<SVGSVGElement>>;
};

export const MATERIALS: Material[] = [
  {
    type: "daily",
    mood: "일상적인",
    Shape: IconPostDailySolid,
    Badge: IconPostDaily,
  },
  {
    type: "creative",
    mood: "창의적인",
    Shape: IconPostCreativeSolid,
    Badge: IconPostCreative,
  },
  {type: "deep", mood: "깊은", Shape: IconPostDeepSolid, Badge: IconPostDeep},
];

export type SelectedMaterial = {type: MaterialType; ggId: string; gg: GgItem};

// /gg/generate is untyped: accept a bare id, {id|_id|ggId}, or the same under data.
export const extractGgId = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return undefined;

  const record = value as Record<string, unknown>;
  const directId = record.id ?? record._id ?? record.ggId;
  if (typeof directId === "string") return directId;

  if (record.data && typeof record.data === "object") {
    const nested = record.data as Record<string, unknown>;
    const nestedId = nested.id ?? nested._id ?? nested.ggId;
    if (typeof nestedId === "string") return nestedId;
  }

  return undefined;
};
