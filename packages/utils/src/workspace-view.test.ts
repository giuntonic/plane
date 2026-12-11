/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { describe, expect, it } from "vitest";
import { EIssueLayoutTypes } from "@plane/types";
import { getStateIdForGroup, getWorkspaceViewDisplayFilters } from "./work-item/workspace-view";

describe("getWorkspaceViewDisplayFilters", () => {
  it("abre como planilha o formato que a tela não tem", () => {
    expect(getWorkspaceViewDisplayFilters({ layout: EIssueLayoutTypes.LIST }).layout).toBe("spreadsheet");
    expect(getWorkspaceViewDisplayFilters({}).layout).toBe("spreadsheet");
  });

  it("mantém kanban, calendário e gantt", () => {
    for (const layout of [EIssueLayoutTypes.KANBAN, EIssueLayoutTypes.CALENDAR, EIssueLayoutTypes.GANTT])
      expect(getWorkspaceViewDisplayFilters({ layout }).layout).toBe(layout);
  });

  it("no kanban sem agrupamento, usa os grupos de estado com as colunas vazias à vista", () => {
    const filters = getWorkspaceViewDisplayFilters({ layout: EIssueLayoutTypes.KANBAN, group_by: null });
    expect(filters.group_by).toBe("state_detail.group");
    expect(filters.show_empty_groups).toBe(true);
  });

  it("troca o agrupamento que é de um projeto só", () => {
    const filters = getWorkspaceViewDisplayFilters({
      layout: EIssueLayoutTypes.KANBAN,
      group_by: "state",
      sub_group_by: "cycle",
    });
    expect(filters.group_by).toBe("state_detail.group");
    expect(filters.sub_group_by).toBeNull();
  });

  it("respeita a escolha de agrupar por projeto e de esconder as colunas vazias", () => {
    const filters = getWorkspaceViewDisplayFilters({
      layout: EIssueLayoutTypes.KANBAN,
      group_by: "project",
      show_empty_groups: false,
    });
    expect(filters.group_by).toBe("project");
    expect(filters.show_empty_groups).toBe(false);
  });

  it("não usa a ordem manual, que é de cada projeto", () => {
    expect(getWorkspaceViewDisplayFilters({ order_by: "sort_order" }).order_by).toBe("-created_at");
    expect(getWorkspaceViewDisplayFilters({ order_by: "target_date" }).order_by).toBe("target_date");
  });
});

const states = [
  { id: "revisao", group: "started" as const, default: false, sequence: 30000 },
  { id: "fazendo", group: "started" as const, default: false, sequence: 20000 },
  { id: "ideias", group: "backlog" as const, default: false, sequence: 5000 },
  { id: "entrada", group: "backlog" as const, default: true, sequence: 10000 },
];

describe("getStateIdForGroup", () => {
  it("usa o primeiro estado do grupo na ordem do projeto", () => {
    expect(getStateIdForGroup(states, "started")).toBe("fazendo");
  });

  it("prefere o estado padrão do projeto quando ele é do grupo", () => {
    expect(getStateIdForGroup(states, "backlog")).toBe("entrada");
  });

  it("não inventa estado quando o projeto não tem nenhum no grupo", () => {
    expect(getStateIdForGroup(states, "cancelled")).toBeUndefined();
    expect(getStateIdForGroup(undefined, "started")).toBeUndefined();
  });

  it("não muda a ordem da lista recebida", () => {
    const before = states.map((state) => state.id);
    getStateIdForGroup(states, "started");
    expect(states.map((state) => state.id)).toEqual(before);
  });
});
