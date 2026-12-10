/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// Pespo (1.10): list hierarchy. Sub-items that are in the same list go under their parent.
import type { TIssueMap } from "@plane/types";

export type TListHierarchy = {
  rootIds: string[];
  childIdsByParent: Record<string, string[]>;
};

export const buildListHierarchy = (issueIds: string[] | undefined, issuesMap: TIssueMap): TListHierarchy => {
  const ids = issueIds ?? [];
  const present = new Set(ids);
  const rootIds: string[] = [];
  const childIdsByParent: Record<string, string[]> = {};
  for (const id of ids) {
    const parentId = issuesMap[id]?.parent_id;
    if (parentId && parentId !== id && present.has(parentId)) {
      (childIdsByParent[parentId] ??= []).push(id);
    } else {
      rootIds.push(id);
    }
  }
  // A cycle of parents would hide its members: show anyone not reachable from a root.
  const reachable = new Set(rootIds);
  const walk = (id: string) => {
    for (const kid of childIdsByParent[id] ?? []) {
      if (reachable.has(kid)) continue;
      reachable.add(kid);
      walk(kid);
    }
  };
  for (const id of rootIds) walk(id);
  for (const id of ids) if (!reachable.has(id)) rootIds.push(id);
  return { rootIds, childIdsByParent };
};

// What the user opened or closed is remembered in the browser (id -> open?).
const EXPANDED_STORAGE_KEY = "pespo-list-expanded";

const readExpanded = (): Record<string, boolean> => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(EXPANDED_STORAGE_KEY) ?? "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
};

export const getRememberedExpanded = (issueId: string): boolean | undefined => readExpanded()[issueId];

export const rememberExpanded = (issueId: string, value: boolean) => {
  if (typeof window === "undefined") return;
  try {
    const map = readExpanded();
    map[issueId] = value;
    window.localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // storage full or blocked: not remembering is fine
  }
};
