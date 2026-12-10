/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { createContext, useContext } from "react";
import type { TGanttColorBy } from "./color-by";

export type TGanttHierarchyContext = {
  getDepth: (rowId: string) => number;
  getChildCount: (rowId: string) => number;
  isCollapsed: (rowId: string) => boolean;
  toggleCollapsed: (rowId: string) => void;
  colorBy: TGanttColorBy;
  /** Done/total of sub-items and dated checklist items; undefined when the item has none. */
  getProgress: (rowId: string) => { done: number; total: number } | undefined;
};

const DEFAULT_CONTEXT: TGanttHierarchyContext = {
  getDepth: () => 0,
  getChildCount: () => 0,
  isCollapsed: () => false,
  toggleCollapsed: () => {},
  colorBy: "state",
  getProgress: () => undefined,
};

export const GanttHierarchyContext = createContext<TGanttHierarchyContext>(DEFAULT_CONTEXT);

export const useGanttHierarchy = () => useContext(GanttHierarchyContext);
