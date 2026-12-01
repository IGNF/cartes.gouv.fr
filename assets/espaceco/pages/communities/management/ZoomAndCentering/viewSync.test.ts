import { fromLonLat, toLonLat } from "ol/proj";
import { describe, expect, it } from "vitest";

import { clampZoom, hasMoved } from "./viewSync";

describe("hasMoved", () => {
    const center = fromLonLat([2.35, 48.85]);

    it("détecte un déplacement sur un seul axe", () => {
        expect(hasMoved(center, [center[0] + 2, center[1]])).toBe(true);
        expect(hasMoved(center, [center[0], center[1] - 2])).toBe(true);
    });

    it("ignore un déplacement d’un mètre ou moins", () => {
        expect(hasMoved(center, [center[0] + 1, center[1] - 1])).toBe(false);
    });

    it("ignore l’écart d’un aller-retour par EPSG:4326", () => {
        expect(hasMoved(center, fromLonLat(toLonLat(center)))).toBe(false);
    });
});

describe("clampZoom", () => {
    it("borne des deux côtés", () => {
        expect(clampZoom(3, 5, 18)).toBe(5);
        expect(clampZoom(20, 5, 18)).toBe(18);
        expect(clampZoom(10, 5, 18)).toBe(10);
    });
});
