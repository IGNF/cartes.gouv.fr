// @vitest-environment jsdom
import MapboxStyleParser from "geostyler-mapbox-parser";
import type { ReadStyleResult } from "geostyler-style";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ValidationError, type TestContext } from "yup";

import { OfferingTypeEnum, StyleFormatEnum, type Service, type StyleFormat } from "@/@types/app";
import { mbParser, qgisParser, sldParser } from "@/modules/Style/parsers";
import { validateMapboxStyle, validateQmlStyle, validateSldStyle, validateStyle } from "./validateStyle";
import { yupStyleTest } from "./yupStyleTest";

import qml from "@/modules/Style/__fixtures__/line.qml?raw";
import sld10 from "@/modules/Style/__fixtures__/line-1.0.0.sld?raw";
import sld11 from "@/modules/Style/__fixtures__/line-1.1.0.sld?raw";
import mapbox from "@/modules/Style/__fixtures__/lines.mapbox.json?raw";

type Parser = { readStyle: (input: never) => Promise<ReadStyleResult> };
// résultats que les jeux d’essai ne provoquent pas : erreur de syntaxe XML, propriétés non prises en charge, avertissements
const stubRead = (parser: object, result: ReadStyleResult) => vi.spyOn(parser as Parser, "readStyle").mockResolvedValue(result);
const unsupported = { Symbolizer: { LineSymbolizer: { perpendicularOffset: { support: "none" as const } } } };

// l’i18n exige un navigateur : la traduction rend l’espace, la clé et les paramètres
vi.mock("@/i18n", () => ({
    getTranslation: (ns: string) => ({ t: (key: string, params?: object) => `${ns}:${key}:${JSON.stringify(params)}` }),
}));

afterEach(() => vi.restoreAllMocks());

describe("validateSldStyle", () => {
    const sld = (key: string, params?: object) => ({ ns: "SldStyleValidationErrors", key, params });
    const withoutRule = sld10.replace(/<Rule>[\s\S]*<\/Rule>/, "");

    it.each([
        ["1.0.0", sld10],
        ["1.1.0", sld11],
    ])("SLD %s valide : rien", async (_, text) => {
        await expect(validateSldStyle(text)).resolves.toBeUndefined();
    });

    it("erreur de syntaxe XML", async () => {
        stubRead(sldParser, { errors: [new TypeError("x"), new Error("y")] });

        await expect(validateSldStyle(sld10)).resolves.toEqual(sld("file_invalid"));
    });

    it("autre erreur de lecture : les messages de l’analyseur", async () => {
        await expect(validateSldStyle(sld10.replace('version="1.0.0"', 'version="2.0"'))).resolves.toEqual(
            sld("geostyler_parse_error", { geostylerError: "SLD version must be 1.0.0,1.1.0" })
        );
    });

    it("propriétés non prises en charge, puis avertissements : texte brut", async () => {
        stubRead(sldParser, { unsupportedProperties: unsupported, warnings: ["attention"] });
        await expect(validateSldStyle(sld10)).resolves.toEqual({ raw: JSON.stringify(unsupported) });

        stubRead(sldParser, { warnings: ["attention"] });
        await expect(validateSldStyle(sld10)).resolves.toEqual({ raw: '["attention"]' });
    });

    it("nom vide", async () => {
        await expect(validateSldStyle(sld10.replace(/<Name>couche_a<\/Name>/g, "<Name></Name>"))).resolves.toEqual(sld("field_name_invalid_or_unspecified"));
    });

    it("aucune règle", async () => {
        await expect(validateSldStyle(withoutRule)).resolves.toEqual(sld("no_style_declared"));
    });

    it("règles sans symboliseur", async () => {
        await expect(validateSldStyle(sld10.replace(/<LineSymbolizer>[\s\S]*<\/LineSymbolizer>/, ""))).resolves.toEqual(
            sld("rules_with_no_symbolizers", { ruleNames: ["Trait"] })
        );
    });

    it("deux défauts : seul le premier de l’ordre des contrôles", async () => {
        await expect(validateSldStyle(withoutRule.replace(/<Name>couche_a<\/Name>/g, "<Name></Name>"))).resolves.toEqual(
            sld("field_name_invalid_or_unspecified")
        );
    });
});

describe("validateQmlStyle", () => {
    it("QML valide : rien", async () => {
        await expect(validateQmlStyle(qml)).resolves.toBeUndefined();
    });

    it("erreur de syntaxe XML : une clé de traduction", async () => {
        stubRead(qgisParser, { errors: [new TypeError("x")] });

        await expect(validateQmlStyle(qml)).resolves.toEqual({ ns: "QmlStyleValidation", key: "xml_invalid" });
    });

    it("autre erreur de lecture : texte brut", async () => {
        await expect(validateQmlStyle(qml.replace("</symbols>", "</symbol>"))).resolves.toEqual({ raw: "[{}]" });
    });

    it("propriétés non prises en charge, puis avertissements : texte brut", async () => {
        stubRead(qgisParser, { unsupportedProperties: unsupported, warnings: ["attention"] });
        await expect(validateQmlStyle(qml)).resolves.toEqual({ raw: JSON.stringify(unsupported) });

        stubRead(qgisParser, { warnings: ["attention"] });
        await expect(validateQmlStyle(qml)).resolves.toEqual({ raw: '["attention"]' });
    });
});

describe("validateMapboxStyle", () => {
    type Style = { sources?: Record<string, unknown>; layers?: Record<string, unknown>[] };
    const layerNames = ["couche_a", "couche_b"];
    const mb = (key: string, params?: object) => ({ ns: "mapboxStyleValidation", key, params });
    const changed = (change: (style: Required<Style>) => void) => {
        const style = JSON.parse(mapbox) as Required<Style>;
        change(style);
        return JSON.stringify(style);
    };

    it("Mapbox valide : rien", async () => {
        await expect(validateMapboxStyle(mapbox, layerNames)).resolves.toBeUndefined();
    });

    it("JSON illisible : le message de l’erreur", async () => {
        await expect(validateMapboxStyle("{", layerNames)).resolves.toEqual({ raw: expect.stringContaining("JSON") as string });
    });

    it.each([
        ["pas de sources", changed((style) => delete (style as Style).sources), mb("no_source")],
        ["deux sources", changed((style) => (style.sources.autre = {})), mb("only_one_source")],
        ["couche sans source", changed((style) => delete style.layers[0].source), mb("source_is_missing")],
        ["couche sans source-layer", changed((style) => delete style.layers[0]["source-layer"]), mb("source_layer_is_missing")],
        ["autre source", changed((style) => (style.layers[1].source = "autre")), mb("incorrect_source", { layer: "couche_b", source: "source_a" })],
        ["deux défauts : le premier", changed((style) => ((style.sources.autre = {}), delete style.layers[0].source)), mb("only_one_source")],
    ])("%s", async (_, text, problem) => {
        await expect(validateMapboxStyle(text, layerNames)).resolves.toEqual(problem);
    });

    it("source-layer absent des couches du flux", async () => {
        await expect(validateMapboxStyle(mapbox, ["couche_a"])).resolves.toEqual(mb("source_layer_not_matching", { layer: "couche_b" }));
    });

    it("erreurs de l’analyseur : texte brut", async () => {
        await expect(
            validateMapboxStyle(
                changed((style) => (style.layers[0].type = "heatmap")),
                layerNames
            )
        ).resolves.toEqual({ raw: "[{}]" });
    });

    it("propriétés non prises en charge, puis avertissements : texte brut", async () => {
        stubRead(MapboxStyleParser.prototype, { unsupportedProperties: unsupported, warnings: ["attention"] });
        await expect(validateMapboxStyle(mapbox, layerNames)).resolves.toEqual({ raw: JSON.stringify(unsupported) });

        stubRead(MapboxStyleParser.prototype, { warnings: ["attention"] });
        await expect(validateMapboxStyle(mapbox, layerNames)).resolves.toEqual({ raw: '["attention"]' });
    });

    it("ne dépend pas d’un style lu avant par l’analyseur partagé", async () => {
        // un style lu pour l’aperçu a laissé son sprite dans l’analyseur partagé
        (mbParser as unknown as { spriteBaseUrl?: string }).spriteBaseUrl = "https://example.test/sprite";
        vi.stubGlobal("fetch", () => Promise.resolve({ json: () => Promise.resolve({ repere: { width: 8, height: 8, x: 0, y: 0, pixelRatio: 1 } }) }));
        const withIcon = changed((style) => Object.assign(style.layers[1], { type: "symbol", paint: {}, layout: { "icon-image": "repere" } }));

        // sans sprite déclaré, l’icône ne se résout pas
        await expect(validateMapboxStyle(withIcon, layerNames)).resolves.toEqual({ raw: "[{}]" });

        (mbParser as unknown as { spriteBaseUrl?: string }).spriteBaseUrl = undefined;
        vi.unstubAllGlobals();
    });

    it("toute autre exception, par exemple sans layers : son message", async () => {
        await expect(
            validateMapboxStyle(
                changed((style) => delete (style as Style).layers),
                layerNames
            )
        ).resolves.toEqual({
            raw: "Cannot read properties of undefined (reading 'length')",
        });
    });
});

describe("validateStyle", () => {
    const wfs = { type: OfferingTypeEnum.WFS, urls: [{ url: "https://example.test/wfs?typeNames=couche_a" }] } as unknown as Service;

    it("choisit le contrôle du format", async () => {
        await expect(validateStyle(sld10, StyleFormatEnum.SLD, wfs)).resolves.toBeUndefined();
        await expect(validateStyle(qml, StyleFormatEnum.QML, wfs)).resolves.toBeUndefined();
        // les couches du flux servent au contrôle Mapbox
        await expect(validateStyle(mapbox, StyleFormatEnum.Mapbox, wfs)).resolves.toEqual({
            ns: "mapboxStyleValidation",
            key: "source_layer_not_matching",
            params: { layer: "couche_b" },
        });
    });

    it("lève pour un format inconnu", () => {
        expect(() => validateStyle(sld10, "kml" as StyleFormat, wfs)).toThrow("Not implemented yet");
    });
});

describe("yupStyleTest", () => {
    const wfs = { type: OfferingTypeEnum.WFS, urls: [] } as unknown as Service;
    const ctx = { createError: ({ message }: { message: string }) => new ValidationError(message) } as unknown as TestContext;
    const messageOf = async (text: string, format: StyleFormat) => ((await yupStyleTest(text, format, wfs, ctx)) as ValidationError).message;

    it("fichier valide : vrai", async () => {
        await expect(yupStyleTest(sld10, StyleFormatEnum.SLD, wfs, ctx)).resolves.toBe(true);
    });

    it("problème à clé : traduit dans son espace, avec ses paramètres", async () => {
        await expect(messageOf(sld10.replace(/<Rule>[\s\S]*<\/Rule>/, ""), StyleFormatEnum.SLD)).resolves.toBe(
            "SldStyleValidationErrors:no_style_declared:undefined"
        );
        await expect(messageOf(mapbox, StyleFormatEnum.Mapbox)).resolves.toBe('mapboxStyleValidation:source_layer_not_matching:{"layer":"couche_a"}');
    });

    it("problème en texte brut : tel quel", async () => {
        await expect(messageOf("{", StyleFormatEnum.Mapbox)).resolves.toContain("JSON");
    });
});
