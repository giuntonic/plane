/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { i18nInstance } from "@plane/i18n";

/**
 * Pespo 1.10: o backend recusa algumas edições por causa do ciclo do módulo e explica o motivo num campo
 * (`cycle_id`, `start_date`…), não em `detail`. Sem isto, quem muda status, datas ou responsável direto na lista, no
 * cartão, no painel lateral, no cronograma ou na paleta de comandos só via "Não foi possível atualizar o módulo".
 */
const CYCLE_ERRORS: Record<string, string> = {
  "Choose the cycle this module belongs to": "ui.module_update_needs_cycle",
  "Module dates must be within the cycle dates": "ui.module_update_dates_outside_cycle",
  "A module cannot leave its cycle": "ui.module_update_cannot_leave_cycle",
  "Archived cycles cannot receive modules": "ui.module_update_archived_cycle",
};

const ERROR_FIELDS = ["cycle_id", "start_date", "target_date", "non_field_errors"];

const firstMessage = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return firstMessage(value[0]);
  return undefined;
};

/** Mensagem para o toast de erro ao atualizar um módulo (o erro é o corpo da resposta da API). */
export const getModuleUpdateErrorMessage = (error: unknown): string => {
  const data = error && typeof error === "object" ? (error as Record<string, unknown>) : {};
  for (const field of ERROR_FIELDS) {
    const key = CYCLE_ERRORS[firstMessage(data[field]) ?? ""];
    if (key) return i18nInstance.t(key);
  }
  return firstMessage(data.detail) ?? firstMessage(data.error) ?? i18nInstance.t("ui.module_update_failed");
};
