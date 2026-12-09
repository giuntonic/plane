/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import { useParams } from "next/navigation";
// plane imports
import { useTranslation } from "@plane/i18n";
import type { TDatedChecklistItem } from "@plane/types";
import { cn } from "@plane/utils";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import useIssuePeekOverviewRedirection from "@/hooks/use-issue-peek-overview-redirection";
import { usePlatformOS } from "@/hooks/use-platform-os";

type Props = {
  item: TDatedChecklistItem;
  isEpic?: boolean;
};

// Pespo (1.10): a checklist item with a due date, read-only, opens its work item.
export const CalendarChecklistItemRow = observer(function CalendarChecklistItemRow(props: Props) {
  const { item, isEpic } = props;
  const { t } = useTranslation();
  const { workspaceSlug } = useParams();
  const { isMobile } = usePlatformOS();
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { handleRedirection } = useIssuePeekOverviewRedirection(isEpic);
  const parent = getIssueById(item.issue);

  return (
    <button
      type="button"
      title={`${t("ui.gantt_checklist_item")} · ${parent?.name ?? ""}`}
      onClick={() => handleRedirection(workspaceSlug?.toString(), parent, isMobile)}
      className="flex w-full items-center gap-1.5 rounded-sm border border-dashed border-subtle px-1 py-0.5 text-left text-11 text-secondary hover:bg-surface-2"
    >
      <span
        aria-hidden
        className={cn("size-2.5 flex-shrink-0 rotate-45 rounded-[2px] border", {
          "border-success-strong bg-success-primary": item.is_completed,
          "border-accent-strong bg-accent-primary": !item.is_completed,
        })}
      />
      <span className={cn("truncate", { "line-through opacity-70": item.is_completed })}>{item.name}</span>
    </button>
  );
});
