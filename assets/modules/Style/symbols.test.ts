import { type LineSymbolizer, type MarkSymbolizer, type Sprite, type TextSymbolizer } from "geostyler-style";
import { describe, expect, it } from "vitest";

import {
    changeKind,
    defaultSymbolizerOfKind,
    fromPercent,
    hasIconFormat,
    isGeopfUrl,
    fromColorValue,
    fromDashPairs,
    getPattern,
    isEditableSymbolizer,
    previewSymbolizers,
    radiusToSize,
    setHaloWidth,
    setPattern,
    setProperty,
    setTextOffset,
    singleLine,
    symbolErrors,
    sizeToRadius,
    SYMBOL_KINDS,
    toColorValue,
    toDashPairs,
    toPercent,
    textOffset,
    textPlacement,
    unknownAttributes,
} from "./symbols";

describe("types de symbole", () => {
    it("propose point, ligne, surface, icône et texte ; une icône sans URL n’est pas modifiable", () => {
        expect(SYMBOL_KINDS).toEqual(["Mark", "Line", "Fill", "Icon", "Text"]);
        expect(isEditableSymbolizer({ kind: "Text", label: "{{nom}}" })).toBe(true);
        expect(isEditableSymbolizer({ kind: "Icon", image: "https://example.org/a.png" })).toBe(true);
        expect(isEditableSymbolizer({ kind: "Icon", image: { source: "https://example.org/sprite.png", position: [0, 0], size: [16, 16] } })).toBe(false);
        expect(isEditableSymbolizer({ kind: "Raster" })).toBe(false);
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

    it("pose un motif sans couleur de fond, en gardant la couleur et la taille du précédent, et le retire", () => {
        const fill = setPattern({ kind: "Fill", color: "#fff", fillOpacity: 0.5 }, "slash");
        expect(fill).not.toHaveProperty("color");
        expect(fill).not.toHaveProperty("fillOpacity");
        expect(fill.graphicFill).toEqual({ kind: "Mark", wellKnownName: "shape://slash", strokeColor: "#000091", radius: 4 });
        const mark = fill.graphicFill as MarkSymbolizer;
        const crossed = setPattern({ ...fill, graphicFill: { ...mark, strokeColor: "#e1000f", radius: 6 } }, "times");
        expect(crossed.graphicFill).toMatchObject({ wellKnownName: "shape://times", strokeColor: "#e1000f", radius: 6 });
        expect(setPattern(crossed, "none")).toEqual({ kind: "Fill" });
    });
});

describe("texte", () => {
    const attributes = { code: "number", nom: "text", population: "number" } as const;

    it("libellé par défaut : premier attribut texte, sinon le premier, sinon vide ; le long de la ligne pour une table de lignes", () => {
        expect(defaultSymbolizerOfKind("Text", { attributes })).toEqual({ kind: "Text", label: "{{nom}}", font: ["Arial"], size: 12, color: "#000091" });
        expect(defaultSymbolizerOfKind("Text", { attributes: { code: "number" } })).toMatchObject({ label: "{{code}}" });
        expect(defaultSymbolizerOfKind("Text", { geometryKind: "Line" })).toMatchObject({ label: "", placement: "line" });
    });

    it("garde la couleur et son opacité en passant au texte", () => {
        expect(changeKind({ kind: "Mark", wellKnownName: "circle", color: "#e1000f", fillOpacity: 0.5 }, "Text", { attributes })).toMatchObject({
            kind: "Text",
            label: "{{nom}}",
            color: "#e1000f",
            opacity: 0.5,
        });
    });

    it("signale les attributs absents de la table, sans tenir compte de la casse", () => {
        expect(unknownAttributes("{{Nom}} ({{popul}}, {{popul}})", attributes)).toEqual(["popul"]);
        expect(unknownAttributes("sans attribut", attributes)).toEqual([]);
    });

    it("garde le libellé sur une ligne", () => {
        expect(singleLine("a\r\nb\nc")).toBe("a b c");
    });

    it("montre le nom de l’attribut dans l’aperçu et laisse un libellé calculé tel quel", () => {
        const label = { name: "strToUpperCase", args: ["a"] } as unknown as string;
        expect(previewSymbolizers([{ kind: "Text", label: "{{nom}} ({{population}} hab.)" }, { kind: "Text", label }, { kind: "Fill" }])).toEqual([
            { kind: "Text", label: "nom (population hab.)" },
            { kind: "Text", label },
            { kind: "Fill" },
        ]);
    });

    it("décalage vertical positif vers le haut, « point » posé seulement sans placement", () => {
        const text: TextSymbolizer = { kind: "Text", label: "a" };
        const moved = setTextOffset(setTextOffset(text, "x", 5), "y", 10);
        expect(moved).toEqual({ kind: "Text", label: "a", offset: [5, -10], placement: "point" });
        expect(textOffset(moved, "y")).toBe(10);
        const zero = setTextOffset(moved, "y", 0);
        expect(Object.is(zero.offset?.[1], 0)).toBe(true);
        expect(Object.is(textOffset(zero, "y"), 0)).toBe(true);
        expect(setTextOffset(setTextOffset(moved, "x", undefined), "y", undefined)).toEqual({ kind: "Text", label: "a", placement: "point" });
        expect(setTextOffset({ ...text, placement: "line" }, "x", 3)).toMatchObject({ placement: "line", offset: [3, 0] });
        expect(textPlacement(text)).toBe("point");
    });

    it("pose une bordure blanche avec une épaisseur sans couleur", () => {
        expect(setHaloWidth({ kind: "Text", label: "a" }, 2)).toEqual({ kind: "Text", label: "a", haloWidth: 2, haloColor: "#ffffff" });
        expect(setHaloWidth({ kind: "Text", label: "a", haloColor: "#e1000f" }, 2)).toMatchObject({ haloColor: "#e1000f" });
        expect(setHaloWidth({ kind: "Text", label: "a", haloWidth: 2, haloColor: "#ffffff" }, undefined)).toEqual({
            kind: "Text",
            label: "a",
            haloColor: "#ffffff",
        });
    });
});

describe("icône", () => {
    it("ne garde pas de couleur vers une icône ni depuis une icône", () => {
        expect(changeKind({ kind: "Mark", wellKnownName: "circle", color: "#e1000f", fillOpacity: 0.5 }, "Icon")).toEqual({
            kind: "Icon",
            image: "",
            size: 24,
        });
        expect(changeKind({ kind: "Icon", image: "https://data.geopf.fr/a.svg", opacity: 0.5 }, "Line")).toEqual({ kind: "Line", color: "#000091", width: 2 });
    });

    it("reconnaît le format comme le parseur : après le dernier point, casse comprise", () => {
        expect(hasIconFormat("https://data.geopf.fr/annexes/a/pin.svg")).toBe(true);
        expect(hasIconFormat("https://data.geopf.fr/a.jpeg")).toBe(true);
        expect(hasIconFormat("https://data.geopf.fr/icon.svg?fill=red")).toBe(false);
        expect(hasIconFormat("https://data.geopf.fr/ICON.PNG")).toBe(false);
        expect(hasIconFormat("https://data.geopf.fr/pin")).toBe(false);
    });

    it("signale une image hors de data.geopf.fr", () => {
        expect(isGeopfUrl("https://data.geopf.fr/annexes/a/pin.svg")).toBe(true);
        expect(isGeopfUrl("https://cdn.jsdelivr.net/a.svg")).toBe(false);
        expect(isGeopfUrl("http://data.geopf.fr/a.svg")).toBe(false);
    });

    it("ne charge pas dans l’aperçu une icône d’URL incomplète", () => {
        expect(
            previewSymbolizers([
                { kind: "Icon", image: "https://data.geopf.fr/pin.s" },
                { kind: "Icon", image: "" },
            ])
        ).toEqual([]);
        expect(previewSymbolizers([{ kind: "Icon", image: "https://data.geopf.fr/pin.svg" }])).toHaveLength(1);
    });

    it("opacité en pourcentage, rien d’écrit à 100 %", () => {
        expect(toPercent(undefined)).toBe(100);
        expect(toPercent(0.456)).toBe(46);
        expect(fromPercent(50)).toBe(0.5);
        expect(fromPercent(100)).toBeUndefined();
        expect(fromPercent(undefined)).toBeUndefined();
    });
});

describe("erreurs bloquantes", () => {
    const attributes = { nom: "text" } as const;

    it("refuse une icône sans source ou de format inconnu, un texte vide et un attribut inconnu", () => {
        expect(
            symbolErrors(
                [
                    { kind: "Icon", image: "" },
                    { kind: "Icon", image: "https://data.geopf.fr/pin" },
                    { kind: "Text", label: " " },
                    { kind: "Text" },
                    { kind: "Text", label: "{{Nom}} {{nmo}}" },
                    { kind: "Icon", image: "https://data.geopf.fr/pin.svg" },
                    { kind: "Fill" },
                ],
                attributes
            )
        ).toEqual([
            { index: 0, field: "image", code: "required" },
            { index: 1, field: "image", code: "format" },
            { index: 2, field: "label", code: "required" },
            { index: 3, field: "label", code: "required" },
            { index: 4, field: "label", code: "unknown_attributes", names: ["nmo"] },
        ]);
    });

    it("laisse passer un libellé calculé, une icône en sprite, et les attributs si la table n’est pas lue", () => {
        const label = { name: "strToUpperCase", args: ["a"] } as unknown as string;
        const sprite: Sprite = { source: "https://example.org/sprite.png", position: [0, 0], size: [16, 16] };
        expect(
            symbolErrors([
                { kind: "Text", label },
                { kind: "Icon", image: sprite },
                { kind: "Text", label: "{{nmo}}" },
            ])
        ).toEqual([]);
        // table lue sans attribut utilisable (géométrie et clé primaire seulement) : tout attribut est refusé
        expect(symbolErrors([{ kind: "Text", label: "{{gid}}" }], {})).toEqual([{ index: 0, field: "label", code: "unknown_attributes", names: ["gid"] }]);
    });
});
