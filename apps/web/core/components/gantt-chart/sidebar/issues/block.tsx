/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { ChevronDown, ChevronRight } from "lucide-react";
import { useTranslation } from "@plane/i18n";
import { observer } from "mobx-react";
// plane imports
import type { IGanttBlock } from "@plane/types";
import { Row } from "@plane/ui";
import { cn } from "@plane/utils";
// components
import { MultipleSelectEntityAction } from "@/components/core/multiple-select";
import { IssueGanttSidebarBlock } from "@/components/issues/issue-layouts/gantt/blocks";
import type { TChecklistRowData } from "@/components/issues/issue-layouts/gantt/checklist-blocks";
import { ChecklistSidebarBlock } from "@/components/issues/issue-layouts/gantt/checklist-blocks";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import type { TSelectionHelper } from "@/hooks/use-multiple-select";
import { useTimeLineChartStore } from "@/hooks/use-timeline-chart";
// local imports
import { BLOCK_HEIGHT, GANTT_SELECT_GROUP } from "../../constants";
import { useGanttHierarchy } from "../../hierarchy/context";
import { isChecklistRowId } from "../../hierarchy/rows";

type Props = {
  block: IGanttBlock;
  enableSelection: boolean;
  isDragging: boolean;
  selectionHelpers?: TSelectionHelper;
  isEpic?: boolean;
};

export const IssuesSidebarBlock = observer(function IssuesSidebarBlock(props: Props) {
  const { t } = useTranslation();
  const { block, enableSelection, isDragging, selectionHelpers, isEpic = false } = props;
  // store hooks
  const { updateActiveBlockId, isBlockActive, getNumberOfDaysFromPosition } = useTimeLineChartStore();
  const { getIsIssuePeeked } = useIssueDetail();
  const { getDepth, getChildCount, isCollapsed, toggleCollapsed, getProgress } = useGanttHierarchy();

  const isBlockComplete = !!block?.start_date && !!block?.target_date;
  const duration = isBlockComplete ? getNumberOfDaysFromPosition(block?.position?.width) : undefined;

  if (!block?.data) return null;

  const isIssueSelected = selectionHelpers?.getIsEntitySelected(block.id);
  const isIssueFocused = selectionHelpers?.getIsEntityActive(block.id);
  const isBlockHoveredOn = isBlockActive(block.id);
  // Pespo (1.10): hierarchy
  const isChecklistRow = isChecklistRowId(block.id);
  const depth = getDepth(block.id);
  const childCount = getChildCount(block.id);
  const collapsed = isCollapsed(block.id);
  const progress = getProgress(block.id);

  return (
    <div
      className={cn("group/list-block", {
        "rounded-sm bg-layer-1": isDragging,
        "rounded-l-sm border border-r-0 border-accent-strong": getIsIssuePeeked(block.data.id),
        "border border-r-0 border-strong-1": isIssueFocused,
      })}
      onMouseEnter={() => updateActiveBlockId(block.id)}
      onMouseLeave={() => updateActiveBlockId(null)}
    >
      <Row
        className={cn(
          "group flex w-full items-center gap-2 bg-layer-transparent pr-4 hover:bg-layer-transparent-hover",
          {
            "bg-layer-transparent-hover": isBlockHoveredOn,
            "bg-accent-primary/5 hover:bg-accent-primary/10": isIssueSelected,
            "bg-accent-primary/10": isIssueSelected && isBlockHoveredOn,
          }
        )}
        style={{
          height: `${BLOCK_HEIGHT}px`,
          paddingLeft: depth > 0 ? `${depth * 20 + 16}px` : undefined,
        }}
      >
        {!isChecklistRow && (
          <div className="flex w-4 flex-shrink-0 items-center justify-center">
            {childCount > 0 && (
              <button
                type="button"
                onClick={() => toggleCollapsed(block.id)}
                aria-label={collapsed ? t("ui.gantt_expand") : t("ui.gantt_collapse")}
                aria-expanded={!collapsed}
                className="rounded-sm text-tertiary hover:bg-layer-transparent-hover hover:text-primary"
              >
                {collapsed ? <ChevronRight className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              </button>
            )}
          </div>
        )}
        {enableSelection && selectionHelpers && !isChecklistRow && (
          <div className="absolute left-1 flex items-center gap-2">
            <MultipleSelectEntityAction
              className={cn(
                "pointer-events-none opacity-0 transition-opacity group-hover/list-block:pointer-events-auto group-hover/list-block:opacity-100",
                {
                  "pointer-events-auto opacity-100": isIssueSelected,
                }
              )}
              groupId={GANTT_SELECT_GROUP}
              id={block.id}
              selectionHelpers={selectionHelpers}
            />
          </div>
        )}
        <div className="flex h-full flex-grow items-center justify-between gap-2 truncate">
          <div className="flex-grow truncate">
            {isChecklistRow ? (
              <ChecklistSidebarBlock data={block.data as unknown as TChecklistRowData} isEpic={isEpic} />
            ) : (
              <IssueGanttSidebarBlock issueId={block.data.id} isEpic={isEpic} />
            )}
          </div>
          {progress && progress.total > 0 && (
            <div className="flex-shrink-0 text-11 text-tertiary">
              {progress.done}/{progress.total}
            </div>
          )}
          {!isChecklistRow && duration && (
            <div className="flex-shrink-0 text-13 text-secondary">
              <span>
                {duration} {t("ui.jsx_day")}
                {duration > 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>
      </Row>
    </div>
  );
});
