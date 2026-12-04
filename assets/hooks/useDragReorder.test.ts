import { describe, expect, it } from "vitest";

import { getDragOffset, getDragTarget } from "./useDragReorder";

describe("getDragTarget", () => {
    it("change de rang après la moitié d’une hauteur", () => {
        expect(getDragTarget(1, 49, 100, 4)).toBe(1);
        expect(getDragTarget(1, 51, 100, 4)).toBe(2);
        expect(getDragTarget(1, -51, 100, 4)).toBe(0);
    });

    it("reste dans les bornes de la liste", () => {
        expect(getDragTarget(1, -500, 100, 4)).toBe(0);
        expect(getDragTarget(1, 500, 100, 4)).toBe(3);
    });
});

describe("getDragOffset", () => {
    it("décale les lignes entre l’origine et la cible vers le haut", () => {
        const state = { from: 0, to: 2, dy: 210, height: 100, count: 4 };
        expect([0, 1, 2, 3].map((i) => getDragOffset(i, state))).toEqual([210, -100, -100, 0]);
    });

    it("décale les lignes entre la cible et l’origine vers le bas", () => {
        const state = { from: 3, to: 1, dy: -190, height: 100, count: 4 };
        expect([0, 1, 2, 3].map((i) => getDragOffset(i, state))).toEqual([0, 100, 100, -190]);
    });
});
