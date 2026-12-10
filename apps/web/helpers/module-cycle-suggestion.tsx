/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { i18nInstance } from "@plane/i18n";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";

type Params = {
  /** ciclo do módulo escolhido */
  moduleCycleId: string | null | undefined;
  moduleCycleName: string | undefined;
  /** ciclo atual do item */
  issueCycleId: string | null | undefined;
  issueCycleName: string | undefined;
  addIssueToCycle: () => Promise<unknown>;
};

/**
 * Pespo 1.10: o módulo pertence a um ciclo, mas o item pode ficar solto. Em vez de obrigar, sugerimos:
 * - item sem ciclo: "Adicionar também ao ciclo X?" com um botão;
 * - item em outro ciclo: só um aviso, sem ação nem bloqueio.
 */
export const suggestCycleForModule = (params: Params) => {
  const { moduleCycleId, moduleCycleName, issueCycleId, issueCycleName, addIssueToCycle } = params;
  if (!moduleCycleId || !moduleCycleName || issueCycleId === moduleCycleId) return;

  if (issueCycleId) {
    setToast({
      type: TOAST_TYPE.INFO,
      title: i18nInstance.t("ui.module_other_cycle_title"),
      message: i18nInstance.t("ui.module_other_cycle_message", {
        issueCycle: issueCycleName ?? "",
        moduleCycle: moduleCycleName,
      }),
    });
    return;
  }

  setToast({
    type: TOAST_TYPE.INFO,
    title: i18nInstance.t("ui.module_suggest_cycle_title", { name: moduleCycleName }),
    message: i18nInstance.t("ui.module_suggest_cycle_message"),
    actionItems: (
      <button
        type="button"
        className="text-13 font-medium text-accent-primary"
        onClick={() => {
          void addIssueToCycle();
        }}
      >
        {i18nInstance.t("ui.module_suggest_cycle_action")}
      </button>
    ),
  });
};
