# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Pespo: a ata publicada vira uma entrada no documento corrido de atas do projeto (Google Docs).

A entrada entra logo acima da ata mais recente (o primeiro título de nível 2 do documento); publicar de novo troca a
mesma entrada, achada por um intervalo nomeado (``pespo-ata-<gravação>``), sem duplicar. Usa a conta Google da pessoa
que publicou (o escopo ``drive`` já pedido pelo Hub vale para a API do Docs) e só funciona se ela puder editar o
documento."""

# Python imports
import re
from datetime import date

# Third party imports
import requests

DOCS_API_BASE = "https://docs.googleapis.com/v1/documents"
_DOC_URL = re.compile(r"/document/d/([A-Za-z0-9_-]{10,200})")
_MONTHS = (
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
)
SEPARATOR = "_" * 39
SECTIONS = (("pauta", "Pauta"), ("decisoes", "Decisões"))


def doc_id_from(value):
    """O id do documento, a partir do link do Google Docs ou do próprio id; ``""`` se não for nenhum dos dois."""
    value = (value or "").strip()
    match = _DOC_URL.search(value)
    if match:
        return match.group(1)
    return value if re.fullmatch(r"[A-Za-z0-9_-]{10,200}", value) else ""


def doc_url(doc_id):
    return f"https://docs.google.com/document/d/{doc_id}/edit"


def range_name(recording_id):
    return f"pespo-ata-{recording_id}"


def long_date(day):
    return f"{day.day:02d} de {_MONTHS[day.month - 1]} de {day.year}"


def entry_lines(summary, title, day, participants=(), item_url=""):
    """A entrada como linhas ``(texto, estilo)``; estilo é ``h`` (título), ``b`` (negrito) ou ``n`` (normal)."""
    lines = [(f"{long_date(day)} | {title}", "h")]
    if participants:
        lines.append((f"Participantes: {', '.join(participants)}", "n"))
    if item_url:
        lines.append((f"Item no Hub: {item_url}", "n"))
    if summary.get("resumo"):
        lines.append(("Resumo", "b"))
        lines.append((summary["resumo"], "n"))
    for field, label in SECTIONS:
        if summary.get(field):
            lines.append((label, "b"))
            lines += [(f"- {item}", "n") for item in summary[field]]
    if summary.get("proximos_passos"):
        lines.append(("Encaminhamentos", "b"))
        for step in summary["proximos_passos"]:
            extra = [step["responsavel"]] if step.get("responsavel") else []
            if step.get("prazo"):
                extra.append(f"até {date.fromisoformat(step['prazo']).strftime('%d/%m/%Y')}")
            lines.append((f"- {step['tarefa']}" + (f" ({', '.join(extra)})" if extra else ""), "n"))
    if summary.get("pendencias"):
        lines.append(("Pendências", "b"))
        lines += [(f"- {item}", "n") for item in summary["pendencias"]]
    lines.append((SEPARATOR, "n"))
    return lines


def _paragraphs(document):
    return [item for item in (document.get("body", {}).get("content") or []) if "paragraph" in item]


def _named_span(document, name):
    """``(início, fim)`` da entrada já enviada (o intervalo nomeado), ou ``None``."""
    found = (document.get("namedRanges") or {}).get(name)
    spans = [r for named in (found or {}).get("namedRanges", []) for r in named.get("ranges", [])]
    if not spans:
        return None
    return min(r.get("startIndex", 1) for r in spans), max(r["endIndex"] for r in spans)


def _insert_index(document):
    """Acima da ata mais recente (primeiro título de nível 2); sem nenhuma, no fim do documento."""
    for item in _paragraphs(document):
        if item["paragraph"].get("paragraphStyle", {}).get("namedStyleType") == "HEADING_2":
            return item["startIndex"]
    content = document.get("body", {}).get("content") or []
    return max(1, (content[-1]["endIndex"] - 1) if content else 1)


def plan_requests(document, name, lines):
    """O lote de ``documents.batchUpdate`` que põe (ou troca) a entrada."""
    requests_ = []
    span = _named_span(document, name)
    if span:
        index = span[0]
        requests_.append({"deleteNamedRange": {"name": name}})
        requests_.append({"deleteContentRange": {"range": {"startIndex": span[0], "endIndex": span[1]}}})
    else:
        index = _insert_index(document)
    text = "\n".join(line for line, _ in lines) + "\n"
    requests_.append({"insertText": {"location": {"index": index}, "text": text}})
    whole = {"startIndex": index, "endIndex": index + len(text)}
    requests_.append(
        {
            "updateParagraphStyle": {
                "range": whole,
                "paragraphStyle": {"namedStyleType": "NORMAL_TEXT"},
                "fields": "namedStyleType",
            }
        }
    )
    # o texto novo herda o estilo do título que estava ali: zera o negrito e o link antes de marcar os títulos
    requests_.append(
        {
            "updateTextStyle": {
                "range": whole,
                "textStyle": {"bold": False, "italic": False, "underline": False},
                "fields": "bold,italic,underline,link",
            }
        }
    )
    cursor = index
    for line, kind in lines:
        end = cursor + len(line) + 1
        if kind == "h":
            requests_.append(
                {
                    "updateParagraphStyle": {
                        "range": {"startIndex": cursor, "endIndex": end},
                        "paragraphStyle": {"namedStyleType": "HEADING_2"},
                        "fields": "namedStyleType",
                    }
                }
            )
        elif kind == "b":
            requests_.append(
                {
                    "updateTextStyle": {
                        "range": {"startIndex": cursor, "endIndex": end - 1},
                        "textStyle": {"bold": True},
                        "fields": "bold",
                    }
                }
            )
        cursor = end
    requests_.append({"createNamedRange": {"name": name, "range": {"startIndex": index, "endIndex": index + len(text)}}})
    return requests_


def _headers(access_token):
    return {"Authorization": f"Bearer {access_token}"}


def upsert_entry(access_token, doc_id, name, lines):
    """Põe a entrada no documento, ou troca a que já estava. Levanta ``requests.HTTPError`` se o Google recusar."""
    response = requests.get(
        f"{DOCS_API_BASE}/{doc_id}",
        headers=_headers(access_token),
        params={"fields": "body(content(startIndex,endIndex,paragraph(paragraphStyle(namedStyleType)))),namedRanges"},
        timeout=20,
    )
    response.raise_for_status()
    update = requests.post(
        f"{DOCS_API_BASE}/{doc_id}:batchUpdate",
        headers=_headers(access_token),
        json={"requests": plan_requests(response.json(), name, lines)},
        timeout=30,
    )
    update.raise_for_status()
    return doc_url(doc_id)
