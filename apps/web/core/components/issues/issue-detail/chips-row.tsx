/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { cn, getDate, renderFormattedPayloadDate, shouldHighlightIssueDueDate } from "@plane/utils";
// components
import { DateDropdown } from "@/components/dropdowns/date";
import { MemberDropdown } from "@/components/dropdowns/member/dropdown";
import { PriorityDropdown } from "@/components/dropdowns/priority";
import { StateDropdown } from "@/components/dropdowns/state/dropdown";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import { useProjectState } from "@/hooks/store/use-project-state";
// local imports
import { IssueLabel } from "./label";
import type { TIssueOperations } from "./root";

type Props = {
  workspaceSlug: string;
  projectId: string;
  issueId: string;
  issueOperations: TIssueOperations;
  disabled: boolean;
};

// Pespo (1.10): the properties people touch most (state, assignees, priority, dates, labels) sit
// right under the title, as chips, like a Trello card. The rest stays in the properties column.
export const IssueChipsRow = observer(function IssueChipsRow(props: Props) {
  const { workspaceSlug, projectId, issueId, issueOperations, disabled } = props;
  const { t } = useTranslation();
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { getStateById } = useProjectState();
  const issue = getIssueById(issueId);
  if (!issue) return null;

  const stateDetails = getStateById(issue.state_id);
  const minDate = getDate(issue.start_date);
  const maxDate = getDate(issue.target_date);
  const update = (data: Record<string, unknown>) => issueOperations.update(workspaceSlug, projectId, issueId, data);

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("common.properties")}>
      <StateDropdown
        value={issue.state_id}
        onChange={(val) => update({ state_id: val })}
        projectId={projectId}
        disabled={disabled}
        buttonVariant="border-with-text"
        buttonClassName="text-body-xs-regular"
      />
      <MemberDropdown
        value={issue.assignee_ids ?? undefined}
        onChange={(val) => update({ assignee_ids: val })}
        disabled={disabled}
        projectId={projectId}
        placeholder={t("issue.add.assignee")}
        multiple
        buttonVariant={(issue.assignee_ids?.length ?? 0) > 1 ? "border-without-text" : "border-with-text"}
        buttonClassName="text-body-xs-regular"
      />
      <PriorityDropdown
        value={issue.priority}
        onChange={(val) => update({ priority: val })}
        disabled={disabled}
        buttonVariant="border-with-text"
        buttonClassName="text-body-xs-regular"
      />
      <DateDropdown
        placeholder={t("issue.add.start_date")}
        value={issue.start_date}
        onChange={(val) => update({ start_date: val ? renderFormattedPayloadDate(val) : null })}
        maxDate={maxDate ?? undefined}
        disabled={disabled}
        buttonVariant="border-with-text"
        buttonClassName={cn("text-body-xs-regular", { "text-placeholder": !issue.start_date })}
        clearIconClassName="h-3 w-3 hidden group-hover:inline"
      />
      <DateDropdown
        placeholder={t("issue.add.due_date")}
        value={issue.target_date}
        onChange={(val) => update({ target_date: val ? renderFormattedPayloadDate(val) : null })}
        minDate={minDate ?? undefined}
        disabled={disabled}
        buttonVariant="border-with-text"
        buttonClassName={cn("text-body-xs-regular", {
          "text-placeholder": !issue.target_date,
          "text-danger-primary": shouldHighlightIssueDueDate(issue.target_date, stateDetails?.group),
        })}
        clearIconClassName="h-3 w-3 hidden group-hover:inline text-primary"
      />
      <IssueLabel workspaceSlug={workspaceSlug} projectId={projectId} issueId={issueId} disabled={disabled} />
    </div>
  );
});
