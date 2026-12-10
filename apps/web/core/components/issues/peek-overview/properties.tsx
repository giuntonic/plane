/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { ChevronRight, Repeat } from "lucide-react";
import { observer } from "mobx-react";
// i18n
import { useTranslation } from "@plane/i18n";
// ui icons
import {
  CycleIcon,
  ModuleIcon,
  UserCirclePropertyIcon,
  EstimatePropertyIcon,
  ParentPropertyIcon,
} from "@plane/propel/icons";
import { cn, getDate } from "@plane/utils";
// components
import { EstimateDropdown } from "@/components/dropdowns/estimate";
import { ButtonAvatars } from "@/components/dropdowns/member/avatar";
import { SidebarPropertyListItem } from "@/components/common/layout/sidebar/property-list-item";
// helpers
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import { useMember } from "@/hooks/store/use-member";
import { useProject } from "@/hooks/store/use-project";
// plane web components
import { IssueParentSelectRoot } from "@/components/issues/parent-select-root";
import { IssueRecurrenceSelect } from "@/components/issues/recurrence";
import { IssueTimeProperty } from "@/components/issues/time-tracking";
import { IssueNextMeetingProperty } from "@/components/issues/issue-detail-widgets/meetings/next-meeting";
import type { TIssueOperations } from "../issue-detail";
import { workItemPropertiesPanelStore } from "../properties-panel";
import { IssueCycleSelect } from "../issue-detail/cycle-select";
import { IssueModuleSelect } from "../issue-detail/module-select";

interface IPeekOverviewProperties {
  workspaceSlug: string;
  projectId: string;
  issueId: string;
  disabled: boolean;
  issueOperations: TIssueOperations;
  /** Pespo: no meio do conteúdo (painel lateral e modal) a seção recolhe; na coluna da tela cheia, não. */
  collapsible?: boolean;
}

export const PeekOverviewProperties = observer(function PeekOverviewProperties(props: IPeekOverviewProperties) {
  const { workspaceSlug, projectId, issueId, issueOperations, disabled, collapsible = false } = props;
  const { t } = useTranslation();
  // store hooks
  const { getProjectById } = useProject();
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { getUserDetails } = useMember();
  // derived values
  const issue = getIssueById(issueId);
  if (!issue) return <></>;
  const createdByDetails = getUserDetails(issue?.created_by);
  const projectDetails = getProjectById(issue.project_id);
  const isEstimateEnabled = projectDetails?.estimate;

  const minDate = getDate(issue.start_date);
  minDate?.setDate(minDate.getDate());

  const maxDate = getDate(issue.target_date);
  maxDate?.setDate(maxDate.getDate());

  const isCollapsed = collapsible && workItemPropertiesPanelStore.isCollapsed;

  return (
    <div>
      {/* Pespo: a seção recolhe pela seta (ou pelo título); o navegador lembra a escolha */}
      <h6 className="text-body-xs-medium">
        {collapsible ? (
          <button
            type="button"
            onClick={workItemPropertiesPanelStore.toggleCollapsed}
            aria-expanded={!isCollapsed}
            className="-ml-1 flex items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-layer-transparent-hover"
          >
            <ChevronRight
              className={cn("size-3.5 text-tertiary transition-transform", { "rotate-90": !isCollapsed })}
              aria-hidden="true"
            />
            {t("common.properties")}
          </button>
        ) : (
          t("common.properties")
        )}
      </h6>
      <div className={cn("mt-3 w-full space-y-3", { "opacity-60": disabled, hidden: isCollapsed })}>
        {createdByDetails && (
          <SidebarPropertyListItem
            icon={UserCirclePropertyIcon}
            label={t("common.created_by")}
            childrenClassName="px-2"
          >
            <ButtonAvatars
              showTooltip
              userIds={createdByDetails?.display_name?.includes("-intake") ? null : createdByDetails?.id}
            />
            <span className="grow truncate text-body-xs-medium leading-5 text-secondary">
              {createdByDetails?.display_name?.includes("-intake") ? "Pespo Hub" : createdByDetails?.display_name}
            </span>
          </SidebarPropertyListItem>
        )}

        {isEstimateEnabled && (
          <SidebarPropertyListItem icon={EstimatePropertyIcon} label={t("common.estimate")}>
            <EstimateDropdown
              value={issue.estimate_point ?? undefined}
              onChange={(val) => issueOperations.update(workspaceSlug, projectId, issueId, { estimate_point: val })}
              projectId={projectId}
              disabled={disabled}
              buttonVariant="transparent-with-text"
              className="group w-full grow"
              buttonContainerClassName="w-full text-left h-7.5"
              buttonClassName={`text-body-xs-medium ${issue?.estimate_point !== undefined ? "" : "text-placeholder"}`}
              placeholder={t("none")}
              hideIcon
              dropdownArrow
              dropdownArrowClassName="h-3.5 w-3.5 hidden group-hover:inline"
            />
          </SidebarPropertyListItem>
        )}

        {projectDetails?.module_view && (
          <SidebarPropertyListItem icon={ModuleIcon} label={t("common.modules")}>
            <IssueModuleSelect
              className="w-full grow"
              workspaceSlug={workspaceSlug}
              projectId={projectId}
              issueId={issueId}
              issueOperations={issueOperations}
              disabled={disabled}
            />
          </SidebarPropertyListItem>
        )}

        {projectDetails?.cycle_view && (
          <SidebarPropertyListItem icon={CycleIcon} label={t("common.cycle")} appendElement={null}>
            <IssueCycleSelect
              className="h-7.5 w-full grow"
              workspaceSlug={workspaceSlug}
              projectId={projectId}
              issueId={issueId}
              issueOperations={issueOperations}
              disabled={disabled}
            />
          </SidebarPropertyListItem>
        )}

        <SidebarPropertyListItem icon={ParentPropertyIcon} label={t("common.parent")}>
          <IssueParentSelectRoot
            className="h-7.5 w-full grow"
            disabled={disabled}
            issueId={issueId}
            issueOperations={issueOperations}
            projectId={projectId}
            workspaceSlug={workspaceSlug}
          />
        </SidebarPropertyListItem>

        {/* Pespo: item recorrente */}
        <SidebarPropertyListItem icon={Repeat} label={t("issue_recurrence.label")}>
          <IssueRecurrenceSelect
            workspaceSlug={workspaceSlug}
            projectId={projectId}
            issueId={issueId}
            disabled={disabled}
          />
        </SidebarPropertyListItem>

        {/* Pespo: tempo gasto */}
        <IssueTimeProperty workspaceSlug={workspaceSlug} projectId={projectId} issueId={issueId} />

        {/* Pespo: próxima reunião (Google Calendar) */}
        <IssueNextMeetingProperty workspaceSlug={workspaceSlug} projectId={projectId} issueId={issueId} />
      </div>
    </div>
  );
});
