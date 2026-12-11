/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useTranslation } from "@plane/i18n";
import { useParams } from "next/navigation";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TIssue, TIssueGroupByOptions, TIssueOrderByOptions } from "@plane/types";
import { EIssuesStoreType } from "@plane/types";
import { getStateIdForGroup } from "@plane/utils";
import type { GroupDropLocation } from "@/components/issues/issue-layouts/utils";
import { handleGroupDragDrop } from "@/components/issues/issue-layouts/utils";
import { isApprovalBlockedError } from "@/components/issues/piece-approval/helpers";
import { ISSUE_FILTER_DEFAULT_DATA } from "@/store/issue/helpers/base-issues.store";
import { useIssueDetail } from "./store/use-issue-detail";
import { useIssues } from "./store/use-issues";
import { useMember } from "./store/use-member";
import { useProjectState } from "./store/use-project-state";
import { useIssuesActions } from "./use-issues-actions";

type DNDStoreType =
  | EIssuesStoreType.PROJECT
  | EIssuesStoreType.MODULE
  | EIssuesStoreType.CYCLE
  | EIssuesStoreType.PROJECT_VIEW
  | EIssuesStoreType.PROFILE
  | EIssuesStoreType.GLOBAL
  | EIssuesStoreType.ARCHIVED
  | EIssuesStoreType.WORKSPACE_DRAFT
  | EIssuesStoreType.TEAM
  | EIssuesStoreType.TEAM_VIEW
  | EIssuesStoreType.EPIC
  | EIssuesStoreType.TEAM_PROJECT_WORK_ITEMS;

export const useGroupIssuesDragNDrop = (
  storeType: DNDStoreType,
  orderBy: TIssueOrderByOptions | undefined,
  groupBy: TIssueGroupByOptions | undefined,
  subGroupBy?: TIssueGroupByOptions
) => {
  const { t } = useTranslation();
  const { workspaceSlug } = useParams();

  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const { updateIssue } = useIssuesActions(storeType);
  const {
    issues: { getIssueIds, addCycleToIssue, removeCycleFromIssue, changeModulesInIssue },
  } = useIssues(storeType);
  const { getProjectStates } = useProjectState();
  const {
    project: { fetchProjectMembers, getProjectMemberFetchStatus, getProjectMemberIds },
  } = useMember();

  // Pespo: o servidor descarta, sem avisar, o responsável que não é do projeto (e o item ficaria sem ninguém)
  const canBeAssignedInProject = async (projectId: string, memberIds: string[]) => {
    if (!getProjectMemberFetchStatus(projectId) && workspaceSlug)
      await fetchProjectMembers(workspaceSlug.toString(), projectId);
    const projectMemberIds = getProjectMemberIds(projectId, false) ?? [];
    return memberIds.every((memberId) => projectMemberIds.includes(memberId));
  };

  /**
   * update Issue on Drop, checks if modules or cycles are changed and then calls appropriate functions
   * @param projectId
   * @param issueId
   * @param data
   * @param issueUpdates
   */
  const updateIssueOnDrop = async (
    projectId: string,
    issueId: string,
    data: Partial<TIssue>,
    issueUpdates: {
      [groupKey: string]: {
        ADD: string[];
        REMOVE: string[];
      };
    }
  ) => {
    const errorToastProps = {
      type: TOAST_TYPE.ERROR,
      title: t("toast.error"),
      message: t("ui.error_while_updating_work_item"),
    };
    // Pespo: a coluna é um grupo de estado; o item recebe o estado equivalente do projeto dele
    const stateGroupKey = ISSUE_FILTER_DEFAULT_DATA["state_detail.group"];
    const stateGroup = data[stateGroupKey];
    if (stateGroup) {
      const stateId = getStateIdForGroup(getProjectStates(projectId), stateGroup.toString());
      if (!stateId) {
        setToast({ ...errorToastProps, message: t("ui.project_has_no_state_in_group") });
        return;
      }
      data.state_id = stateId;
      delete data[stateGroupKey];
    }

    // Pespo: com itens de vários projetos na mesma coluna, soltar um card não pode mexer na ordem manual do projeto
    if (storeType === EIssuesStoreType.GLOBAL) {
      delete data.sort_order;
      const newAssigneeIds = issueUpdates[ISSUE_FILTER_DEFAULT_DATA["assignees"]]?.ADD ?? [];
      if (newAssigneeIds.length > 0 && !(await canBeAssignedInProject(projectId, newAssigneeIds))) {
        setToast({ ...errorToastProps, message: t("ui.member_is_not_in_the_project") });
        return;
      }
    }

    const moduleKey = ISSUE_FILTER_DEFAULT_DATA["module"];
    const cycleKey = ISSUE_FILTER_DEFAULT_DATA["cycle"];

    const isModuleChanged = Object.keys(data).includes(moduleKey);
    const isCycleChanged = Object.keys(data).includes(cycleKey);

    if (isCycleChanged && workspaceSlug) {
      if (data[cycleKey]) {
        addCycleToIssue(workspaceSlug.toString(), projectId, data[cycleKey]?.toString() ?? "", issueId).catch(() =>
          setToast(errorToastProps)
        );
      } else {
        removeCycleFromIssue(workspaceSlug.toString(), projectId, issueId).catch(() => setToast(errorToastProps));
      }
      delete data[cycleKey];
    }

    if (isModuleChanged && workspaceSlug && issueUpdates[moduleKey]) {
      changeModulesInIssue(
        workspaceSlug.toString(),
        projectId,
        issueId,
        issueUpdates[moduleKey].ADD,
        issueUpdates[moduleKey].REMOVE
      ).catch(() => setToast(errorToastProps));
      delete data[moduleKey];
    }

    if (!updateIssue) return;
    updateIssue(projectId, issueId, data).catch((error: unknown) => {
      // Pespo: a peça bloqueada já tem o aviso dela (PieceApprovalBlockedToast)
      if (!isApprovalBlockedError(error)) setToast(errorToastProps);
    });
  };

  const handleOnDrop = async (source: GroupDropLocation, destination: GroupDropLocation) => {
    if (
      source.columnId &&
      destination.columnId &&
      destination.columnId === source.columnId &&
      destination.id === source.id
    )
      return;

    await handleGroupDragDrop(
      source,
      destination,
      getIssueById,
      getIssueIds,
      updateIssueOnDrop,
      groupBy,
      subGroupBy,
      orderBy !== "sort_order"
    ).catch((err) => {
      setToast({
        title: t("toast.error"),
        type: TOAST_TYPE.ERROR,
        message: err?.detail ?? t("ui.failed_to_perform_this_action"),
      });
    });
  };

  return handleOnDrop;
};
