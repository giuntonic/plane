/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { cn } from "@plane/utils";

// Pespo: campo para digitar a data (dd/mm/aaaa) dentro dos seletores de data.

const pad = (n: number) => String(n).padStart(2, "0");

export const formatDateText = (date: Date | undefined | null): string =>
  date ? `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}` : "";

/** Aceita dd/mm/aaaa, dd-mm-aaaa, dd.mm.aaaa e ddmmaaaa. Devolve null se não for uma data real. */
export const parseDateText = (text: string): Date | null => {
  const clean = text.trim();
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(clean) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(clean);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  // rejeita 31/02 e similares: o Date "rola" para o mês seguinte
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
};

type Props = {
  value: Date | undefined | null;
  onCommit: (date: Date) => void;
  label: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  className?: string;
  /** Mensagem extra de erro vinda do pai (ex.: fim antes do início). */
  externalError?: string;
  /** Valida a data digitada; devolve a mensagem de erro, se houver. */
  validate?: (date: Date) => string | undefined;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function DateTextInput(props: Props) {
  const { value, onCommit, label, minDate, maxDate, disabled, className, externalError, validate } = props;
  const { t } = useTranslation();
  const [text, setText] = useState(() => formatDateText(value));
  const [error, setError] = useState<string | undefined>();

  // acompanha mudanças feitas pelo calendário. Depende do texto formatado, não do objeto Date:
  // o pai cria um Date novo a cada render e isso apagaria o que a pessoa está digitando.
  const currentText = formatDateText(value);
  useEffect(() => {
    setText(currentText);
    setError(undefined);
  }, [currentText]);

  const commit = () => {
    const current = currentText;
    if (text.trim() === "" || text.trim() === current) {
      setText(current);
      setError(undefined);
      return;
    }
    const parsed = parseDateText(text);
    if (!parsed) {
      setError(t("ui.date_text_invalid"));
      return;
    }
    if (
      (minDate && startOfDay(parsed) < startOfDay(minDate)) ||
      (maxDate && startOfDay(parsed) > startOfDay(maxDate))
    ) {
      setError(t("ui.date_text_out_of_range"));
      return;
    }
    const customError = validate?.(parsed);
    if (customError) {
      setError(customError);
      return;
    }
    setError(undefined);
    onCommit(parsed);
  };

  const shownError = error ?? externalError;

  return (
    // O Combobox do Headless UI dá preventDefault no mousedown da lista e o campo nunca recebia foco.
    <label className={cn("flex min-w-0 flex-1 flex-col gap-1", className)} onMouseDown={(e) => e.stopPropagation()}>
      <span className="text-11 text-tertiary">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        disabled={disabled}
        placeholder={t("ui.date_text_placeholder")}
        aria-invalid={!!shownError}
        onChange={(e) => {
          setText(e.target.value);
          setError(undefined);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          // o Combobox do Headless UI trata Enter/setas/espaço e roubaria a digitação
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setText(currentText);
            setError(undefined);
          }
        }}
        className={cn(
          "w-full min-w-0 rounded-md border bg-surface-1 px-2 py-1 text-12 text-primary outline-none placeholder:text-placeholder",
          shownError ? "border-danger-strong" : "border-subtle focus:border-accent-strong"
        )}
      />
      {shownError && (
        <span role="alert" className="text-11 text-danger-primary">
          {shownError}
        </span>
      )}
    </label>
  );
}
