// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { StyleFormatEnum } from "@/@types/app";
import { toOlStyle } from "./olStyle";
import { getParserForExtension, getParserForFormat, mbParser, qgisParser, sldParser } from "./parsers";

import qml from "./__fixtures__/line.qml?raw";
import sld10 from "./__fixtures__/line-1.0.0.sld?raw";
import sld11 from "./__fixtures__/line-1.1.0.sld?raw";
import mapbox from "./__fixtures__/lines.mapbox.json?raw";

describe("analyseurs", () => {
    it("par format et par extension", () => {
        expect(getParserForFormat(StyleFormatEnum.SLD)).toBe(sldParser);
        expect(getParserForFormat(StyleFormatEnum.QML)).toBe(qgisParser);
        expect(getParserForFormat(StyleFormatEnum.Mapbox)).toBe(mbParser);
        expect(getParserForExtension("SLD")).toBe(sldParser);
        expect(getParserForExtension("qml")).toBe(qgisParser);
        expect(getParserForExtension("json")).toBe(mbParser);
    });

    it("lève pour une extension inconnue", () => {
        expect(() => getParserForExtension("txt")).toThrow("No parser available");
        expect(() => getParserForExtension(undefined)).toThrow("No parser available");
    });

    it.each([
        ["1.0.0", sld10],
        ["1.1.0", sld11],
    ])("SLD %s : lu", async (_, text) => {
        const { output, errors } = await sldParser.readStyle(text);

        expect(errors).toBeUndefined();
        expect(output?.name).toBe("couche_a");
        expect(output?.rules).toHaveLength(1);
    });
});

describe("toOlStyle", () => {
    it.each([
        ["SLD 1.0.0", sld10, StyleFormatEnum.SLD],
        ["SLD 1.1.0", sld11, StyleFormatEnum.SLD],
        ["QML", qml, StyleFormatEnum.QML],
        ["Mapbox", mapbox, StyleFormatEnum.Mapbox],
    ])("%s : rend un style OpenLayers", async (_, text, format) => {
        await expect(toOlStyle(text, format)).resolves.toBeTruthy();
    });

    it.each([
        ["SLD", "<StyledLayerDescriptor>", StyleFormatEnum.SLD],
        ["Mapbox", "{", StyleFormatEnum.Mapbox],
    ])("%s illisible : lève", async (_, text, format) => {
        await expect(toOlStyle(text, format)).rejects.toThrow();
    });
});
