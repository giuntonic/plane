/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { getSchema } from "@tiptap/core";
import type { AnyExtension } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { COLORS_LIST, isValidCssColor } from "@plane/editor";
import { CoreEditorExtensionsWithoutProps } from "@plane/editor/lib";

// Upstream covers this inside packages/editor (WEB-10190) with a DOM library the fork does not install. Here the rule
// is checked on what the editor schema hands the browser (`toDOM`), which needs no DOM.
describe("isValidCssColor", () => {
  it("accepts the values the color pickers write and plain CSS colors", () => {
    const valid = [
      ...COLORS_LIST.flatMap((color) => [color.textColor, color.backgroundColor]),
      "#fff",
      "#FFFA",
      "#D9E4FF",
      "#5c5e6326",
      "rgb(23, 23, 23)",
      "rgba(23, 23, 23, 0.5)",
      "hsl(210, 50%, 40%)",
    ];
    valid.forEach((color) => expect(isValidCssColor(color), color).toBe(true));
  });

  it("rejects anything that is not a single plain color value", () => {
    const invalid = [
      null,
      undefined,
      "",
      "none",
      "#12",
      "#fff; display: none",
      "var(--a); display: none",
      "var(--a, #fff)",
      "url(https://example.com/a.png)",
    ];
    invalid.forEach((color) => expect(isValidCssColor(color), String(color)).toBe(false));
  });
});

// the inline style in a toDOM spec: [tag, attributes, content]
const styleOf = (spec: unknown) => ((spec as [string, { style?: string }])[1].style ?? "").replace(/;$/, "");

describe("color attributes handed to the browser", () => {
  const schema = getSchema(CoreEditorExtensionsWithoutProps as AnyExtension[]);
  const renderedStyles = ({ background, text }: { background: string | null; text: string | null }) => {
    const mark = schema.marks.customColor.create({ color: text, backgroundColor: background });
    const cell = { background, textColor: text };
    return {
      text: styleOf(mark.type.spec.toDOM?.(mark, true)),
      ...Object.fromEntries(
        ["tableRow", "tableHeader", "tableCell"].map((name) => {
          const node = schema.nodes[name].create(cell);
          return [name, styleOf(node.type.spec.toDOM?.(node))];
        })
      ),
    };
  };

  it("keeps valid colors in the inline styles", () => {
    const background = "var(--editor-colors-gray-background)";
    expect(renderedStyles({ background, text: "#171717" })).toEqual({
      text: `color: #171717; background-color: ${background}`,
      tableRow: `background-color: ${background}; color: #171717`,
      tableHeader: `background-color: ${background}`,
      tableCell: `background-color: ${background}; color: #171717`,
    });
  });

  it.each([
    ["more than a color", { background: "#fff; display: none", text: "#000; display: none" }],
    ["the default cell value", { background: "none", text: null }],
  ])("writes no declaration for %s", (_, colors) => {
    expect(renderedStyles(colors)).toEqual({ text: "", tableRow: "", tableHeader: "", tableCell: "" });
  });
});
