/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import type { IWorkItemFilterInstance } from "@plane/shared-state";
import type { TWorkItemFilterExpression, TWorkItemFilterProperty } from "@plane/types";
import { cn, renderFormattedPayloadDate } from "@plane/utils";
// components
import type { TFiltersRowProps } from "@/components/rich-filters/filters-row";
import { FiltersRow } from "@/components/rich-filters/filters-row";
// hooks
import { useUser } from "@/hooks/store/user";

type TWorkItemFiltersRowProps = TFiltersRowProps<TWorkItemFilterProperty, TWorkItemFilterExpression> & {
  filter: IWorkItemFilterInstance;
  /** Pespo (1.10): one-click shortcuts above the filter row. */
  showShortcuts?: boolean;
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

// Pespo (1.10): "Meus itens", "Atrasados" and "Vencem esta semana" add ordinary filter conditions, so they
// show up as removable chips in the filter row and can be saved in a view like any other filter.
const WorkItemFilterShortcuts = observer(function WorkItemFilterShortcuts(props: { filter: IWorkItemFilterInstance }) {
  const { filter } = props;
  const { t } = useTranslation();
  const { data: currentUser } = useUser();

  const hasCondition = (property: TWorkItemFilterProperty) =>
    filter.allConditions.some((condition) => "property" in condition && condition.property === property);
  const disabled = !filter.configManager.areConfigsReady;

  const addMine = () => {
    if (!currentUser?.id) return;
    filter.addCondition("and", { property: "assignee_id", operator: "in", value: [currentUser.id] }, false);
    filter.toggleVisibility(true);
  };
  const addOverdue = () => {
    const yesterday = renderFormattedPayloadDate(addDays(new Date(), -1));
    if (!yesterday) return;
    filter.addCondition("and", { property: "target_date", operator: "range", value: ["2000-01-01", yesterday] }, false);
    filter.addCondition(
      "and",
      { property: "state_group", operator: "in", value: ["backlog", "unstarted", "started"] },
      false
    );
    filter.toggleVisibility(true);
  };
  const addDueThisWeek = () => {
    const today = renderFormattedPayloadDate(new Date());
    const inSevenDays = renderFormattedPayloadDate(addDays(new Date(), 6));
    if (!today || !inSevenDays) return;
    filter.addCondition("and", { property: "target_date", operator: "range", value: [today, inSevenDays] }, false);
    filter.toggleVisibility(true);
  };

  const shortcuts = [
    { key: "mine", label: t("ui.filter_shortcut_mine"), onClick: addMine, active: hasCondition("assignee_id") },
    {
      key: "overdue",
      label: t("ui.filter_shortcut_overdue"),
      onClick: addOverdue,
      active: hasCondition("target_date"),
    },
    {
      key: "week",
      label: t("ui.filter_shortcut_due_this_week"),
      onClick: addDueThisWeek,
      active: hasCondition("target_date"),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 bg-surface-1 px-4 py-1.5">
      {shortcuts.map((shortcut) => (
        <button
          key={shortcut.key}
          type="button"
          disabled={disabled || shortcut.active}
          aria-pressed={shortcut.active}
          onClick={shortcut.onClick}
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-11 transition-colors",
            shortcut.active
              ? "border-accent-subtle-1 bg-accent-subtle text-accent-primary"
              : "border-subtle-1 text-secondary hover:bg-layer-transparent-hover",
            { "cursor-not-allowed opacity-60": disabled }
          )}
        >
          {shortcut.label}
        </button>
      ))}
      {filter.canClearFilters && (
        <button
          type="button"
          onClick={filter.clearFilters}
          className="px-1 text-11 text-tertiary underline-offset-2 hover:text-primary hover:underline"
        >
          {t("common.clear_all")}
        </button>
      )}
    </div>
  );
});

export const WorkItemFiltersRow = observer(function WorkItemFiltersRow(props: TWorkItemFiltersRowProps) {
  const { showShortcuts = false, ...rest } = props;
  return (
    <>
      {showShortcuts && <WorkItemFilterShortcuts filter={rest.filter} />}
      <FiltersRow {...rest} />
    </>
  );
});
