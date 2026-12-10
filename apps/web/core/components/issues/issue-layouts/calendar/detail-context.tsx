/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { createContext, useContext } from "react";
import type { TDatedChecklistItem } from "@plane/types";

// Pespo (1.10): calendar card detail level and the checklist items that have a date, by day.
export type TCalendarDetailContext = {
  detailed: boolean;
  datedItemsByDate: Record<string, TDatedChecklistItem[]>;
};

export const CalendarDetailContext = createContext<TCalendarDetailContext>({
  detailed: false,
  datedItemsByDate: {},
});

export const useCalendarDetail = () => useContext(CalendarDetailContext);
