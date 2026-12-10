/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useTranslation } from "@plane/i18n";
import type { TGanttColorBy } from "./color-by";
import { GANTT_COLOR_BY_OPTIONS, isGanttColorBy } from "./color-by";

type Props = {
  value: TGanttColorBy;
  onChange: (value: TGanttColorBy) => void;
};

export function GanttColorBySelect(props: Props) {
  const { value, onChange } = props;
  const { t } = useTranslation();

  return (
    <label className="flex items-center gap-1.5 text-11 text-tertiary">
      <span>{t("ui.gantt_color_by")}</span>
      <select
        value={value}
        onChange={(e) => {
          if (isGanttColorBy(e.target.value)) onChange(e.target.value);
        }}
        className="rounded-md border border-subtle bg-surface-1 px-1.5 py-1 text-11 text-primary outline-none focus:border-accent-strong"
      >
        {GANTT_COLOR_BY_OPTIONS.map((option) => (
          <option key={option.key} value={option.key}>
            {t(option.i18n)}
          </option>
        ))}
      </select>
    </label>
  );
}
