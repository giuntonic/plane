/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useMemo } from "react";
import { observer } from "mobx-react";
import { useParams, useSearchParams } from "next/navigation";
// components
import { EUserPermissionsLevel } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { EmptyStateDetailed } from "@plane/propel/empty-state";
import { EUserProjectRoles } from "@plane/types";
import { ContentWrapper, Row, ERowVariant } from "@plane/ui";
// components
import { ModuleCardItem, ModuleListItem, ModulePeekOverview, ModulesListGanttChartView } from "@/components/modules";
import { CycleModuleBoardLayoutLoader } from "@/components/ui/loader/cycle-module-board-loader";
import { CycleModuleListLayoutLoader } from "@/components/ui/loader/cycle-module-list-loader";
import { GanttLayoutLoader } from "@/components/ui/loader/layouts/gantt-layout-loader";
// hooks
import { useCommandPalette } from "@/hooks/store/use-command-palette";
import { useCycle } from "@/hooks/store/use-cycle";
import { useModule } from "@/hooks/store/use-module";
import { useModuleFilter } from "@/hooks/store/use-module-filter";
import { useUserPermissions } from "@/hooks/store/user";

export const ModulesListView = observer(function ModulesListView() {
  // router
  const { workspaceSlug, projectId } = useParams();
  const searchParams = useSearchParams();
  const peekModule = searchParams.get("peekModule");
  // plane hooks
  const { t } = useTranslation();
  // store hooks
  const { toggleCreateModuleModal } = useCommandPalette();
  const { getProjectModuleIds, getFilteredModuleIds, getModuleById, loader } = useModule();
  const { getProjectCycleIds, getCycleById, fetchAllCycles } = useCycle();
  const { currentProjectDisplayFilters: displayFilters } = useModuleFilter();
  const { allowPermissions } = useUserPermissions();
  // derived values
  const projectModuleIds = projectId ? getProjectModuleIds(projectId.toString()) : undefined;
  const filteredModuleIds = projectId ? getFilteredModuleIds(projectId.toString()) : undefined;
  const canPerformEmptyStateActions = allowPermissions(
    [EUserProjectRoles.ADMIN, EUserProjectRoles.MEMBER],
    EUserPermissionsLevel.PROJECT
  );

  // Pespo 1.10: módulos agrupados pelo ciclo a que pertencem; os antigos, sem ciclo, ficam no fim.
  const cycleGroups = useMemo(() => {
    const byCycle = new Map<string | null, string[]>();
    (filteredModuleIds ?? []).forEach((moduleId) => {
      const cycleId = getModuleById(moduleId)?.cycle_id ?? null;
      byCycle.set(cycleId, [...(byCycle.get(cycleId) ?? []), moduleId]);
    });
    const orderedCycleIds = (projectId ? (getProjectCycleIds(projectId.toString()) ?? []) : []).filter((id) =>
      byCycle.has(id)
    );
    const ordered = new Set(orderedCycleIds);
    const leftovers = [...byCycle.keys()].filter((id) => id !== null && !ordered.has(id));
    return [...orderedCycleIds, ...(leftovers as string[]), ...(byCycle.has(null) ? [null] : [])].map((cycleId) => ({
      cycleId,
      moduleIds: byCycle.get(cycleId) ?? [],
    }));
  }, [filteredModuleIds, getModuleById, getProjectCycleIds, projectId]);

  useEffect(() => {
    if (workspaceSlug && projectId) void fetchAllCycles(workspaceSlug.toString(), projectId.toString());
  }, [workspaceSlug, projectId, fetchAllCycles]);

  const renderGroupTitle = (cycleId: string | null, count: number) => {
    const cycle = cycleId ? getCycleById(cycleId) : null;
    return (
      <div className="flex items-center gap-2 px-1 pt-3 pb-1 text-13 font-medium text-secondary">
        <span className="truncate">{cycle?.name ?? t("ui.module_without_cycle")}</span>
        <span className="text-11 text-tertiary">{count}</span>
      </div>
    );
  };

  if (loader || !projectModuleIds || !filteredModuleIds)
    return (
      <>
        {displayFilters?.layout === "list" && <CycleModuleListLayoutLoader />}
        {displayFilters?.layout === "board" && <CycleModuleBoardLayoutLoader />}
        {displayFilters?.layout === "gantt" && <GanttLayoutLoader />}
      </>
    );

  if (projectModuleIds.length === 0)
    return (
      <EmptyStateDetailed
        assetKey="module"
        title={t("project_empty_state.modules.title")}
        description={t("project_empty_state.modules.description")}
        actions={[
          {
            label: t("project_empty_state.modules.cta_primary"),
            onClick: () => toggleCreateModuleModal(true),
            disabled: !canPerformEmptyStateActions,
            variant: "primary",
          },
        ]}
      />
    );

  if (filteredModuleIds.length === 0)
    return (
      <EmptyStateDetailed
        assetKey="search"
        title={t("common_empty_state.search.title")}
        description={t("common_empty_state.search.description")}
      />
    );

  return (
    <ContentWrapper variant={ERowVariant.HUGGING}>
      <div className="flex size-full justify-between">
        {displayFilters?.layout === "list" && (
          <div className="vertical-scrollbar scrollbar-lg flex size-full flex-col overflow-y-auto">
            <p className="px-page-x pt-3 text-11 text-tertiary">{t("ui.modules_grouped_by_cycle_hint")}</p>
            {cycleGroups.map(({ cycleId, moduleIds }) => (
              <div key={cycleId ?? "no-cycle"}>
                {renderGroupTitle(cycleId, moduleIds.length)}
                {/* Pespo (1.10): só a lista inteira rola. Um ListLayout por grupo criava uma área de rolagem do
                    tamanho do grupo, e o calendário de datas da linha abria cortado dentro dela. */}
                <Row variant={ERowVariant.HUGGING} className="flex w-full flex-col">
                  {moduleIds.map((moduleId) => (
                    <ModuleListItem key={moduleId} moduleId={moduleId} />
                  ))}
                </Row>
              </div>
            ))}
          </div>
        )}
        {displayFilters?.layout === "board" && (
          <Row className="vertical-scrollbar scrollbar-lg size-full overflow-y-auto py-page-y">
            <p className="text-11 text-tertiary">{t("ui.modules_grouped_by_cycle_hint")}</p>
            {cycleGroups.map(({ cycleId, moduleIds }) => (
              <div key={cycleId ?? "no-cycle"} className="mb-4">
                {renderGroupTitle(cycleId, moduleIds.length)}
                <div
                  className={`grid grid-cols-1 gap-6 ${
                    peekModule
                      ? "3xl:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2"
                      : "3xl:grid-cols-4 lg:grid-cols-2 xl:grid-cols-3"
                  } auto-rows-max transition-all`}
                >
                  {moduleIds.map((moduleId) => (
                    <ModuleCardItem key={moduleId} moduleId={moduleId} />
                  ))}
                </div>
              </div>
            ))}
          </Row>
        )}
        {displayFilters?.layout === "gantt" && (
          <div className="size-full overflow-hidden">
            <ModulesListGanttChartView />
          </div>
        )}
        <div className="flex-shrink-0">
          <ModulePeekOverview projectId={projectId?.toString() ?? ""} workspaceSlug={workspaceSlug?.toString() ?? ""} />
        </div>
      </div>
    </ContentWrapper>
  );
});
