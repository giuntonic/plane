/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useTranslation } from "@plane/i18n";
import { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { useForm } from "react-hook-form";
// Plane imports
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { IModule } from "@plane/types";
import { EIssuesStoreType } from "@plane/types";
import { EModalPosition, EModalWidth, ModalCore } from "@plane/ui";
// components
import { EntityTemplateSelect } from "@/components/entity-templates/template-select";
import { useEntityTemplateForCreate } from "@/components/entity-templates/use-template-for-create";
import { ModuleForm } from "@/components/modules";
// hooks
import { getModuleUpdateErrorMessage } from "@/helpers/module-update-error";
import { useIssues } from "@/hooks/store/use-issues";
import { useModule } from "@/hooks/store/use-module";
import { useProject } from "@/hooks/store/use-project";
import useKeypress from "@/hooks/use-keypress";
import { usePlatformOS } from "@/hooks/use-platform-os";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  data?: IModule;
  workspaceSlug: string;
  projectId: string;
  /** Pespo 1.10: ciclo já escolhido ao criar a partir de um ciclo. */
  defaultCycleId?: string;
};

const defaultValues: Partial<IModule> = {
  name: "",
  description: "",
  status: "backlog",
  lead_id: null,
  member_ids: [],
};

export const CreateUpdateModuleModal = observer(function CreateUpdateModuleModal(props: Props) {
  const { t } = useTranslation();
  const { isOpen, onClose, data, workspaceSlug, projectId, defaultCycleId } = props;
  // states
  const [activeProject, setActiveProject] = useState<string | null>(null);
  // store hooks
  const { workspaceProjectIds } = useProject();
  const { createModule, updateModuleDetails, fetchModuleDetails } = useModule();
  const { issues: projectIssues } = useIssues(EIssuesStoreType.PROJECT);
  const { isMobile } = usePlatformOS();
  // Pespo: criar o módulo a partir de um modelo (os itens do modelo entram depois de criar).
  const template = useEntityTemplateForCreate(workspaceSlug, "module");

  const handleClose = () => {
    reset(defaultValues);
    template.clear();
    onClose();
  };

  const { reset } = useForm<IModule>({
    defaultValues,
  });

  const handleCreateModule = async (payload: Partial<IModule>) => {
    if (!workspaceSlug || !projectId) return;

    const selectedProjectId = payload.project_id ?? projectId.toString();
    await createModule(workspaceSlug.toString(), selectedProjectId, payload)
      // oxlint-disable-next-line promise/always-return
      .then(async (res) => {
        if (template.templateId && res?.id) {
          await template.apply({ project_id: selectedProjectId, module_id: res.id });
          void fetchModuleDetails(workspaceSlug.toString(), selectedProjectId, res.id);
          void projectIssues.fetchIssuesWithExistingPagination(workspaceSlug.toString(), selectedProjectId, "mutation");
        }
        handleClose();
        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: t("toast.success"),
          message: t("ui.module_created_successfully"),
        });
      })
      .catch((err) => {
        setToast({
          type: TOAST_TYPE.ERROR,
          title: t("toast.error"),
          message: err?.detail ?? err?.error ?? t("ui.module_create_failed"),
        });
      });
  };

  const handleUpdateModule = async (payload: Partial<IModule>) => {
    if (!workspaceSlug || !projectId || !data) return;

    const selectedProjectId = payload.project_id ?? projectId.toString();
    await updateModuleDetails(workspaceSlug.toString(), selectedProjectId, data.id, payload)
      // oxlint-disable-next-line promise/always-return
      .then((_res) => {
        handleClose();

        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: t("toast.success"),
          message: t("ui.module_updated_successfully"),
        });
      })
      .catch((err) => {
        setToast({
          type: TOAST_TYPE.ERROR,
          title: t("toast.error"),
          message: getModuleUpdateErrorMessage(err),
        });
      });
  };

  const handleFormSubmit = async (formData: Partial<IModule>) => {
    if (!workspaceSlug || !projectId) return;

    const payload: Partial<IModule> = {
      ...formData,
    };
    if (!data) await handleCreateModule(payload);
    else await handleUpdateModule(payload);
  };

  useEffect(() => {
    // if modal is closed, reset active project to null
    // and return to avoid activeProject being set to some other project
    if (!isOpen) {
      setActiveProject(null);
      return;
    }

    // if data is present, set active project to the project of the
    // issue. This has more priority than the project in the url.
    if (data && data.project_id) {
      setActiveProject(data.project_id);
      return;
    }

    // if data is not present, set active project to the project
    // in the url. This has the least priority.
    if (workspaceProjectIds && workspaceProjectIds.length > 0 && !activeProject)
      setActiveProject(projectId ?? workspaceProjectIds?.[0] ?? null);
  }, [activeProject, data, projectId, workspaceProjectIds, isOpen]);

  useKeypress("Escape", () => {
    if (isOpen) handleClose();
  });

  return (
    <ModalCore isOpen={isOpen} position={EModalPosition.TOP} width={EModalWidth.XXL}>
      <ModuleForm
        handleFormSubmit={handleFormSubmit}
        handleClose={handleClose}
        status={!!data}
        projectId={activeProject ?? ""}
        setActiveProject={setActiveProject}
        data={data}
        defaultCycleId={defaultCycleId}
        isMobile={isMobile}
        templatePrefill={template.prefill}
        templateSlot={
          activeProject && (
            <EntityTemplateSelect
              workspaceSlug={workspaceSlug}
              kind="module"
              projectId={activeProject}
              value={template.templateId}
              onChange={(id) => void template.choose(id, activeProject)}
            />
          )
        }
      />
    </ModalCore>
  );
});
