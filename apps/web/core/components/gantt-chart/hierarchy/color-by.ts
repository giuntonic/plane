/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// Pespo (1.10): "Colorir por" do gantt.
export type TGanttColorBy = "state" | "priority" | "project" | "assignee" | "cycle" | "module" | "label";

export const GANTT_COLOR_BY_OPTIONS: { key: TGanttColorBy; i18n: string }[] = [
  { key: "state", i18n: "ui.gantt_color_by_state" },
  { key: "priority", i18n: "ui.gantt_color_by_priority" },
  { key: "project", i18n: "ui.gantt_color_by_project" },
  { key: "assignee", i18n: "ui.gantt_color_by_assignee" },
  { key: "cycle", i18n: "ui.gantt_color_by_cycle" },
  { key: "module", i18n: "ui.gantt_color_by_module" },
  { key: "label", i18n: "ui.gantt_color_by_label" },
];

export const isGanttColorBy = (value: unknown): value is TGanttColorBy =>
  GANTT_COLOR_BY_OPTIONS.some((option) => option.key === value);

const PALETTE = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
  "#06b6d4",
];

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#3b82f6",
  none: "#9ca3af",
};

/** Same id → same color, always. */
export const colorFromId = (id: string): string => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
};

type TColorSource = {
  priority?: string | null;
  project_id?: string | null;
  assignee_ids?: string[] | null;
  cycle_id?: string | null;
  module_ids?: string[] | null;
};

type TColorFallbacks = {
  /** The state color: used for "state" and whenever the chosen attribute is empty. */
  stateColor: string;
  /** Color of the item's first label. */
  labelColor?: string | null;
};

const NEUTRAL = "#9ca3af";

export const resolveGanttBlockColor = (
  colorBy: TGanttColorBy,
  issue: TColorSource | undefined | null,
  fallbacks: TColorFallbacks
): string => {
  const { stateColor, labelColor } = fallbacks;
  if (!issue || colorBy === "state") return stateColor || NEUTRAL;
  switch (colorBy) {
    case "priority":
      return PRIORITY_COLORS[issue.priority ?? "none"] ?? NEUTRAL;
    case "project":
      return issue.project_id ? colorFromId(issue.project_id) : NEUTRAL;
    case "assignee":
      return issue.assignee_ids?.[0] ? colorFromId(issue.assignee_ids[0]) : NEUTRAL;
    case "cycle":
      return issue.cycle_id ? colorFromId(issue.cycle_id) : NEUTRAL;
    case "module":
      return issue.module_ids?.[0] ? colorFromId(issue.module_ids[0]) : NEUTRAL;
    case "label":
      return labelColor || NEUTRAL;
    default:
      return stateColor || NEUTRAL;
  }
};
