// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

import { validateSld } from "@/entrepot/pages/datasheet/ServiceForm/validateSld";
import { convertToSld, type ConversionResult } from "./convertToSld";
import { sldParser } from "./parsers";

import planOpacityQml from "./__fixtures__/plan-opacity.qml?raw";
import lineQml from "./__fixtures__/line.qml?raw";
import line10Sld from "./__fixtures__/line-1.0.0.sld?raw";
import line11Sld from "./__fixtures__/line-1.1.0.sld?raw";
import emptySymbolSld from "./__fixtures__/plu-empty-symbol-1.0.0.sld?raw";
import fontMarkerQml from "./__fixtures__/plu-font-marker.qml?raw";
import labelsQml from "./__fixtures__/labels-rule-renderer.qml?raw";
import elseHiddenQml from "./__fixtures__/else-hidden-rules.qml?raw";
import nestedRulesQml from "./__fixtures__/plu-nested-rules.qml?raw";
import ruleWithoutSymbolQml from "./__fixtures__/plu-rule-without-symbol.qml?raw";
import externalGraphicSld from "./__fixtures__/plu-external-graphic-1.0.0.sld?raw";
import unreadableFilterQml from "./__fixtures__/unreadable-filter.qml?raw";
import otherValuesQml from "./__fixtures__/other-values-category.qml?raw";
import allUncheckedQml from "./__fixtures__/all-unchecked-rules.qml?raw";
import inlineImageSld from "./__fixtures__/inline-image-1.1.0.sld?raw";

const converted = (result: ConversionResult) => {
    if ("refusal" in result) throw new Error(`refused: ${JSON.stringify(result.refusal)}`);
    return result;
};

describe("convertToSld", () => {
    it.each([
        ["SLD 1.1.0", line11Sld, "sld"],
        ["QML", lineQml, "qml"],
    ] as const)("convertit un %s sans perte en un SLD 1.0.0 accepté pour la table", async (_, text, format) => {
        const { sld, report } = converted(await convertToSld(text, format, "troncon", "fr"));

        expect(validateSld(sld, "troncon")).toEqual([]);
        expect(report).toEqual({ sourceRules: 1, keptRules: 1, losses: [] });
    });

    it("garde une icône donnée par un lien sans signaler de perte", async () => {
        const { sld, report } = converted(await convertToSld(externalGraphicSld, "sld", "info_pct", "fr"));

        expect(report.losses).toEqual([]);
        expect(sld).toContain('xlink:href="https://data.geopf.fr/annexes/gpu/geoserver/images/info-70.png"');
    });

    it("signale l’opacité globale d’une surface", async () => {
        const { report } = converted(await convertToSld(planOpacityQml, "qml", "plan_d_eau", "fr"));

        expect(report.losses).toEqual([{ rule: "Single symbol", key: "fill_opacity" }]);
    });

    it("retire un symbole vide et garde les autres symboles de sa règle", async () => {
        const { sld, report } = converted(await convertToSld(emptySymbolSld, "sld", "prescription_surf", "fr"));

        expect(report.losses).toEqual([{ rule: "Éléments de continuité écologique et trame verte et bleue", key: "empty_symbol" }]);
        expect(sld.match(/<PolygonSymbolizer>/g)).toHaveLength(1);
        expect(validateSld(sld, "prescription_surf")).toEqual([]);
    });

    it("ne compte pas une règle ELSE sans symbole, qui ne dessine rien, et passe les attributs en minuscules", async () => {
        const { sld, report } = converted(await convertToSld(ruleWithoutSymbolQml, "qml", "information_lin", "fr"));

        expect(report).toEqual({ sourceRules: 1, keptRules: 1, losses: [] });
        expect(sld).toContain("<ogc:PropertyName>typeinf</ogc:PropertyName>");
        expect(validateSld(sld, "information_lin")).toEqual([]);
    });

    it("écrit une règle ELSE comme la négation de ses sœurs et retire une règle décochée", async () => {
        const { sld, report } = converted(await convertToSld(elseHiddenQml, "qml", "troncon", "fr"));
        const autre = /<Rule>\s*<Name>Autre<\/Name>([\s\S]*?)<\/Rule>/.exec(sld)?.[1] ?? "";

        expect(report).toEqual({ sourceRules: 2, keptRules: 2, losses: [] });
        expect(autre).toMatch(/<ogc:Not>\s*<ogc:PropertyIsEqualTo>\s*<ogc:PropertyName>type<\/ogc:PropertyName>\s*<ogc:Literal>A<\/ogc:Literal>/);
        expect(sld).not.toContain("Masquée");
    });

    it("retire une règle dont geostyler ne lit pas le filtre QGIS", async () => {
        const { sld, report } = converted(await convertToSld(unreadableFilterQml, "qml", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Bois", key: "filter" }] });
        expect(sld).not.toContain("Bois");
        expect(sld).toContain("<ogc:Literal>B</ogc:Literal>");
    });

    it("écrit la catégorie « toutes les autres valeurs » comme la négation des autres catégories", async () => {
        const { sld, report } = converted(await convertToSld(otherValuesQml, "qml", "troncon", "fr"));
        const other = /<Rule>\s*<Name>nature = <\/Name>([\s\S]*?)<\/Rule>/.exec(sld)?.[1] ?? "";

        expect(report).toEqual({ sourceRules: 3, keptRules: 3, losses: [] });
        expect(other).toMatch(/<ogc:Not>\s*<ogc:Or>[\s\S]*<ogc:Literal>foret<\/ogc:Literal>[\s\S]*<ogc:Literal>eau<\/ogc:Literal>/);
        expect(other).not.toContain("<ogc:Literal/>");
    });

    it.each([
        ["toutes les règles sont décochées", allUncheckedQml],
        ["toutes les catégories sont masquées", otherValuesQml.replaceAll('render="true"', 'render="false"')],
    ])("refuse un QML dont %s", async (_, text) => {
        expect(await convertToSld(text, "qml", "troncon", "fr")).toEqual({ refusal: { code: "qml_empty" } });
    });

    it("retire une image intégrée au SLD, que le service ne peut pas afficher", async () => {
        const { sld, report } = converted(await convertToSld(inlineImageSld, "sld", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Icone", key: "inline_image" }] });
        expect(sld).not.toContain("InlineContent");
        expect(validateSld(sld, "troncon")).toEqual([]);
    });

    it("refuse sans le nommer un type de symbole QML inconnu", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const qml = lineQml.replace('<symbol type="line"', '<symbol type="foo"');

        expect(await convertToSld(qml, "qml", "troncon", "fr")).toEqual({ refusal: { code: "failed" } });
    });

    it("signale une propriété que geostyler déclare non prise en charge sans explication", async () => {
        const write = sldParser.writeStyle.bind(sldParser);
        vi.spyOn(sldParser, "writeStyle").mockImplementation(async (style) => ({
            ...(await write(style)),
            unsupportedProperties: { Symbolizer: { LineSymbolizer: { blur: "none" } } },
        }));

        const { report } = converted(await convertToSld(lineQml, "qml", "troncon", "fr"));
        vi.restoreAllMocks();

        expect(report.losses).toEqual([{ rule: "Trait", raw: "LineSymbolizer.blur : none" }]);
    });

    it("signale des étiquettes QGIS perdues par un rendu par règles", async () => {
        const { report } = converted(await convertToSld(labelsQml, "qml", "troncon", "fr"));

        expect(report.losses).toEqual([{ key: "labels" }]);
    });

    it("ne nomme pas une règle sans nom", async () => {
        const sld = emptySymbolSld.replace("<Name>Éléments de continuité écologique et trame verte et bleue</Name>", "");
        const { report } = converted(await convertToSld(sld, "sld", "prescription_surf", "fr"));

        expect(report.losses).toEqual([{ key: "empty_symbol" }]);
    });

    it("refuse un QML à symbole de police en nommant le type", async () => {
        expect(await convertToSld(fontMarkerQml, "qml", "information_pct", "fr")).toEqual({ refusal: { code: "qml_symbol", symbol: "FontMarker" } });
    });

    it("refuse un SLD illisible avec le texte français de l’analyseur", async () => {
        const sld = line10Sld.replace(/<LineSymbolizer>[\s\S]*<\/LineSymbolizer>/, "<FooSymbolizer/>");

        expect(await convertToSld(sld, "sld", "troncon", "fr")).toEqual({
            refusal: { code: "sld_error", message: "Échec de lecture du type de symbole FooSymbolizer à partir de SldRule." },
        });
    });

    it("donne l’erreur de lecture d’un SLD dans la langue demandée", async () => {
        const sld = line10Sld.replace(/<LineSymbolizer>[\s\S]*<\/LineSymbolizer>/, "<FooSymbolizer/>");

        expect(await convertToSld(sld, "sld", "troncon", "en")).toEqual({
            refusal: { code: "sld_error", message: "Failed to parse SymbolizerKind FooSymbolizer from SldRule." },
        });
    });

    it.each([
        ["un fichier sans aucun symbole convertible", nestedRulesQml],
        ["un fichier qui n’est pas du XML", "pas du XML"],
    ])("refuse %s", async (_, text) => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);

        expect(await convertToSld(text, "qml", "zone_urba", "fr")).toEqual({ refusal: { code: "failed" } });
    });
});
