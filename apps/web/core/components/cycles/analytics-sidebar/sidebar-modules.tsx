/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
import { observer } from "mobx-react";
import Link from "next/link";
// plane imports
import { useTranslation } from "@plane/i18n";
import { Button } from "@plane/propel/button";
import { ModuleIcon, PlusIcon } from "@plane/propel/icons";
// components
import { CreateUpdateModuleModal } from "@/components/modules/modal";
// hooks
import { useModule } from "@/hooks/store/use-module";

type Props = {
  workspaceSlug: string;
  projectId: string;
  cycleId: string;
  isArchived?: boolean;
};

// Pespo 1.10: módulos que vivem dentro deste ciclo, com atalho para criar um já ligado a ele.
export const CycleSidebarModules = observer(function CycleSidebarModules(props: Props) {
  const { workspaceSlug, projectId, cycleId, isArchived } = props;
  const { t } = useTranslation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { getProjectModuleIds, getModuleById, fetchModules } = useModule();

  useEffect(() => {
    void fetchModules(workspaceSlug, projectId);
  }, [workspaceSlug, projectId, fetchModules]);

  const modules = (getProjectModuleIds(projectId) ?? [])
    .map((id) => getModuleById(id))
    .filter((moduleDetails) => moduleDetails && moduleDetails.cycle_id === cycleId && !moduleDetails.archived_at);

  return (
    <div className="flex flex-col gap-2 border-t border-subtle px-5 py-4">
      <CreateUpdateModuleModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        workspaceSlug={workspaceSlug}
        projectId={projectId}
        defaultCycleId={cycleId}
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-tertiary">
          <ModuleIcon className="size-4" />
          <span className="text-14">{t("modules")}</span>
          <span className="text-11">{modules.length}</span>
        </div>
        {!isArchived && (
          <Button variant="secondary" size="sm" prependIcon={<PlusIcon />} onClick={() => setIsCreateOpen(true)}>
            {t("ui.add_module_to_cycle")}
          </Button>
        )}
      </div>
      {modules.length === 0 ? (
        <p className="text-13 text-tertiary">{t("ui.cycle_without_modules")}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {modules.map((moduleDetails) => {
            const total = moduleDetails!.total_issues ?? 0;
            const done = moduleDetails!.completed_issues ?? 0;
            return (
              <li key={moduleDetails!.id}>
                <Link
                  href={`/${workspaceSlug}/projects/${projectId}/modules/${moduleDetails!.id}`}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-13 text-secondary hover:bg-layer-transparent-hover"
                >
                  <span className="truncate">{moduleDetails!.name}</span>
                  <span className="flex-shrink-0 text-11 text-tertiary">
                    {done}/{total}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});
