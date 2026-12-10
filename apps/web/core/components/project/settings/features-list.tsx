/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import { Shapes } from "lucide-react";
import { observer } from "mobx-react";
// plane imports
import { i18nInstance, useTranslation } from "@plane/i18n";
import { TOAST_TYPE, setPromiseToast, setToast } from "@plane/propel/toast";
import { Tooltip } from "@plane/propel/tooltip";
import type { IProject } from "@plane/types";
import { AlertModalCore } from "@plane/ui";
import { CycleIcon, IntakeIcon, ModuleIcon, PageIcon, ViewsIcon } from "@plane/propel/icons";
// components
import { SettingsBoxedControlItem } from "@/components/settings/boxed-control-item";
import { SettingsHeading } from "@/components/settings/heading";
// hooks
import { useProject } from "@/hooks/store/use-project";
// plane web imports
import { UpgradeBadge } from "@/components/workspace/upgrade-badge";
// local imports
import { ProjectFeatureToggle } from "./helper";

type Props = {
  workspaceSlug: string;
  projectId: string;
  isAdmin: boolean;
};

const PROJECT_FEATURES_LIST = {
  cycles: {
    key: "cycles",
    property: "cycle_view",
    get title() {
      return i18nInstance.t("cycles");
    },
    get description() {
      return i18nInstance.t("ui.timebox_work_as_you_see_fit_per");
    },
    icon: <CycleIcon className="h-5 w-5 flex-shrink-0 rotate-180 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
  modules: {
    key: "modules",
    property: "module_view",
    get title() {
      return i18nInstance.t("modules");
    },
    get description() {
      return i18nInstance.t("ui.group_work_into_sub_project_like_set");
    },
    icon: <ModuleIcon width={20} height={20} className="flex-shrink-0 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
  views: {
    key: "views",
    property: "issue_views_view",
    get title() {
      return i18nInstance.t("views");
    },
    get description() {
      return i18nInstance.t("ui.save_sorts_filters_and_display_options_for");
    },
    icon: <ViewsIcon className="h-5 w-5 flex-shrink-0 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
  pages: {
    key: "pages",
    property: "page_view",
    get title() {
      return i18nInstance.t("pages");
    },
    get description() {
      return i18nInstance.t("ui.write_anything_like_you_write_anything");
    },
    icon: <PageIcon className="h-5 w-5 flex-shrink-0 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
  inbox: {
    key: "intake",
    property: "inbox_view",
    get title() {
      return i18nInstance.t("intake");
    },
    get description() {
      return i18nInstance.t("ui.consider_and_discuss_work_items_before_you");
    },
    icon: <IntakeIcon className="h-5 w-5 flex-shrink-0 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
  // Pespo: aba "Peças" (painel de peças do cliente)
  pieces: {
    key: "pieces",
    property: "pieces_view",
    get title() {
      return i18nInstance.t("pieces");
    },
    get description() {
      return i18nInstance.t("pieces_description");
    },
    icon: <Shapes className="h-5 w-5 flex-shrink-0 text-tertiary" />,
    isPro: false,
    isEnabled: true,
  },
};

export const ProjectFeaturesList = observer(function ProjectFeaturesList(props: Props) {
  const { workspaceSlug, projectId, isAdmin } = props;
  // store hooks
  const { t } = useTranslation();
  const { getProjectById, updateProject } = useProject();
  // Pespo 1.10: desligar Ciclos desliga Módulos, então pedimos confirmação
  const [isCyclesOffConfirmOpen, setIsCyclesOffConfirmOpen] = useState(false);
  // derived values
  const currentProjectDetails = getProjectById(projectId);

  const applyFeatureChange = (featureProperty: string, extra: Partial<IProject> = {}) => {
    if (!workspaceSlug || !projectId || !currentProjectDetails) return;

    // making the request to update the project feature
    const settingsPayload = {
      [featureProperty]: !currentProjectDetails?.[featureProperty as keyof IProject],
      ...extra,
    };
    const updateProjectPromise = updateProject(workspaceSlug, projectId, settingsPayload);

    setPromiseToast(updateProjectPromise, {
      loading: t("ui.updating_project_feature"),
      success: {
        title: t("toast.success"),
        message: () => t("ui.project_feature_updated"),
      },
      error: {
        title: t("toast.error"),
        message: () => t("ui.project_feature_update_failed"),
      },
    });
    void updateProjectPromise.then(() => {
      return undefined;
    });
  };

  const handleSubmit = (_featureKey: string, featureProperty: string) => {
    if (!currentProjectDetails) return;
    // Módulos só existem dentro de ciclos
    if (featureProperty === "module_view" && !currentProjectDetails.module_view && !currentProjectDetails.cycle_view) {
      setToast({
        type: TOAST_TYPE.INFO,
        title: t("ui.modules_need_cycles_title"),
        message: t("ui.modules_need_cycles_message"),
      });
      return;
    }
    if (featureProperty === "cycle_view" && currentProjectDetails.cycle_view && currentProjectDetails.module_view) {
      setIsCyclesOffConfirmOpen(true);
      return;
    }
    applyFeatureChange(featureProperty);
  };

  return (
    <>
      <div>
        <SettingsHeading title={t("projects_and_issues")} description={t("projects_and_issues_description")} />
        <div className="mt-6 flex flex-col gap-y-4">
          {Object.entries(PROJECT_FEATURES_LIST).map(([featureItemKey, featureItem]) => (
            <div key={featureItemKey}>
              <SettingsBoxedControlItem
                title={
                  <span className="flex items-center gap-2">
                    {t(featureItem.key)}
                    {featureItem.isPro && (
                      <Tooltip tooltipContent={t("ui.pro_feature")} position="top">
                        <UpgradeBadge className="rounded-sm" />
                      </Tooltip>
                    )}
                  </span>
                }
                description={t(`${featureItem.key}_description`)}
                control={
                  <ProjectFeatureToggle
                    workspaceSlug={workspaceSlug}
                    projectId={projectId}
                    featureItem={featureItem}
                    value={Boolean(currentProjectDetails?.[featureItem.property as keyof IProject])}
                    handleSubmit={handleSubmit}
                    disabled={!isAdmin}
                  />
                }
              />
              {/* {currentProjectDetails?.[featureItem.property as keyof IProject] && (
                <div className="pl-14">{featureItem.renderChildren?.(currentProjectDetails, workspaceSlug)}</div>
              )} */}
            </div>
          ))}
        </div>
      </div>
      <AlertModalCore
        isOpen={isCyclesOffConfirmOpen}
        handleClose={() => setIsCyclesOffConfirmOpen(false)}
        handleSubmit={async () => {
          applyFeatureChange("cycle_view", { module_view: false });
          setIsCyclesOffConfirmOpen(false);
        }}
        isSubmitting={false}
        title={t("ui.turn_off_cycles_title")}
        content={t("ui.turn_off_cycles_message")}
        primaryButtonText={{ loading: t("ui.turn_off"), default: t("ui.turn_off") }}
      />
    </>
  );
});
