/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { CycleIcon } from "@plane/propel/icons";
import { cn } from "@plane/utils";
// hooks
import { useCycle } from "@/hooks/store/use-cycle";

type Props = {
  cycleId: string | null | undefined;
  className?: string;
};

// Pespo 1.10: mostra a que ciclo o módulo pertence ("Ciclo: Dezembro") ou "Sem ciclo" nos módulos antigos.
export const ModuleCycleBadge = observer(function ModuleCycleBadge(props: Props) {
  const { cycleId, className } = props;
  const { t } = useTranslation();
  const { getCycleNameById } = useCycle();
  const cycleName = cycleId ? getCycleNameById(cycleId) : undefined;

  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-1 text-11",
        cycleName ? "text-tertiary" : "text-warning-primary",
        className
      )}
      title={cycleName ? undefined : t("ui.module_without_cycle_hint")}
    >
      <CycleIcon className="size-3 flex-shrink-0" />
      <span className="truncate">
        {cycleName ? t("ui.module_cycle_prefix", { name: cycleName }) : t("ui.module_without_cycle")}
      </span>
    </span>
  );
});
