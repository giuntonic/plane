/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import { useParams } from "next/navigation";
// plane imports
import { useTranslation } from "@plane/i18n";
import { Tooltip } from "@plane/propel/tooltip";
import { cn, renderFormattedDate } from "@plane/utils";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import useIssuePeekOverviewRedirection from "@/hooks/use-issue-peek-overview-redirection";
import { usePlatformOS } from "@/hooks/use-platform-os";

// Pespo (1.10): linhas de checklist com data no gantt. Só leitura: a data e o estado do item
// continuam sendo editados no próprio item de trabalho.
export type TChecklistRowData = {
  id: string;
  name: string;
  is_completed: boolean;
  issue_id: string;
  due_date: string;
  is_checklist_item: true;
};

type Props = {
  data: TChecklistRowData;
  isEpic?: boolean;
};

const useOpenParent = (parentId: string, isEpic?: boolean) => {
  const { workspaceSlug } = useParams();
  const { isMobile } = usePlatformOS();
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { handleRedirection } = useIssuePeekOverviewRedirection(isEpic);
  return () => handleRedirection(workspaceSlug?.toString(), getIssueById(parentId), isMobile);
};

/** The marker on the chart: a diamond on the due date with the item's name beside it. */
export const ChecklistGanttBlock = observer(function ChecklistGanttBlock(props: Props) {
  const { data, isEpic } = props;
  const { t } = useTranslation();
  const open = useOpenParent(data.issue_id, isEpic);

  return (
    <Tooltip tooltipContent={`${data.name} · ${renderFormattedDate(data.due_date)}`}>
      {/* oxlint-disable-next-line jsx_a11y/click-events-have-key-events oxlint-disable-next-line jsx_a11y/no-static-element-interactions */}
      <div className="relative flex h-full w-full cursor-pointer items-center justify-center" onClick={open}>
        <span
          aria-label={t("ui.gantt_checklist_item")}
          className={cn("size-3 rotate-45 rounded-[2px] border", {
            "border-success-strong bg-success-primary": data.is_completed,
            "border-accent-strong bg-accent-primary": !data.is_completed,
          })}
        />
        <span
          className={cn("pointer-events-none absolute left-full ml-1.5 text-11 whitespace-nowrap text-secondary", {
            "line-through opacity-70": data.is_completed,
          })}
        >
          {data.name}
        </span>
      </div>
    </Tooltip>
  );
});

/** The row in the sidebar: a read-only check, the name and the due date. */
export const ChecklistSidebarBlock = observer(function ChecklistSidebarBlock(props: Props) {
  const { data, isEpic } = props;
  const { t } = useTranslation();
  const open = useOpenParent(data.issue_id, isEpic);

  return (
    <button
      type="button"
      onClick={open}
      className="flex w-full items-center gap-2 text-left text-12 text-secondary"
      title={t("ui.gantt_checklist_item")}
    >
      <span
        aria-hidden
        className={cn("flex size-3.5 flex-shrink-0 items-center justify-center rounded-[3px] border text-[9px]", {
          "border-success-strong bg-success-primary text-on-color": data.is_completed,
          "border-strong": !data.is_completed,
        })}
      >
        {data.is_completed ? "✓" : ""}
      </span>
      <span className={cn("flex-grow truncate", { "line-through opacity-70": data.is_completed })}>{data.name}</span>
      <span className="flex-shrink-0 text-11 text-tertiary">{renderFormattedDate(data.due_date)}</span>
    </button>
  );
});
