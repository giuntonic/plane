/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// Pespo (1.10): organiza as linhas do gantt em hierarquia (subitens sob o item-pai e itens de
// checklist com data como marcadores sob o item).
import type { TDatedChecklistItem } from "@plane/types";

export const CHECKLIST_ROW_PREFIX = "cl:";

export const isChecklistRowId = (id: string | undefined | null): boolean => !!id && id.startsWith(CHECKLIST_ROW_PREFIX);
export const toChecklistRowId = (itemId: string) => `${CHECKLIST_ROW_PREFIX}${itemId}`;
export const fromChecklistRowId = (rowId: string) => rowId.slice(CHECKLIST_ROW_PREFIX.length);

export type TGanttRows = {
  rowIds: string[];
  depthById: Record<string, number>;
  /** Number of direct children (sub-items + dated checklist items) of an item row. */
  childCountById: Record<string, number>;
  /** Sub-items that are in the list, by parent (regardless of collapse state). */
  childIssueIdsById: Record<string, string[]>;
  /** Dated checklist items by item. */
  datedItemsById: Record<string, TDatedChecklistItem[]>;
  hasHierarchy: boolean;
};

type TBuildArgs = {
  issueIds: string[];
  getParentId: (issueId: string) => string | null | undefined;
  collapsedIds: ReadonlySet<string>;
  datedItems: TDatedChecklistItem[];
};

/**
 * Children come right below the parent when both are in the list; an item whose parent is not
 * in the list stays a root. Collapsed parents hide their whole subtree.
 */
export const buildGanttRows = ({ issueIds, getParentId, collapsedIds, datedItems }: TBuildArgs): TGanttRows => {
  const present = new Set(issueIds);
  const childrenOf = new Map<string, string[]>();
  const roots: string[] = [];

  for (const id of issueIds) {
    const parentId = getParentId(id);
    if (parentId && parentId !== id && present.has(parentId)) {
      const list = childrenOf.get(parentId);
      if (list) list.push(id);
      else childrenOf.set(parentId, [id]);
    } else {
      roots.push(id);
    }
  }

  const checklistOf = new Map<string, TDatedChecklistItem[]>();
  for (const item of datedItems) {
    if (!present.has(item.issue)) continue;
    const list = checklistOf.get(item.issue);
    if (list) list.push(item);
    else checklistOf.set(item.issue, [item]);
  }
  for (const list of checklistOf.values()) {
    list.sort((a, b) => a.due_date.localeCompare(b.due_date) || a.name.localeCompare(b.name));
  }

  const rowIds: string[] = [];
  const depthById: Record<string, number> = {};
  const childCountById: Record<string, number> = {};
  const childIssueIdsById: Record<string, string[]> = {};
  const datedItemsById: Record<string, TDatedChecklistItem[]> = {};
  const visited = new Set<string>();

  // Descendants of a collapsed row are hidden, not promoted to roots.
  const hideSubtree = (id: string) => {
    for (const kid of childrenOf.get(id) ?? []) {
      if (visited.has(kid)) continue;
      visited.add(kid);
      hideSubtree(kid);
    }
  };

  const visit = (id: string, depth: number) => {
    if (visited.has(id)) return;
    visited.add(id);
    rowIds.push(id);
    depthById[id] = depth;
    const kids = childrenOf.get(id) ?? [];
    const items = checklistOf.get(id) ?? [];
    childCountById[id] = kids.length + items.length;
    if (kids.length) childIssueIdsById[id] = kids;
    if (items.length) datedItemsById[id] = items;
    if (collapsedIds.has(id)) {
      hideSubtree(id);
      return;
    }
    for (const item of items) {
      const rowId = toChecklistRowId(item.id);
      rowIds.push(rowId);
      depthById[rowId] = depth + 1;
    }
    for (const kid of kids) visit(kid, depth + 1);
  };

  for (const id of roots) visit(id, 0);
  // Cyclic parents (should not happen) would never be reached from a root: keep them as roots.
  for (const id of issueIds) visit(id, 0);

  return {
    rowIds,
    depthById,
    childCountById,
    childIssueIdsById,
    datedItemsById,
    hasHierarchy: Object.values(childCountById).some((count) => count > 0),
  };
};
