// @vitest-environment jsdom
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorTileLayer from "ol/layer/VectorTile";
import { describe, expect, it } from "vitest";

import { StyleFormatEnum, type CartesStyle, type GeostylerStyles } from "@/@types/app";
import { findStyleFor, isCarteStyle } from "./matchStyle";

const cartesStyle: CartesStyle = {
    name: "Style",
    technical_name: "style",
    layers: [
        { name: "ns:a", annexe_id: "annexe-a", url: "https://example.test/a.sld" },
        { name: "ns:b", annexe_id: "annexe-b", url: "https://example.test/b.qml" },
    ],
};
const geostylerStyles: GeostylerStyles = [
    { name: "ns:a", style: "a", format: StyleFormatEnum.SLD },
    { name: "ns:b", style: "b", format: StyleFormatEnum.QML },
];

const wfsLayer = (name: string) => new VectorLayer({ properties: { name } });

describe("findStyleFor", () => {
    it("WFS : l’entrée du même nom que la couche", () => {
        expect(findStyleFor(wfsLayer("ns:b"), cartesStyle)).toBe(cartesStyle.layers[1]);
        expect(findStyleFor(wfsLayer("ns:b"), geostylerStyles)).toBe(geostylerStyles[1]);
    });

    it("WFS : rien sans entrée du même nom", () => {
        expect(findStyleFor(wfsLayer("ns:c"), cartesStyle)).toBeUndefined();
        expect(findStyleFor(wfsLayer("ns:c"), geostylerStyles)).toBeUndefined();
    });

    it("TMS : la première entrée, quel que soit son nom", () => {
        const layer = new VectorTileLayer({ properties: { name: "autre" } });

        expect(findStyleFor(layer, cartesStyle)).toBe(cartesStyle.layers[0]);
        expect(findStyleFor(layer, geostylerStyles)).toBe(geostylerStyles[0]);
        expect(findStyleFor(layer, [])).toBeUndefined();
        expect(findStyleFor(layer, { ...cartesStyle, layers: [] })).toBeUndefined();
    });

    it("rien sans style, ni pour une couche non stylable", () => {
        expect(findStyleFor(wfsLayer("ns:a"), undefined)).toBeUndefined();
        expect(findStyleFor(new TileLayer({ properties: { name: "ns:a" } }), cartesStyle)).toBeUndefined();
    });
});

describe("isCarteStyle", () => {
    it("distingue un style enregistré d’une liste de styles saisis", () => {
        expect(isCarteStyle(cartesStyle)).toBe(true);
        expect(isCarteStyle(geostylerStyles)).toBe(false);
    });
});
