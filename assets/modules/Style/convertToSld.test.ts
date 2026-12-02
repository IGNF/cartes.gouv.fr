// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

import { validateSld } from "@/entrepot/pages/datasheet/ServiceForm/validateSld";
import { convertToSld, type ConversionResult } from "./convertToSld";

import planOpacityQml from "./__fixtures__/plan-opacity.qml?raw";
import lineQml from "./__fixtures__/line.qml?raw";
import line10Sld from "./__fixtures__/line-1.0.0.sld?raw";
import line11Sld from "./__fixtures__/line-1.1.0.sld?raw";
import emptySymbolSld from "./__fixtures__/plu-empty-symbol-1.0.0.sld?raw";
import fontMarkerQml from "./__fixtures__/plu-font-marker.qml?raw";
import nestedRulesQml from "./__fixtures__/plu-nested-rules.qml?raw";
import ruleWithoutSymbolQml from "./__fixtures__/plu-rule-without-symbol.qml?raw";
import externalGraphicSld from "./__fixtures__/plu-external-graphic-1.0.0.sld?raw";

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

    it("retire et compte une règle sans symbole, et passe les attributs en minuscules", async () => {
        const { sld, report } = converted(await convertToSld(ruleWithoutSymbolQml, "qml", "information_lin", "fr"));

        expect(report).toMatchObject({ sourceRules: 2, keptRules: 1 });
        expect(sld).toContain("<ogc:PropertyName>typeinf</ogc:PropertyName>");
        expect(validateSld(sld, "information_lin")).toEqual([]);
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
