// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { dragRowIndex, getDragOffset, getDragTarget } from "./useDragReorder";

const equal = [100, 100, 100, 100];

describe("getDragTarget", () => {
    it("change de rang après la moitié d’une hauteur", () => {
        expect(getDragTarget(1, 49, equal)).toBe(1);
        expect(getDragTarget(1, 51, equal)).toBe(2);
        expect(getDragTarget(1, -51, equal)).toBe(0);
    });

    it("suit la hauteur réelle des voisines", () => {
        // une ligne de 50 au-dessus d’une ligne de 200 : passer le milieu de la grande demande 100 de plus
        const heights = [50, 200, 50];
        expect(getDragTarget(0, 99, heights)).toBe(0);
        expect(getDragTarget(0, 101, heights)).toBe(1);
        // la grande ligne remonte dès que son haut dépasse le milieu de la petite
        expect(getDragTarget(1, -26, heights)).toBe(0);
        expect(getDragTarget(1, -24, heights)).toBe(1);
    });

    it("reste dans les bornes de la liste", () => {
        expect(getDragTarget(1, -500, equal)).toBe(0);
        expect(getDragTarget(1, 500, equal)).toBe(3);
    });
});

describe("getDragOffset", () => {
    it("décale les lignes entre l’origine et la cible vers le haut", () => {
        const state = { from: 0, to: 2, dy: 210, heights: equal };
        expect([0, 1, 2, 3].map((i) => getDragOffset(i, state))).toEqual([210, -100, -100, 0]);
    });

    it("décale les lignes entre la cible et l’origine vers le bas", () => {
        const state = { from: 3, to: 1, dy: -190, heights: equal };
        expect([0, 1, 2, 3].map((i) => getDragOffset(i, state))).toEqual([0, 100, 100, -190]);
    });
});

describe("dragRowIndex", () => {
    const render = (html: string) => {
        document.body.innerHTML = html;
        return (selector: string) => document.querySelector<HTMLElement>(selector)!;
    };

    it("rend le rang de la ligne dont la poignée est saisie, -1 hors poignée", () => {
        const $ = render(
            '<div id="list"><div><button data-drag-handle id="h0"></button></div><div><button data-drag-handle id="h1"></button><input id="field"></div></div>'
        );
        expect(dragRowIndex($("#list"), $("#h1"))).toBe(1);
        expect(dragRowIndex($("#list"), $("#field"))).toBe(-1);
    });

    it("laisse la poignée d’un sous-groupe à sa propre liste", () => {
        const $ = render(
            '<div id="outer" data-drag-list><div id="group"><button data-drag-handle id="group-handle"></button><div id="inner" data-drag-list><div><button data-drag-handle id="child"></button></div></div></div></div>'
        );
        expect(dragRowIndex($("#outer"), $("#child"))).toBe(-1);
        expect(dragRowIndex($("#inner"), $("#child"))).toBe(0);
        expect(dragRowIndex($("#outer"), $("#group-handle"))).toBe(0);
    });

    it("garde le comportement des listes non marquées", () => {
        const $ = render('<div id="list"><div><div><button data-drag-handle id="deep"></button></div></div></div>');
        expect(dragRowIndex($("#list"), $("#deep"))).toBe(0);
    });
});
