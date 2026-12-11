// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { StyleFormatEnum, type Service } from "@/@types/app";
import { buildMbStyle, getMbStyleFromSLDQML } from "./tmsStyle";

import qml from "./__fixtures__/line.qml?raw";
import sld from "./__fixtures__/line-1.0.0.sld?raw";
import mapbox from "./__fixtures__/lines.mapbox.json?raw";

const tiles = ["https://example.test/tms/1.0.0/pyramide/{z}/{x}/{y}.pbf"];
const service = {
    _id: "service-id",
    urls: [{ type: "TMS", url: "https://example.test/tms/1.0.0/pyramide" }],
    tms_metadata: { name: "pyramide", minzoom: 5, maxzoom: 14, tiles, vector_layers: [{ id: "table_a" }, { id: "table_b" }] },
} as unknown as Service;
const withoutMetadata = { ...service, tms_metadata: undefined } as unknown as Service;

const source = { type: "vector", tiles, minzoom: 5, maxzoom: 14, url: "https://example.test/tms/1.0.0/pyramide/metadata.json" };
const sourceLayers = (style: { layers: object[] }) =>
    style.layers.map((layer) => [(layer as { source: string }).source, (layer as { "source-layer": string })["source-layer"]]);

describe("buildMbStyle", () => {
    it("remplace les sources par celle du flux et garde le source-layer de chaque couche", () => {
        const style = buildMbStyle(service, mapbox);

        expect(style.name).toBe("pyramide");
        expect(style.sources).toEqual({ pyramide: source });
        expect(sourceLayers(style)).toEqual([
            ["pyramide", "couche_a"],
            ["pyramide", "couche_b"],
        ]);
    });

    it("sans source-layer : la première table du flux", () => {
        const style = buildMbStyle(service, { version: 8, sources: {}, layers: [{ id: "fond", type: "background" }] });

        expect(sourceLayers(style)).toEqual([["pyramide", "table_a"]]);
    });

    it("sans source-layer ni table dans le flux : le nom du flux", () => {
        const withoutTables = { ...service, tms_metadata: { ...service.tms_metadata, vector_layers: [] } } as unknown as Service;
        const style = buildMbStyle(withoutTables, { version: 8, sources: {}, layers: [{ id: "fond", type: "background" }] });

        expect(sourceLayers(style)).toEqual([["pyramide", "pyramide"]]);
    });

    it("lève sans métadonnées TMS", () => {
        expect(() => buildMbStyle(withoutMetadata, mapbox)).toThrow("Métadonnées du service TMS manquantes");
    });
});

describe("getMbStyleFromSLDQML", () => {
    const formats = { table_a: StyleFormatEnum.SLD, table_b: StyleFormatEnum.QML, table_c: StyleFormatEnum.SLD };

    it("un seul style Mapbox : source du flux, source-layer égal au nom de la couche", async () => {
        const style = await getMbStyleFromSLDQML(service, ["table_a", "table_b", "table_c"], { table_a: sld, table_b: qml }, formats);

        expect(style.sources).toEqual({ pyramide: source });
        expect(sourceLayers(style)).toEqual([
            ["pyramide", "table_a"],
            ["pyramide", "table_b"],
        ]);
    });

    it("rejette pour un fichier illisible", async () => {
        await expect(getMbStyleFromSLDQML(service, ["table_a"], { table_a: "<StyledLayerDescriptor>" }, formats)).rejects.toThrow("table_a");
    });

    it("rejette sans métadonnées TMS", async () => {
        await expect(getMbStyleFromSLDQML(withoutMetadata, ["table_a"], { table_a: sld }, formats)).rejects.toThrow("Métadonnées");
    });
});
