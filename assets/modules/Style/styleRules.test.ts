import { describe, expect, it } from "vitest";

import {
    addRule,
    defaultRule,
    defaultSymbolizer,
    symbolKindOf,
    duplicateRule,
    moveItem,
    nextRuleName,
    removeItem,
    scaleErrors,
    toRuleItems,
    zoomLevelOf,
} from "./styleRules";

const names = (items: ReturnType<typeof toRuleItems>) => items.map((item) => item.rule.name);

describe("defaultSymbolizer", () => {
    it.each([
        ["geometry(Point)", "Mark"],
        ["geometry(MultiPoint,2154)", "Mark"],
        ["geometry(LineString)", "Line"],
        ["geometry(MultiCurve)", "Line"],
        ["geometry(MultiPolygon, 4326)", "Fill"],
        ["geometry(CurvePolygon)", "Fill"],
        ["geometry", "Mark"],
        [undefined, "Mark"],
    ])("%s → %s", (geometry, kind) => {
        expect(defaultSymbolizer(geometry)).toMatchObject({ kind, color: "#000091" });
    });

    it("ne donne pas de type pour une géométrie inconnue ou pas encore lue, mais un point par défaut", () => {
        expect(symbolKindOf("geometry(Geometry)")).toBeUndefined();
        expect(symbolKindOf(undefined)).toBeUndefined();
        expect(symbolKindOf("geometry(MultiPoint)")).toBe("Mark");
        expect(defaultSymbolizer("geometry(Geometry)")).toMatchObject({ kind: "Mark" });
    });

    it("nomme la règle", () => {
        expect(defaultRule("Règle 1", "geometry(Polygon)")).toEqual({ name: "Règle 1", symbolizers: [{ kind: "Fill", color: "#000091" }] });
    });
});

describe("opérations sur les règles", () => {
    const items = toRuleItems([defaultRule("A"), defaultRule("B"), defaultRule("C")]);

    it("ajoute à la fin avec un nouvel identifiant", () => {
        const added = addRule(items, defaultRule("D"));
        expect(names(added)).toEqual(["A", "B", "C", "D"]);
        expect(new Set(added.map((item) => item.id)).size).toBe(4);
    });

    it("duplique juste après, sans partager les symboles", () => {
        const duplicated = duplicateRule(items, 0, "A (copie)");
        expect(names(duplicated)).toEqual(["A", "A (copie)", "B", "C"]);
        expect(duplicated[1].id).not.toBe(items[0].id);
        expect(duplicated[1].rule.symbolizers[0]).not.toBe(items[0].rule.symbolizers[0]);
    });

    it("nomme une nouvelle règle sans répéter un nom existant", () => {
        const format = (n: number) => `Règle ${n}`;
        expect(nextRuleName(toRuleItems([defaultRule("Règle 2")]), format)).toBe("Règle 3");
        expect(nextRuleName(toRuleItems([defaultRule("A")]), format)).toBe("Règle 2");
    });

    it("supprime", () => {
        expect(names(removeItem(items, 1))).toEqual(["A", "C"]);
    });

    it("déplace dans les deux sens sans toucher l’original", () => {
        expect(names(moveItem(items, 0, 2))).toEqual(["B", "C", "A"]);
        expect(names(moveItem(items, 2, 0))).toEqual(["C", "A", "B"]);
        expect(names(items)).toEqual(["A", "B", "C"]);
    });
});

describe("zoomLevelOf", () => {
    it.each([
        [25000, 14],
        [17062, 15],
        [1e12, 0],
        [1, 21],
    ])("1:%d → niveau %d", (denominator, level) => {
        expect(zoomLevelOf(denominator)).toBe(level);
    });
});

describe("scaleErrors", () => {
    it.each([
        ["min > max", { min: 50000, max: 25000 }, [{ field: "max", code: "order" }]],
        ["min = max", { min: 25000, max: 25000 }, [{ field: "max", code: "order" }]],
        ["min < max", { min: 25000, max: 50000 }, []],
        ["min seul", { min: 25000 }, []],
        ["max seul", { max: 25000 }, []],
        ["aucune borne", undefined, []],
    ])("%s", (_, scale, errors) => {
        expect(scaleErrors(scale)).toEqual(errors);
    });
});
