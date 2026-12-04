import { type LineSymbolizer, type MarkSymbolizer } from "geostyler-style";
import { describe, expect, it } from "vitest";

import {
    changeKind,
    fromColorValue,
    fromDashPairs,
    getPattern,
    isEditableSymbolizer,
    radiusToSize,
    setPattern,
    setProperty,
    sizeToRadius,
    SYMBOL_KINDS,
    toColorValue,
    toDashPairs,
    toOffset,
} from "./symbols";

describe("types de symbole", () => {
    it("propose point, ligne et surface, sans icône ni texte", () => {
        expect(SYMBOL_KINDS).toEqual(["Mark", "Line", "Fill"]);
        expect(isEditableSymbolizer({ kind: "Text", label: "{{nom}}" })).toBe(false);
        expect(isEditableSymbolizer({ kind: "Icon", image: "https://example.org/a.png" })).toBe(false);
        expect(isEditableSymbolizer({ kind: "Fill" })).toBe(true);
    });

    it("garde la couleur principale et son opacité en changeant de type", () => {
        expect(changeKind({ kind: "Mark", wellKnownName: "star", color: "#e1000f", fillOpacity: 0.5, radius: 9 }, "Line")).toEqual({
            kind: "Line",
            color: "#e1000f",
            opacity: 0.5,
            width: 2,
        });
        expect(changeKind({ kind: "Line", color: "#18753c", width: 4 }, "Fill")).toEqual({ kind: "Fill", color: "#18753c" });
    });
});

describe("conversions des champs", () => {
    it("taille affichée = deux fois le rayon, décimales gardées", () => {
        expect(radiusToSize(5)).toBe(10);
        expect(radiusToSize(0.25)).toBe(0.5);
        expect(sizeToRadius(7)).toBe(3.5);
        expect(sizeToRadius(undefined)).toBeUndefined();
    });

    it("retire une propriété vidée", () => {
        const line: LineSymbolizer = { kind: "Line", width: 2 };
        expect(setProperty(line, "width", undefined)).toEqual({ kind: "Line" });
        expect(setProperty({ kind: "Line" } as LineSymbolizer, "width", 3)).toEqual({ kind: "Line", width: 3 });
    });

    it("retire un décalage nul", () => {
        expect(toOffset(4, undefined)).toEqual([4, 0]);
        expect(toOffset(undefined, 0)).toBeUndefined();
    });

    it("passe d’une couleur et d’une opacité à une valeur avec alpha, et inversement", () => {
        expect(toColorValue("#000091")).toBe("#000091ff");
        expect(toColorValue("#ffffff", 0)).toBe("#ffffff00");
        expect(fromColorValue("#e1000f80")).toEqual({ color: "#e1000f", opacity: 0.5 });
        expect(fromColorValue("#e1000f")).toEqual({ color: "#e1000f", opacity: undefined });
        expect(fromColorValue("#e1000fff")).toEqual({ color: "#e1000f", opacity: undefined });
    });

    it("lit les tirets par paires et complète une liste impaire", () => {
        expect(toDashPairs([6, 3, 1, 3])).toEqual([
            [6, 3],
            [1, 3],
        ]);
        expect(toDashPairs([6, 3, 2])).toEqual([
            [6, 3],
            [2, 2],
        ]);
        expect(toDashPairs(undefined)).toEqual([]);
        expect(fromDashPairs([[6, 3]])).toEqual([6, 3]);
        expect(fromDashPairs([])).toBeUndefined();
    });
});

describe("motifs", () => {
    it("reconnaît un motif de la liste, son absence et un motif importé hors liste", () => {
        expect(getPattern({ kind: "Fill" })).toBe("none");
        expect(getPattern({ kind: "Fill", graphicFill: { kind: "Mark", wellKnownName: "shape://slash" } })).toBe("slash");
        expect(getPattern({ kind: "Fill", graphicFill: { kind: "Mark", wellKnownName: "circle" } })).toBe("custom");
        expect(getPattern({ kind: "Fill", graphicFill: { kind: "Icon", image: "https://example.org/a.png" } })).toBe("custom");
    });

    it("pose un motif en gardant la couleur et la taille du précédent, et le retire", () => {
        const fill = setPattern({ kind: "Fill", color: "#fff" }, "slash");
        expect(fill.graphicFill).toEqual({ kind: "Mark", wellKnownName: "shape://slash", strokeColor: "#000091", radius: 4 });
        const mark = fill.graphicFill as MarkSymbolizer;
        const crossed = setPattern({ ...fill, graphicFill: { ...mark, strokeColor: "#e1000f", radius: 6 } }, "times");
        expect(crossed.graphicFill).toMatchObject({ wellKnownName: "shape://times", strokeColor: "#e1000f", radius: 6 });
        expect(setPattern(crossed, "none")).toEqual({ kind: "Fill", color: "#fff" });
    });
});
