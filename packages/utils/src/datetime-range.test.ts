/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { afterEach, describe, expect, it } from "vitest";
import { i18nInstance } from "@plane/i18n";
import { formatDateRange } from "./datetime";

// Pespo: o intervalo de datas segue o idioma da pessoa (nome do mês e ordem dia/mês).
function useLanguage(language: string) {
  i18nInstance.language = language;
  i18nInstance.emit("languageChanged", language);
}

describe("formatDateRange", () => {
  afterEach(() => useLanguage("en"));

  it("keeps the upstream format in English", () => {
    useLanguage("en");
    expect(formatDateRange(new Date(2026, 11, 10), new Date(2026, 11, 16))).toBe("Dec 10 - 16, 2026");
    expect(formatDateRange(new Date(2026, 10, 28), new Date(2026, 11, 5))).toBe("Nov 28 - Dec 05, 2026");
  });

  it("puts the day first with Portuguese month names in pt-BR", () => {
    useLanguage("pt-BR");
    expect(formatDateRange(new Date(2026, 11, 10), new Date(2026, 11, 16))).toBe("10 - 16 dez 2026");
    expect(formatDateRange(new Date(2026, 10, 28), new Date(2026, 11, 5))).toBe("28 nov - 05 dez 2026");
    expect(formatDateRange(new Date(2026, 11, 28), new Date(2027, 0, 5))).toBe("28 dez 2026 - 05 jan 2027");
    expect(formatDateRange(new Date(2026, 11, 10), null)).toBe("10 dez 2026");
  });

  it("returns an empty string without dates", () => {
    expect(formatDateRange(null, undefined)).toBe("");
  });
});
