/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import React, { useCallback, useEffect, useMemo } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import useSWR from "swr";
// plane imports
import { ALL_ISSUES, EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { EIssuesStoreType, IBlockUpdateData, TIssue } from "@plane/types";
import { EIssueLayoutTypes, GANTT_TIMELINE_TYPE } from "@plane/types";
import { renderFormattedPayloadDate } from "@plane/utils";
// components
import { TimeLineTypeContext } from "@/components/gantt-chart/contexts";
import { GanttHierarchyContext } from "@/components/gantt-chart/hierarchy/context";
import type { TGanttColorBy } from "@/components/gantt-chart/hierarchy/color-by";
import { isGanttColorBy } from "@/components/gantt-chart/hierarchy/color-by";
import { GanttColorBySelect } from "@/components/gantt-chart/hierarchy/color-by-select";
import { buildGanttRows, isChecklistRowId, toChecklistRowId } from "@/components/gantt-chart/hierarchy/rows";
import { GanttChartRoot } from "@/components/gantt-chart/root";
import { IssueGanttSidebar } from "@/components/gantt-chart/sidebar/issues/sidebar";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import { useIssues } from "@/hooks/store/use-issues";
import { useProjectState } from "@/hooks/store/use-project-state";
import useLocalStorage from "@/hooks/use-local-storage";
import { useUserPermissions } from "@/hooks/store/user";
import { useIssueStoreType } from "@/hooks/use-issue-layout-store";
import { useIssuesActions } from "@/hooks/use-issues-actions";
import { useTimeLineChart } from "@/hooks/use-timeline-chart";
import { useBulkOperationStatus } from "@/hooks/use-bulk-operation-status";
// services
import { IssueChecklistService } from "@/services/issue-checklist.service";
// types
import type { IIssuesTimeLineStore } from "@/store/timeline/issues-timeline.store";
// local imports
import { ChecklistGanttBlock } from "./checklist-blocks";
import type { TChecklistRowData } from "./checklist-blocks";
import { IssueLayoutHOC } from "../issue-layout-HOC";
import { GanttQuickAddIssueButton, QuickAddIssueRoot } from "../quick-add";
import { IssueGanttBlock } from "./blocks";

interface IBaseGanttRoot {
  viewId?: string | undefined;
  isCompletedCycle?: boolean;
  isEpic?: boolean;
}

export type GanttStoreType =
  | EIssuesStoreType.PROJECT
  | EIssuesStoreType.MODULE
  | EIssuesStoreType.CYCLE
  | EIssuesStoreType.PROJECT_VIEW
  | EIssuesStoreType.EPIC;

const checklistService = new IssueChecklistService();
const COLLAPSED_STORAGE_KEY = "pespo-gantt-collapsed";

export const BaseGanttRoot = observer(function BaseGanttRoot(props: IBaseGanttRoot) {
  const { viewId, isCompletedCycle = false, isEpic = false } = props;
  const { t } = useTranslation();
  // router
  const { workspaceSlug, projectId } = useParams();

  const storeType = useIssueStoreType() as GanttStoreType;
  const { issues, issuesFilter } = useIssues(storeType);
  const { fetchIssues, fetchNextIssues, updateIssue, quickAddIssue } = useIssuesActions(storeType);
  const timeline = useTimeLineChart(GANTT_TIMELINE_TYPE.ISSUE);
  const { initGantt } = timeline;
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { getStateById } = useProjectState();
  // store hooks
  const { allowPermissions } = useUserPermissions();

  const appliedDisplayFilters = issuesFilter.issueFilters?.displayFilters;
  // plane web hooks
  const isBulkOperationsEnabled = useBulkOperationStatus();
  // derived values
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + 1);

  useEffect(() => {
    fetchIssues("init-loader", { canGroup: false, perPageCount: 100 }, viewId);
  }, [fetchIssues, storeType, viewId]);

  useEffect(() => {
    initGantt();
  }, [initGantt]);

  const issuesIds = useMemo(
    () => (issues.groupedIssueIds?.[ALL_ISSUES] as string[]) ?? [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [issues.groupedIssueIds?.[ALL_ISSUES]]
  );

  // Pespo (1.10): "Colorir por" (remembered per layout/view) and collapsed rows (remembered across visits)
  const { storedValue: storedColorBy, setValue: setColorBy } = useLocalStorage<string>(
    `pespo-gantt-color-by:${storeType}:${viewId ?? projectId ?? "all"}`,
    "state"
  );
  const colorBy: TGanttColorBy = isGanttColorBy(storedColorBy) ? storedColorBy : "state";
  const { storedValue: storedCollapsed, setValue: setCollapsedIds } = useLocalStorage<string[]>(
    COLLAPSED_STORAGE_KEY,
    []
  );
  const collapsedIds = useMemo(() => new Set(storedCollapsed ?? []), [storedCollapsed]);

  // Pespo (1.10): checklist items with a due date, shown as markers under their work item
  const datedKey =
    !isEpic && workspaceSlug && issuesIds.length > 0
      ? (["GANTT_DATED_CHECKLIST_ITEMS", workspaceSlug.toString(), issuesIds.slice(0, 500).join(",")] as const)
      : null;
  const { data: datedItems } = useSWR(datedKey, () =>
    checklistService.listDated(workspaceSlug!.toString(), issuesIds.slice(0, 500))
  );

  const parentSignature = issuesIds.map((id) => getIssueById(id)?.parent_id ?? "").join("|");
  const rows = useMemo(
    () =>
      buildGanttRows({
        issueIds: issuesIds,
        getParentId: (id) => getIssueById(id)?.parent_id,
        collapsedIds,
        datedItems: datedItems ?? [],
      }),
    // parentSignature stands for the parent of each item
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [issuesIds, parentSignature, collapsedIds, datedItems]
  );

  useEffect(() => {
    const extra: Record<string, TChecklistRowData & Record<string, unknown>> = {};
    for (const item of datedItems ?? []) {
      const id = toChecklistRowId(item.id);
      extra[id] = {
        id,
        name: item.name,
        is_completed: item.is_completed,
        issue_id: item.issue,
        due_date: item.due_date,
        start_date: item.due_date,
        target_date: item.due_date,
        project_id: item.project,
        sort_order: null,
        is_checklist_item: true,
      };
    }
    (timeline as IIssuesTimeLineStore).setExtraBlockData(extra);
  }, [datedItems, timeline]);

  const hierarchy = useMemo(
    () => ({
      getDepth: (rowId: string) => rows.depthById[rowId] ?? 0,
      getChildCount: (rowId: string) => rows.childCountById[rowId] ?? 0,
      isCollapsed: (rowId: string) => collapsedIds.has(rowId),
      toggleCollapsed: (rowId: string) => {
        const next = new Set(collapsedIds);
        if (next.has(rowId)) next.delete(rowId);
        else next.add(rowId);
        setCollapsedIds(Array.from(next));
      },
      colorBy,
      getProgress: (rowId: string) => {
        const kids = rows.childIssueIdsById[rowId] ?? [];
        const items = rows.datedItemsById[rowId] ?? [];
        const total = kids.length + items.length;
        if (total === 0) return undefined;
        const doneKids = kids.filter((kidId) => {
          const kid = getIssueById(kidId);
          return !!kid?.state_id && getStateById(kid.state_id)?.group === "completed";
        }).length;
        return { done: doneKids + items.filter((item) => item.is_completed).length, total };
      },
    }),
    [rows, collapsedIds, colorBy, setCollapsedIds, getIssueById, getStateById]
  );
  const nextPageResults = issues.getPaginationData(undefined, undefined)?.nextPageResults;

  const { enableIssueCreation } = issues?.viewFlags || {};

  const loadMoreIssues = useCallback(() => {
    fetchNextIssues();
  }, [fetchNextIssues]);

  const updateIssueBlockStructure = async (issue: TIssue, data: IBlockUpdateData) => {
    if (!workspaceSlug) return;

    const payload: any = { ...data };
    if (data.sort_order) payload.sort_order = data.sort_order.newSortOrder;

    if (updateIssue) await updateIssue(issue.project_id, issue.id, payload);
  };

  const isAllowed = allowPermissions([EUserPermissions.ADMIN, EUserPermissions.MEMBER], EUserPermissionsLevel.PROJECT);
  // Pespo (1.10): in cross-project places ("Seu trabalho") there is no project in the route, so the
  // permission and the date updates go by each item's own project.
  const canEditBlock = useCallback(
    (blockId: string) => {
      if (isChecklistRowId(blockId)) return false;
      const itemProjectId = getIssueById(blockId)?.project_id ?? projectId?.toString();
      return allowPermissions(
        [EUserPermissions.ADMIN, EUserPermissions.MEMBER],
        EUserPermissionsLevel.PROJECT,
        workspaceSlug?.toString(),
        itemProjectId
      );
    },
    [allowPermissions, getIssueById, projectId, workspaceSlug]
  );

  const updateBlockDates = useCallback(
    async (
      updates: {
        id: string;
        start_date?: string;
        target_date?: string;
      }[]
    ) => {
      try {
        if (projectId) {
          await issues.updateIssueDates(workspaceSlug.toString(), updates, projectId.toString());
          return;
        }
        const updatesByProject = new Map<string, typeof updates>();
        for (const update of updates) {
          const itemProjectId = getIssueById(update.id)?.project_id;
          if (!itemProjectId) continue;
          updatesByProject.set(itemProjectId, [...(updatesByProject.get(itemProjectId) ?? []), update]);
        }
        await Promise.all(
          Array.from(updatesByProject.entries()).map(([itemProjectId, list]) =>
            issues.updateIssueDates(workspaceSlug.toString(), list, itemProjectId)
          )
        );
      } catch {
        setToast({
          type: TOAST_TYPE.ERROR,
          title: t("toast.error"),
          message: t("ui.error_while_updating_work_item_dates_please"),
        });
      }
    },
    [getIssueById, issues, projectId, t, workspaceSlug]
  );

  const quickAdd =
    enableIssueCreation && isAllowed && !isCompletedCycle && !!projectId ? (
      <QuickAddIssueRoot
        layout={EIssueLayoutTypes.GANTT}
        QuickAddButton={GanttQuickAddIssueButton}
        containerClassName="sticky bottom-0 z-[1]"
        prePopulatedData={{
          start_date: renderFormattedPayloadDate(new Date()),
          target_date: renderFormattedPayloadDate(targetDate),
        }}
        quickAddCallback={quickAddIssue}
        isEpic={isEpic}
      />
    ) : undefined;

  return (
    <IssueLayoutHOC layout={EIssueLayoutTypes.GANTT}>
      <TimeLineTypeContext.Provider value={GANTT_TIMELINE_TYPE.ISSUE}>
        <GanttHierarchyContext.Provider value={hierarchy}>
          <div className="h-full w-full">
            <GanttChartRoot
              border={false}
              title={isEpic ? t("epic.label", { count: 2 }) : t("issue.label", { count: 2 })}
              loaderTitle={isEpic ? t("epic.label", { count: 2 }) : t("issue.label", { count: 2 })}
              blockIds={rows.rowIds}
              blockUpdateHandler={updateIssueBlockStructure}
              blockToRender={(data: TIssue) =>
                isChecklistRowId(data.id) ? (
                  <ChecklistGanttBlock data={data as unknown as TChecklistRowData} isEpic={isEpic} />
                ) : (
                  <IssueGanttBlock issueId={data.id} isEpic={isEpic} />
                )
              }
              sidebarToRender={(sidebarProps) => <IssueGanttSidebar {...sidebarProps} showAllBlocks isEpic={isEpic} />}
              enableBlockLeftResize={canEditBlock}
              enableBlockRightResize={canEditBlock}
              enableBlockMove={canEditBlock}
              enableReorder={appliedDisplayFilters?.order_by === "sort_order" && isAllowed && !rows.hasHierarchy}
              enableAddBlock={(id: string) => isAllowed && !isChecklistRowId(id)}
              enableSelection={isBulkOperationsEnabled && isAllowed}
              quickAdd={quickAdd}
              loadMoreBlocks={loadMoreIssues}
              canLoadMoreBlocks={nextPageResults}
              updateBlockDates={updateBlockDates}
              showAllBlocks
              enableDependency={(id: string) => !isChecklistRowId(id)}
              isEpic={isEpic}
              headerExtra={<GanttColorBySelect value={colorBy} onChange={setColorBy} />}
            />
          </div>
        </GanttHierarchyContext.Provider>
      </TimeLineTypeContext.Provider>
    </IssueLayoutHOC>
  );
});
