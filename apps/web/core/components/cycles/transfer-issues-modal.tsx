/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "@plane/i18n";
import { Button } from "@plane/propel/button";
import { SearchIcon, CycleIcon, TransferIcon, CloseIcon } from "@plane/propel/icons";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import { EIssuesStoreType } from "@plane/types";
import { EModalPosition, EModalWidth, ModalCore } from "@plane/ui";
import { useCycle } from "@/hooks/store/use-cycle";
import { useModule } from "@/hooks/store/use-module";
import { useIssues } from "@/hooks/store/use-issues";

type TModuleEndAction = "move" | "keep" | "complete";

type Props = {
  isOpen: boolean;
  handleClose: () => void;
  cycleId: string;
};

export const TransferIssuesModal = observer(function TransferIssuesModal(props: Props) {
  const { isOpen, handleClose, cycleId } = props;
  // states
  const [query, setQuery] = useState("");
  // Pespo 1.10: segundo passo, o que fazer com cada módulo aberto do ciclo
  const [targetCycleId, setTargetCycleId] = useState<string | null>(null);
  const [moduleActions, setModuleActions] = useState<Record<string, TModuleEndAction>>({});

  // store hooks
  const { currentProjectIncompleteCycleIds, getCycleById, fetchActiveCycleProgress } = useCycle();
  const {
    issues: { transferIssuesFromCycle },
  } = useIssues(EIssuesStoreType.CYCLE);

  const { workspaceSlug, projectId } = useParams();
  const { t } = useTranslation();
  const { getProjectModuleIds, getModuleById, fetchModules } = useModule();

  useEffect(() => {
    if (isOpen && workspaceSlug && projectId) void fetchModules(workspaceSlug.toString(), projectId.toString());
  }, [isOpen, workspaceSlug, projectId, fetchModules]);

  // módulos ainda abertos deste ciclo (concluídos e cancelados não entram na decisão)
  const openModules = (projectId ? (getProjectModuleIds(projectId.toString()) ?? []) : [])
    .map((id) => getModuleById(id))
    .filter(
      (moduleDetails) =>
        moduleDetails &&
        moduleDetails.cycle_id === cycleId &&
        !moduleDetails.archived_at &&
        moduleDetails.status !== "completed" &&
        moduleDetails.status !== "cancelled"
    );

  const closeAndReset = () => {
    setTargetCycleId(null);
    setModuleActions({});
    setQuery("");
    handleClose();
  };

  const transferIssue = async (payload: {
    new_cycle_id: string;
    modules?: { module_id: string; action: TModuleEndAction }[];
  }) => {
    if (!workspaceSlug || !projectId || !cycleId) return;

    await transferIssuesFromCycle(workspaceSlug.toString(), projectId.toString(), cycleId.toString(), payload)
      // oxlint-disable-next-line promise/always-return
      .then(async () => {
        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: t("toast.success"),
          message: t("ui.transfer_issues_success"),
        });
        await getCycleDetails(payload.new_cycle_id);
      })
      .catch(() => {
        setToast({
          type: TOAST_TYPE.ERROR,
          title: t("toast.error"),
          message: t("ui.transfer_issues_error"),
        });
      });
  };

  /**To update issue counts in target cycle and current cycle */
  const getCycleDetails = async (newCycleId: string) => {
    const cyclesFetch = [
      fetchActiveCycleProgress(workspaceSlug.toString(), projectId.toString(), cycleId),
      fetchActiveCycleProgress(workspaceSlug.toString(), projectId.toString(), newCycleId),
    ];
    await Promise.all(cyclesFetch).catch((error) => {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("toast.error"),
        message: error.error || t("ui.transfer_issues_fetch_error"),
      });
    });
  };

  const filteredOptions = currentProjectIncompleteCycleIds?.filter((optionId) => {
    const cycleDetails = getCycleById(optionId);

    return cycleDetails?.name?.toLowerCase().includes(query?.toLowerCase());
  });

  return (
    <ModalCore isOpen={isOpen} handleClose={closeAndReset} position={EModalPosition.TOP} width={EModalWidth.XXL}>
      {targetCycleId ? (
        <div className="flex flex-col gap-4 py-5">
          <div className="flex items-center justify-between px-5">
            <h4 className="text-18 font-medium text-primary">{t("ui.end_of_cycle_modules_title")}</h4>
            <button type="button" aria-label={t("close")} onClick={closeAndReset}>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <p className="px-5 text-13 text-secondary">
            {t("ui.end_of_cycle_modules_description", { name: getCycleById(targetCycleId)?.name ?? "" })}
          </p>
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto px-5">
            {openModules.map((moduleDetails) => (
              <div
                key={moduleDetails!.id}
                className="flex items-center justify-between gap-3 rounded-md border border-subtle px-3 py-2"
              >
                <span className="truncate text-13 text-primary">{moduleDetails!.name}</span>
                <select
                  aria-label={moduleDetails!.name}
                  className="rounded-md border border-subtle bg-surface-1 px-2 py-1 text-12 text-primary"
                  value={moduleActions[moduleDetails!.id] ?? "move"}
                  onChange={(e) =>
                    setModuleActions((prev) => ({ ...prev, [moduleDetails!.id]: e.target.value as TModuleEndAction }))
                  }
                >
                  <option value="move">{t("ui.end_of_cycle_module_move")}</option>
                  <option value="keep">{t("ui.end_of_cycle_module_keep")}</option>
                  <option value="complete">{t("ui.end_of_cycle_module_complete")}</option>
                </select>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 px-5">
            <Button variant="secondary" size="lg" onClick={() => setTargetCycleId(null)}>
              {t("ui.back")}
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                void transferIssue({
                  new_cycle_id: targetCycleId,
                  modules: openModules.map((m) => ({ module_id: m!.id, action: moduleActions[m!.id] ?? "move" })),
                });
                closeAndReset();
              }}
            >
              {t("ui.transfer_work_items")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 py-5">
          <div className="flex items-center justify-between px-5">
            <div className="flex items-center gap-1">
              <TransferIcon className="w-5 fill-primary" />
              <h4 className="text-18 font-medium text-primary">{t("ui.transfer_work_items")}</h4>
            </div>
            <button type="button" aria-label={t("close")} onClick={closeAndReset}>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 border-b border-subtle px-5 pb-3">
            <SearchIcon className="h-4 w-4 text-secondary" />
            <input
              className="text-13 outline-none"
              placeholder={t("ui.transfer_issues_search_placeholder")}
              onChange={(e) => setQuery(e.target.value)}
              value={query}
            />
          </div>
          <div className="flex w-full flex-col items-start gap-2 px-5">
            {filteredOptions ? (
              filteredOptions.length > 0 ? (
                filteredOptions.map((optionId) => {
                  const cycleDetails = getCycleById(optionId);

                  if (!cycleDetails) return;

                  return (
                    <button
                      key={optionId}
                      className="flex w-full items-center gap-4 rounded-sm px-4 py-3 text-13 text-secondary hover:bg-surface-2"
                      onClick={() => {
                        if (openModules.length > 0) {
                          // padrão: o módulo aberto acompanha os itens para o próximo ciclo
                          setModuleActions(Object.fromEntries(openModules.map((m) => [m!.id, "move" as const])));
                          setTargetCycleId(optionId);
                          return;
                        }
                        void transferIssue({ new_cycle_id: optionId });
                        closeAndReset();
                      }}
                    >
                      <CycleIcon className="h-5 w-5" />
                      <div className="flex w-full justify-between truncate">
                        <span className="truncate">{cycleDetails?.name}</span>
                        {cycleDetails.status && (
                          <span className="flex flex-shrink-0 items-center rounded-full bg-layer-1 px-2 capitalize">
                            {cycleDetails.status.toLocaleLowerCase()}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="flex w-full items-center justify-center gap-4 p-5 text-13">
                  <AlertCircle className="h-3.5 w-3.5 text-secondary" />
                  <span className="text-center text-secondary">{t("ui.transfer_issues_no_current_cycle")}</span>
                </div>
              )
            ) : (
              <p className="text-center text-secondary">{t("common.loading")}...</p>
            )}
          </div>
        </div>
      )}
    </ModalCore>
  );
});
