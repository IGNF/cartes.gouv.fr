// @vitest-environment jsdom
import { type Filter } from "geostyler-style";
import { afterEach, describe, expect, it, vi } from "vitest";

import { validateSld } from "@/entrepot/pages/datasheet/ServiceForm/validateSld";
import { convertToSld, type ConversionResult, writeTableSld } from "./convertToSld";
import { sldParser } from "./parsers";

import planOpacityQml from "./__fixtures__/plan-opacity.qml?raw";
import lineQml from "./__fixtures__/line.qml?raw";
import line10Sld from "./__fixtures__/line-1.0.0.sld?raw";
import line11Sld from "./__fixtures__/line-1.1.0.sld?raw";
import emptySymbolSld from "./__fixtures__/plu-empty-symbol-1.0.0.sld?raw";
import fontMarkerQml from "./__fixtures__/plu-font-marker.qml?raw";
import elseHiddenQml from "./__fixtures__/else-hidden-rules.qml?raw";
import nestedRulesQml from "./__fixtures__/plu-nested-rules.qml?raw";
import ruleWithoutSymbolQml from "./__fixtures__/plu-rule-without-symbol.qml?raw";
import externalGraphicSld from "./__fixtures__/plu-external-graphic-1.0.0.sld?raw";
import unreadableFilterQml from "./__fixtures__/unreadable-filter.qml?raw";
import otherValuesQml from "./__fixtures__/other-values-category.qml?raw";
import allUncheckedQml from "./__fixtures__/all-unchecked-rules.qml?raw";
import inlineImageSld from "./__fixtures__/inline-image-1.1.0.sld?raw";
import symbolsSld from "./__fixtures__/symbols-1.0.0.sld?raw";
import textIconSld from "./__fixtures__/text-icon-1.0.0.sld?raw";
import scalesSld from "./__fixtures__/scales-1.0.0.sld?raw";
import likeWildcardsSld from "./__fixtures__/like-wildcards-1.1.0.sld?raw";
import pluInFiltersQml from "./__fixtures__/plu-in-filters.qml?raw";

const converted = (result: ConversionResult) => {
    if ("refusal" in result) throw new Error(`refused: ${JSON.stringify(result.refusal)}`);
    return result;
};

describe("convertToSld", () => {
    afterEach(() => vi.restoreAllMocks());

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

    it("ne signale pas l’opacité globale que le lecteur QGIS donne à toute surface opaque", async () => {
        const { report } = converted(await convertToSld(planOpacityQml, "qml", "plan_d_eau", "fr"));

        expect(report.losses).toEqual([]);
    });

    it("signale la transparence d’une surface, que l’écriture SLD 1.0.0 perd", async () => {
        const qml = planOpacityQml.replace('name="color" value="53,211,211,255"', 'name="color" value="53,211,211,128"');
        const { report } = converted(await convertToSld(qml, "qml", "plan_d_eau", "fr"));

        expect(report.losses).toEqual([{ rule: "Single symbol", key: "opacity" }]);
    });

    it.each([
        ["un QML en millimètres", lineQml.replace('name="line_width_unit" value="Pixel"', 'name="line_width_unit" value="MM"'), "qml"],
        ["un SLD 1.1.0 en mètres", line11Sld.replace("<se:LineSymbolizer>", '<se:LineSymbolizer uom="http://www.opengeospatial.org/se/units/metre">'), "sld"],
    ] as const)("signale les tailles d’%s, écrites en pixels", async (_, text, format) => {
        expect(converted(await convertToSld(text, format, "troncon", "fr")).report.losses).toEqual([{ key: "unit" }]);
    });

    it.each([
        ["un QML", lineQml, "qml"],
        ["un SLD 1.1.0", line11Sld.replace("<se:LineSymbolizer>", '<se:LineSymbolizer uom="http://www.opengeospatial.org/se/units/pixel">'), "sld"],
    ] as const)("ne signale rien pour %s en pixels", async (_, text, format) => {
        expect(converted(await convertToSld(text, format, "troncon", "fr")).report.losses).toEqual([]);
    });

    it("retire un symbole vide et garde les autres symboles de sa règle", async () => {
        const { sld, report } = converted(await convertToSld(emptySymbolSld, "sld", "prescription_surf", "fr"));

        expect(report.losses).toEqual([{ rule: "Éléments de continuité écologique et trame verte et bleue", key: "empty_symbol" }]);
        expect(sld.match(/<PolygonSymbolizer>/g)).toHaveLength(1);
        expect(validateSld(sld, "prescription_surf")).toEqual([]);
    });

    it("ne compte pas une règle ELSE sans symbole, qui ne dessine rien, et passe les attributs en minuscules", async () => {
        const { sld, report } = converted(await convertToSld(ruleWithoutSymbolQml, "qml", "information_lin", "fr"));

        // largeurs en points dans ce QML PLU
        expect(report).toEqual({ sourceRules: 1, keptRules: 1, losses: [{ key: "unit" }] });
        expect(sld).toContain("<ogc:PropertyName>typeinf</ogc:PropertyName>");
        expect(validateSld(sld, "information_lin")).toEqual([]);
    });

    it.each(["ELSE", " else "])("retire et signale une règle %s et une règle décochée, que la conversion rendrait mal", async (filter) => {
        const { sld, report } = converted(await convertToSld(elseHiddenQml.replace('filter="ELSE"', `filter="${filter}"`), "qml", "troncon", "fr"));

        expect(report).toEqual({
            sourceRules: 2,
            keptRules: 1,
            losses: [
                { rule: "Autre", key: "else_rule" },
                { rule: "Masquée", key: "hidden" },
            ],
        });
        expect(sld).not.toContain("Autre");
        expect(sld).not.toContain("Masquée");
    });

    it("retire une règle dont geostyler ne lit pas le filtre QGIS", async () => {
        const { sld, report } = converted(await convertToSld(unreadableFilterQml, "qml", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Bois", key: "filter" }] });
        expect(sld).not.toContain("Bois");
        expect(sld).toContain("<ogc:Literal>B</ogc:Literal>");
    });

    it("retire et signale un filtre à fonction inconnue que geostyler lit sans pouvoir l’écrire", async () => {
        const qml = unreadableFilterQml.replace(`filter="&quot;surface&quot; ILIKE '%bois%'"`, `filter="regexp_match(&quot;type&quot;, 'A')"`);
        const { sld, report } = converted(await convertToSld(qml, "qml", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Bois", key: "filter" }] });
        expect(sld).not.toMatch(/<Filter[^>]*\/>/);
    });

    describe("filtres QGIS traduits", () => {
        const withFilter = (filter: string) => unreadableFilterQml.replace(`filter="&quot;surface&quot; ILIKE '%bois%'"`, `filter="${filter}"`);

        it.each([
            ["LIKE", "&quot;type&quot; LIKE '%S.A_'", ["*=", "type", "*S!.A."]],
            ["NOT LIKE", "&quot;type&quot; NOT LIKE 'A%'", ["!", ["*=", "type", "A*"]]],
            ["LIKE … ESCAPE", "&quot;type&quot; LIKE 'A#%%' ESCAPE '#'", ["*=", "type", "A%*"]],
            ["LIKE échappé par \\", "&quot;type&quot; LIKE 'A\\_%'", ["*=", "type", "A_*"]],
            ["IN", "&quot;type&quot; IN ('A','C')", ["||", ["==", "type", "A"], ["==", "type", "C"]]],
            ["IN à une valeur", "&quot;type&quot; IN ('A')", ["==", "type", "A"]],
            ["NOT IN", "&quot;type&quot; NOT IN ('A','C')", ["!", ["||", ["==", "type", "A"], ["==", "type", "C"]]]],
            ["<>", "&quot;type&quot; &lt;&gt; 'X'", ["!=", "type", "X"]],
            ["AND en chaîne", "a = 1 AND b = 2 AND c IN (3, 4)", ["&&", ["==", "a", 1], ["==", "b", 2], ["||", ["==", "c", 3], ["==", "c", 4]]]],
            ["IS NOT NULL", "&quot;type&quot; IS NOT NULL", ["!", ["==", "type", null]]],
            [
                "IS NOT NULL avec une apostrophe dans un nom",
                "&quot;l'eau&quot; IS NOT NULL AND &quot;x&quot; = 'y'",
                ["&&", ["!", ["==", "l'eau", null]], ["==", "x", "y"]],
            ],
            ["IS NOT NULL dans un nom", "&quot;a IS NOT NULL&quot; = 'b'", ["==", "a IS NOT NULL", "b"]],
            ["is not null sans guillemets", "type is not null AND b = 'IS NOT NULL'", ["&&", ["!", ["==", "type", null]], ["==", "b", "IS NOT NULL"]]],
            ["NOT BETWEEN", "&quot;type&quot; NOT BETWEEN 1 AND 3", ["!", ["<=x<=", "type", 1, 3]]],
            [
                "not between sans guillemets, borne décimale",
                "type not between 1.5 AND 3 AND b = 'x NOT BETWEEN 1 AND 2'",
                ["&&", ["!", ["<=x<=", "type", 1.5, 3]], ["==", "b", "x NOT BETWEEN 1 AND 2"]],
            ],
            ["NOT BETWEEN avec une apostrophe dans un nom", "&quot;l'eau&quot; NOT BETWEEN 1 AND 3", ["!", ["<=x<=", "l'eau", 1, 3]]],
        ])("traduit et garde un filtre %s", async (_, filter, expected) => {
            const { sld, style, report } = converted(await convertToSld(withFilter(filter), "qml", "troncon", "fr"));

            expect(report.losses).toEqual([]);
            expect(style.rules[0]).toMatchObject({ name: "Bois", filter: expected });
            expect(validateSld(sld, "troncon")).toEqual([]);
            expect(sld).not.toMatch(/<Filter[^>]*\/>/);
        });

        it("garde le filtre d’origine comme nom d’une règle sans libellé", async () => {
            const qml = withFilter("&quot;type&quot; IS NOT NULL").replace(' label="Bois"', "");
            const { style } = converted(await convertToSld(qml, "qml", "troncon", "fr"));

            expect(style.rules[0].name).toBe('"type" IS NOT NULL');
        });

        it.each([
            ["NOT BETWEEN non réécrit", "&quot;type&quot; NOT BETWEEN 1 + 1 AND 3"],
            ["NOT BETWEEN à borne haute calculée", "&quot;type&quot; NOT BETWEEN 1 AND 3 + 1"],
            ["IS NOT NULL non réécrit", "&quot;a&quot; + 1 IS NOT NULL"],
        ])("retire et signale une règle %s, que le lecteur garderait avec le sens inverse", async (_, filter) => {
            const { report } = converted(await convertToSld(withFilter(filter), "qml", "troncon", "fr"));

            expect(report.losses).toEqual([{ rule: "Bois", key: "filter" }]);
        });

        it.each([
            ["égale à un texte vide", "&quot;type&quot; = ''"],
            ["différente d’un texte vide", "&quot;type&quot; &lt;&gt; ''"],
            ["IN à valeur vide", "&quot;type&quot; IN ('A', '')"],
            ["égale à un texte fait d’espaces", "&quot;type&quot; = '  '"],
        ])("retire et signale une règle %s, que la relecture du SLD perdrait", async (_, filter) => {
            const { sld, report } = converted(await convertToSld(withFilter(filter), "qml", "troncon", "fr"));

            expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Bois", key: "filter" }] });
            expect(sld).not.toContain("<ogc:Literal/>");
        });

        it("garde les règles IN d’un QML PLU", async () => {
            const { sld, style, report } = converted(await convertToSld(pluInFiltersQml, "qml", "prescription_lin", "fr"));

            expect(report).toEqual({ sourceRules: 3, keptRules: 3, losses: [] });
            expect(style.rules.map((rule) => rule.filter)).toEqual([
                ["&&", ["==", "TYPEPSC", "07"], ["||", ...["00", "01", "02", "03"].map((value) => ["==", "STYPEPSC", value])]],
                ["&&", ["==", "TYPEPSC", "07"], ["||", ["==", "STYPEPSC", "04"], ["==", "STYPEPSC", "05"]]],
                ["&&", ["==", "TYPEPSC", "15"], ["==", "STYPEPSC", "00"]],
            ]);
            expect(validateSld(sld, "prescription_lin")).toEqual([]);
            expect(sld).toContain("<ogc:Literal>00</ogc:Literal>");
        });
    });

    describe("règles QGIS imbriquées", () => {
        // règle « Bois » placée sous une règle parente sans symbole
        const nested = (parent: string) =>
            unreadableFilterQml.replace(
                `<rule key="a" filter="&quot;surface&quot; ILIKE '%bois%'" label="Bois" symbol="0"/>`,
                `<rule key="p" label="Parent"${parent}><rule key="a" filter="&quot;type&quot; = 'A'" label="Bois" symbol="0"/><rule key="c" filter="&quot;type&quot; = 'C'" symbol="0"/></rule>`
            );

        it("signale chaque règle imbriquée, que le lecteur ignore, sous son libellé ou son filtre", async () => {
            const { style, report } = converted(await convertToSld(nested(""), "qml", "troncon", "fr"));

            expect(style.rules.map((rule) => rule.name)).toEqual(["Type B"]);
            expect(report).toEqual({
                sourceRules: 3,
                keptRules: 1,
                losses: [
                    { rule: "Bois", key: "nested_rule" },
                    { rule: "\"type\" = 'C'", key: "nested_rule" },
                ],
            });
        });

        it("ne signale pas une règle imbriquée masquée dans QGIS", async () => {
            const { report } = converted(await convertToSld(nested(' checkstate="0"'), "qml", "troncon", "fr"));

            expect(report.losses).toEqual([]);
        });
    });

    describe("jokers LIKE d’un SLD", () => {
        it("réécrit les jokers du fichier dans la syntaxe de geostyler et garde la syntaxe déjà écrite", async () => {
            const { sld, style, report } = converted(await convertToSld(likeWildcardsSld, "sld", "troncon", "fr"));

            expect(report.losses).toEqual([]);
            expect(style.rules.map((rule) => rule.filter)).toEqual([
                ["*=", "nom", "*S!.A%.!*"],
                ["*=", "nom", "*a!.b!*."],
            ]);
            expect(sld).toContain('wildCard="*" singleChar="." escape="!"');
        });

        it("garde un PropertyIsBetween à bornes numériques", async () => {
            const between =
                "<ogc:Filter><ogc:PropertyIsBetween><ogc:PropertyName>largeur</ogc:PropertyName><ogc:LowerBoundary><ogc:Literal>1</ogc:Literal></ogc:LowerBoundary><ogc:UpperBoundary><ogc:Literal>10.5</ogc:Literal></ogc:UpperBoundary></ogc:PropertyIsBetween></ogc:Filter>";
            const text = likeWildcardsSld.replace(/<ogc:Filter>[\s\S]*?<\/ogc:Filter>/, between);
            const { style, report } = converted(await convertToSld(text, "sld", "troncon", "fr"));

            expect(report.losses).toEqual([]);
            expect(style.rules.map((rule) => rule.filter)).toContainEqual(["<=x<=", "largeur", 1, 10.5]);
        });

        it("retire et signale un PropertyIsBetween à bornes non numériques", async () => {
            const between =
                "<ogc:Filter><ogc:PropertyIsBetween><ogc:PropertyName>date</ogc:PropertyName><ogc:LowerBoundary><ogc:Literal>2024-01-01</ogc:Literal></ogc:LowerBoundary><ogc:UpperBoundary><ogc:Literal>2024-12-31</ogc:Literal></ogc:UpperBoundary></ogc:PropertyIsBetween></ogc:Filter>";
            const text = likeWildcardsSld.replace(/<ogc:Filter>[\s\S]*?<\/ogc:Filter>/, between);
            const { report } = converted(await convertToSld(text, "sld", "troncon", "fr"));

            expect(report).toMatchObject({ keptRules: 1, losses: [{ rule: "Export QGIS", key: "filter" }] });
        });

        it("retire et signale une comparaison à un Literal vide", async () => {
            const empty = "<ogc:Filter><ogc:PropertyIsEqualTo><ogc:PropertyName>nom</ogc:PropertyName><ogc:Literal/></ogc:PropertyIsEqualTo></ogc:Filter>";
            const text = likeWildcardsSld.replace(/<ogc:Filter>[\s\S]*?<\/ogc:Filter>/, empty);
            const { report } = converted(await convertToSld(text, "sld", "troncon", "fr"));

            expect(report).toMatchObject({ keptRules: 1, losses: [{ rule: "Export QGIS", key: "filter" }] });
        });
    });

    it("retire et signale la catégorie « toutes les autres valeurs » et une catégorie masquée", async () => {
        const qml = otherValuesQml.replace('render="true" value="eau"', 'render="false" value="eau"');
        const { sld, report } = converted(await convertToSld(qml, "qml", "troncon", "fr"));

        expect(report).toEqual({
            sourceRules: 2,
            keptRules: 1,
            losses: [
                { rule: "nature = eau", key: "hidden" },
                { rule: "nature = ", key: "other_values" },
            ],
        });
        expect(sld).toContain("<ogc:Literal>foret</ogc:Literal>");
        expect(sld).not.toContain("<Name>nature = eau</Name>");
        expect(sld).not.toContain("<ogc:Literal/>");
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

    it.each([
        ["deux couches", (sld: string) => sld.replace("</NamedLayer>", "</NamedLayer>" + (/<NamedLayer>[\s\S]*<\/NamedLayer>/.exec(sld)?.[0] ?? ""))],
        ["deux styles", (sld: string) => sld.replace("</UserStyle>", "</UserStyle>" + (/<UserStyle>[\s\S]*<\/UserStyle>/.exec(sld)?.[0] ?? ""))],
        ["une UserLayer au lieu d’une NamedLayer", (sld: string) => sld.replaceAll("NamedLayer>", "UserLayer>")],
    ])("refuse un SLD 1.1.0 à %s", async (_, change) => {
        expect(await convertToSld(change(line11Sld), "sld", "troncon", "fr")).toEqual({ refusal: { code: "sld_layers" } });
    });

    it("compte le symbole d’une règle parente, que QGIS dessine aussi", async () => {
        const parent = lineQml.replace(
            /<rules key="([^"]*)">[\s\S]*?<\/rules>/,
            '<rules key="r"><rule key="p" label="Parent" symbol="0"><rule key="c" filter="&quot;type&quot; = \'A\'" label="Enfant"/></rule></rules>'
        );
        const { report } = converted(await convertToSld(parent, "qml", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 1, keptRules: 1, losses: [] });
        const withChildSymbol = parent.replace('label="Enfant"', 'label="Enfant" symbol="0"');
        expect(converted(await convertToSld(withChildSymbol, "qml", "troncon", "fr")).report).toEqual({
            sourceRules: 2,
            keptRules: 1,
            losses: [{ rule: "Enfant", key: "nested_rule" }],
        });
    });

    it("donne les pertes connues quand aucun symbole ne reste", async () => {
        const sld = inlineImageSld.replace(/<se:Rule>\s*<se:Name>Point[\s\S]*?<\/se:Rule>/, "");

        expect(await convertToSld(sld, "sld", "troncon", "fr")).toEqual({
            refusal: { code: "nothing_left", losses: [{ rule: "Icone", key: "inline_image" }] },
        });
    });

    it.each([
        ["un QML tronqué", otherValuesQml.slice(0, otherValuesQml.indexOf('value="eau"')), "qml"],
        ["un SLD tronqué", line11Sld.slice(0, line11Sld.indexOf("<se:Rule>")), "sld"],
    ] as const)("refuse %s plutôt que d’en convertir une partie", async (_, text, format) => {
        expect(await convertToSld(text, format, "troncon", "fr")).toEqual({ refusal: { code: "malformed" } });
    });

    it.each([
        ["un fond", "<se:PolygonSymbolizer><se:Fill><se:GraphicFill>{graphic}</se:GraphicFill></se:Fill></se:PolygonSymbolizer>"],
        ["un trait", "<se:LineSymbolizer><se:Stroke><se:GraphicStroke>{graphic}</se:GraphicStroke></se:Stroke></se:LineSymbolizer>"],
    ])("retire une image intégrée dans le motif d’%s", async (_, symbolizer) => {
        const graphic =
            '<se:Graphic><se:ExternalGraphic><se:InlineContent encoding="base64">PHN2Zy8+</se:InlineContent><se:Format>image/svg+xml</se:Format></se:ExternalGraphic><se:Size>8</se:Size></se:Graphic>';
        const sld = line11Sld.replace(
            /<se:LineSymbolizer>[\s\S]*<\/se:LineSymbolizer>/,
            symbolizer.replace("{graphic}", graphic) + "<se:LineSymbolizer><se:Stroke/></se:LineSymbolizer>"
        );
        const { sld: written, report } = converted(await convertToSld(sld, "sld", "troncon", "fr"));

        expect(report.losses).toEqual([{ rule: "Trait", key: "inline_image" }]);
        expect(written).not.toContain("InlineContent");
    });

    it.each([
        [
            "le fond et le contour",
            '<se:PolygonSymbolizer><se:Fill><se:GraphicFill>{graphic}</se:GraphicFill><se:SvgParameter name="fill">#ff0000</se:SvgParameter></se:Fill><se:Stroke><se:SvgParameter name="stroke">#000000</se:SvgParameter></se:Stroke></se:PolygonSymbolizer>',
            ["#ff0000", "#000000"],
        ],
        [
            "la couleur du trait",
            '<se:LineSymbolizer><se:Stroke><se:GraphicStroke>{graphic}</se:GraphicStroke><se:SvgParameter name="stroke">#00ff00</se:SvgParameter></se:Stroke></se:LineSymbolizer>',
            ["#00ff00"],
        ],
    ])("garde %s quand seul le motif contient une image intégrée", async (_, symbolizer, colors) => {
        const graphic =
            '<se:Graphic><se:ExternalGraphic><se:InlineContent encoding="base64">PHN2Zy8+</se:InlineContent><se:Format>image/svg+xml</se:Format></se:ExternalGraphic><se:Size>8</se:Size></se:Graphic>';
        const sld = line11Sld.replace(/<se:LineSymbolizer>[\s\S]*<\/se:LineSymbolizer>/, symbolizer.replace("{graphic}", graphic));
        const { sld: written, report } = converted(await convertToSld(sld, "sld", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 1, keptRules: 1, losses: [{ rule: "Trait", key: "inline_image" }] });
        expect(written).not.toContain("InlineContent");
        for (const color of colors) expect(written).toContain(color);
    });

    it("retire et signale une règle ElseFilter d’un SLD 1.1.0, que geostyler lirait sans filtre", async () => {
        const rule = /<se:Rule>[\s\S]*<\/se:Rule>/.exec(line11Sld)?.[0] ?? "";
        const sld = line11Sld.replace(rule, rule + rule.replace("<se:Name>Trait</se:Name>", "<se:Name>Autre</se:Name><se:ElseFilter/>"));
        const { sld: written, report } = converted(await convertToSld(sld, "sld", "troncon", "fr"));

        expect(report).toEqual({ sourceRules: 2, keptRules: 1, losses: [{ rule: "Autre", key: "else_rule" }] });
        expect(written).not.toContain("Autre");
    });

    it("retire et signale une catégorie QGIS à plusieurs valeurs", async () => {
        const qml = otherValuesQml.replace(
            '<category render="true" value="eau" label="Eau" type="string" symbol="1"/>',
            '<category render="true" label="Eau" type="list" symbol="1"><val value="eau" type="QString"/><val value="mare" type="QString"/></category>'
        );
        const { report } = converted(await convertToSld(qml, "qml", "troncon", "fr"));

        expect(report.losses).toEqual([
            { rule: "Eau", key: "merged_category" },
            { rule: "nature = ", key: "other_values" },
        ]);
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

        expect(report.losses).toEqual([{ rule: "Trait", raw: "LineSymbolizer.blur : none" }]);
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

    it("refuse un fichier dont toutes les règles sont imbriquées en les nommant", async () => {
        expect(await convertToSld(nestedRulesQml, "qml", "zone_urba", "fr")).toEqual({
            refusal: {
                code: "nothing_left",
                losses: [
                    { rule: "U - zone urbaine", key: "nested_rule" },
                    { rule: "U - zone urbaine", key: "nested_rule" },
                ],
            },
        });
    });

    it("refuse un fichier qui n’est pas du XML", async () => {
        expect(await convertToSld("pas du XML", "qml", "zone_urba", "fr")).toEqual({ refusal: { code: "malformed" } });
    });
    it("retire et signale une échelle illisible, garde les autres bornes, décimales comprises", async () => {
        const { style, report } = converted(await convertToSld(scalesSld, "sld", "echelles", "fr"));

        expect(style.rules.map((rule) => rule.scaleDenominator)).toEqual([
            { max: 25000 },
            { min: 25000, max: 100000 },
            { min: 100000.5 },
            { max: 50000 },
            undefined,
            undefined,
        ]);
        // une borne illisible seule est perdue par le lecteur, une borne mêlée à une borne lisible par la conversion
        expect(report.losses).toEqual([
            { rule: "Min illisible seul", key: "scale" },
            { rule: "Min illisible", key: "scale" },
        ]);
        const reread = await sldParser.readStyle(await writeTableSld(style, "echelles"));
        expect(reread.output?.rules.map((rule) => rule.scaleDenominator)).toEqual(style.rules.map((rule) => rule.scaleDenominator));
    });
});

describe("littéraux des filtres", () => {
    const filter = `<ogc:Filter><ogc:Or>${["01001", "1.0", "10.50"]
        .map((value) => `<ogc:PropertyIsEqualTo><ogc:PropertyName>code</ogc:PropertyName><ogc:Literal>${value}</ogc:Literal></ogc:PropertyIsEqualTo>`)
        .join("")}</ogc:Or></ogc:Filter>`;
    const expected = ["||", ["==", "code", "01001"], ["==", "code", "1.0"], ["==", "code", "10.50"]];

    // un SLD 1.0.0 passe aussi par la conversion au « Modifier »
    it.each([
        ["1.1.0", line11Sld.replace("<se:LineSymbolizer>", `${filter}<se:LineSymbolizer>`)],
        ["1.0.0", line10Sld.replace("<LineSymbolizer>", `${filter}<LineSymbolizer>`)],
    ])("garde le texte des littéraux d’un SLD %s converti", async (_, text) => {
        const { sld, style } = converted(await convertToSld(text, "sld", "troncon", "fr"));

        expect(style.rules[0].filter).toEqual(expected);
        expect(sld).toContain("<ogc:Literal>01001</ogc:Literal>");
        expect(sld).toContain("<ogc:Literal>10.50</ogc:Literal>");
    });
});

describe("valeurs hors filtre", () => {
    it("garde l’ancre d’une étiquette, lue en nombres", async () => {
        const text = `<se:TextSymbolizer><se:Label><ogc:PropertyName>nom</ogc:PropertyName></se:Label><se:LabelPlacement><se:PointPlacement><se:AnchorPoint><se:AnchorPointX>0.5</se:AnchorPointX><se:AnchorPointY>0</se:AnchorPointY></se:AnchorPoint></se:PointPlacement></se:LabelPlacement></se:TextSymbolizer>`;
        const { sld } = converted(await convertToSld(line11Sld.replace("<se:LineSymbolizer>", `${text}<se:LineSymbolizer>`), "sld", "troncon", "fr"));

        expect(sld).toContain("<AnchorPointX>0.5</AnchorPointX>");
    });
});

describe("writeTableSld", () => {
    it("refuse d’écrire un filtre que geostyler écrirait vide", async () => {
        const { style } = converted(await convertToSld(line11Sld, "sld", "troncon", "fr"));
        const rule = { ...style.rules[0], filter: ["&&", ["==", "nature", "canal"]] as unknown as Filter };

        await expect(writeTableSld({ ...style, rules: [rule] }, "troncon")).rejects.toThrow("Invalid filter");
    });

    it("écrit le style rendu par la conversion, nommé comme la table, colonnes en minuscules", async () => {
        const { style } = converted(await convertToSld(line11Sld, "sld", "troncon", "fr"));
        const rule = { ...style.rules[0], filter: ["==", "NATURE", "canal"] as ["==", string, string] };
        const sld = await writeTableSld({ ...style, rules: [rule] }, "autre_table");
        expect(validateSld(sld, "autre_table")).toEqual([]);
        expect(sld).toContain("<ogc:PropertyName>nature</ogc:PropertyName>");
    });

    // l’Entrepôt refuse Displacement en 1.0.0 : le décalage d’un point est jeté
    it("jette le décalage d’un point, garde celui d’une ligne et le motif d’une surface en SLD 1.0.0", async () => {
        const { style } = converted(await convertToSld(symbolsSld, "sld", "symboles", "fr"));
        const sld = await writeTableSld(style, "symboles");

        expect(validateSld(sld, "symboles")).toEqual([]);
        expect(sld).not.toContain("Displacement");
        expect(sld).toContain("<PerpendicularOffset>5</PerpendicularOffset>");
        expect(sld).toContain("<WellKnownName>shape://slash</WellKnownName>");
    });

    it("écrit un libellé sans les espaces de mise en forme entre ses éléments et relit textes et icône sans perte", async () => {
        const { style } = converted(await convertToSld(textIconSld, "sld", "textes", "fr"));
        const sld = await writeTableSld(style, "textes");

        expect(validateSld(sld, "textes")).toEqual([]);
        expect(sld).toContain(
            "<Label><ogc:PropertyName>nom</ogc:PropertyName><ogc:Literal><![CDATA[ (]]></ogc:Literal><ogc:PropertyName>population</ogc:PropertyName><ogc:Literal><![CDATA[ hab.)]]></ogc:Literal></Label>"
        );
        const reread = await sldParser.readStyle(sld);
        expect(reread.output?.rules.map((rule) => rule.symbolizers)).toEqual(style.rules.map((rule) => rule.symbolizers));
        expect(style.rules[0].symbolizers[0]).toMatchObject({
            label: "{{nom}} ({{population}} hab.)",
            font: ["DejaVu Sans"],
            size: 14,
            offset: [5, -10],
            rotate: 30,
            haloWidth: 2,
            haloColor: "#ffffff",
            haloOpacity: 0.5,
            placement: "point",
        });
        expect(style.rules[1].symbolizers[0]).toMatchObject({ label: "{{nom}}", placement: "line" });
        expect(style.rules[2].symbolizers[0]).toMatchObject({
            kind: "Icon",
            image: "https://data.geopf.fr/annexes/exemple/pin.svg",
            opacity: 0.5,
            size: 32,
            rotate: 45,
        });
        expect(sld).toContain("<Format>image/svg+xml</Format>");
    });

    // le parseur rogne les littéraux à la lecture : le cas vient d’un style en mémoire (conversion QML par exemple)
    it("garde l’espace d’un littéral sans CDATA dans un libellé calculé", async () => {
        const label = { name: "strConcat", args: [{ name: "property", args: ["nom"] }, " ", { name: "property", args: ["prenom"] }] } as unknown as string;
        const sld = await writeTableSld({ name: "t", rules: [{ name: "r", symbolizers: [{ kind: "Text", label }] }] }, "communes");

        expect(sld).toContain(
            '<Label><ogc:Function name="strConcat"><ogc:PropertyName>nom</ogc:PropertyName><ogc:Literal> </ogc:Literal><ogc:PropertyName>prenom</ogc:PropertyName></ogc:Function></Label>'
        );
    });
});
