/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// plane imports
import { ISSUE_DISPLAY_FILTERS_BY_PAGE, WORKSPACE_VIEW_LAYOUTS } from "@plane/constants";
import type { IIssueDisplayFilterOptions, IState } from "@plane/types";
import { EIssueLayoutTypes } from "@plane/types";

/**
 * Pespo: deixa os filtros de exibição possíveis numa visualização do espaço, que junta itens de vários projetos.
 * Formato que a tela não tem abre como planilha; ordem manual é de cada projeto; e o kanban só agrupa pelo que existe
 * em todos os projetos (sem isso, uma visão salva com "agrupar por estado" abriria em branco).
 */
export const getWorkspaceViewDisplayFilters = (
  displayFilters: IIssueDisplayFilterOptions
): IIssueDisplayFilterOptions => {
  const layout =
    displayFilters.layout && WORKSPACE_VIEW_LAYOUTS.includes(displayFilters.layout)
      ? displayFilters.layout
      : EIssueLayoutTypes.SPREADSHEET;
  const filters: IIssueDisplayFilterOptions = {
    ...displayFilters,
    layout,
    order_by: displayFilters.order_by === "sort_order" ? "-created_at" : displayFilters.order_by,
    sub_group_by: null,
  };
  if (layout !== EIssueLayoutTypes.KANBAN) return filters;

  const groupByOptions = ISSUE_DISPLAY_FILTERS_BY_PAGE.my_issues.layoutOptions.kanban.display_filters.group_by ?? [];
  if (filters.group_by && groupByOptions.includes(filters.group_by)) return filters;
  // as colunas vazias ficam à vista para dar onde soltar o card
  return { ...filters, group_by: "state_detail.group", show_empty_groups: true };
};

/**
 * Pespo: estado que um item recebe ao ser solto na coluna de um grupo de estado. Cada projeto tem os seus estados:
 * vale o padrão do projeto, se for do grupo, ou o primeiro do grupo na ordem do projeto.
 * @returns id do estado, ou undefined quando o projeto não tem estado no grupo
 */
export const getStateIdForGroup = (
  projectStates: Pick<IState, "id" | "group" | "default" | "sequence">[] | undefined,
  group: string
): string | undefined => {
  const states = (projectStates ?? []).filter((state) => state.group === group);
  const defaultState = states.find((state) => state.default);
  return (defaultState ?? states.toSorted((a, b) => a.sequence - b.sequence)[0])?.id;
};
