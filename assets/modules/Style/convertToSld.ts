import SldStyleParser from "geostyler-sld-parser";
import type { Rule, Style, Symbolizer, UnsupportedProperties } from "geostyler-style";

import { type Language } from "@/i18n";

import { qgisParser, sldParser } from "./parsers";

export type ConvertibleStyleFormat = "sld" | "qml";

/** perte nommée par sa règle quand elle en a une : une clé du catalogue, ou le texte brut de geostyler */
export type StyleLoss = { rule?: string } & ({ key: "sprite" | "fill_opacity" | "empty_symbol" | "labels" } | { raw: string });

export type ConversionReport = {
    /** règles du fichier source, comptées dans le XML */
    sourceRules: number;
    keptRules: number;
    losses: StyleLoss[];
};

export type ConversionRefusal = { code: "sld_error"; message: string } | { code: "qml_symbol"; symbol: string } | { code: "failed" };

export type ConversionResult = { sld: string; report: ConversionReport } | { refusal: ConversionRefusal };

const failed = (detail: unknown): ConversionResult => {
    console.warn("Style conversion failed", detail);
    return { refusal: { code: "failed" } };
};

const leafRules = (parent: Element): Element[] =>
    Array.from(parent.children)
        .filter((child) => child.localName === "rule")
        .flatMap((rule) => {
            const children = leafRules(rule);
            return children.length > 0 ? children : [rule];
        });

const childRules = (parent: Element | null | undefined) => Array.from(parent?.children ?? []).filter((child) => child.localName === "rule");

/**
 * Prépare le rendu QGIS avant sa lecture par geostyler, pour dessiner comme QGIS : retire les règles décochées et les catégories ou classes masquées,
 * écrit chaque règle ELSE comme la négation des filtres de ses sœurs. Renvoie la position des règles ELSE réécrites parmi les règles de premier niveau.
 */
const prepareQmlRenderer = (renderer: Element): Set<number> => {
    renderer.querySelectorAll('rule[checkstate="0"], category[render="false"], range[render="false"]').forEach((element) => element.remove());
    const rewritten = new Set<Element>();
    for (const rule of Array.from(renderer.querySelectorAll('rule[filter="ELSE"]'))) {
        const filters = childRules(rule.parentElement)
            .filter((sibling) => sibling !== rule && sibling.getAttribute("filter") !== "ELSE")
            .map((sibling) => sibling.getAttribute("filter"));
        // une sœur sans filtre prend tous les objets : la règle ELSE ne dessine rien
        if (filters.some((filter) => !filter)) {
            rule.remove();
        } else if (filters.length === 0) {
            rule.removeAttribute("filter");
        } else {
            rule.setAttribute("filter", `NOT (${filters.map((filter) => `(${filter})`).join(" OR ")})`);
            rewritten.add(rule);
        }
    }
    const topRules = childRules(Array.from(renderer.children).find((child) => child.localName === "rules"));
    return new Set(topRules.flatMap((rule, index) => (rewritten.has(rule) ? [index] : [])));
};

// règles dessinées par QGIS : feuilles avec un symbole d’un rendu par règles, catégories, classes ou symbole unique ; les étiquettes ne comptent pas
const countQmlRules = (doc: Document): number | undefined => {
    const renderer = doc.querySelector("qgis > renderer-v2");
    switch (renderer?.getAttribute("type")) {
        case "RuleRenderer": {
            const rules = Array.from(renderer.children).find((child) => child.localName === "rules");
            return rules ? leafRules(rules).filter((rule) => rule.hasAttribute("symbol")).length : 0;
        }
        case "categorizedSymbol":
            return renderer.getElementsByTagName("category").length;
        case "graduatedSymbol":
            return renderer.getElementsByTagName("range").length;
        case "singleSymbol":
            return 1;
        default:
            return undefined;
    }
};

// le lecteur QGIS ne garde les étiquettes que d’un rendu à symbole unique
const qmlLabelsLost = (doc: Document, rules: Rule[]) =>
    doc.documentElement.getAttribute("labelsEnabled") === "1" &&
    doc.querySelector("qgis > labeling") !== null &&
    !rules.some((rule) => rule.symbolizers.some((symbolizer) => symbolizer.kind === "Text"));

// chemins des propriétés non prises en charge, par exemple « FillSymbolizer.opacity »
const flattenUnsupported = (node: unknown, path: string[] = []): { path: string; info?: string }[] => {
    // geostyler donne le niveau de prise en charge seul (« none ») ou un objet avec une explication
    if (typeof node === "string") return [{ path: path.join("."), info: node }];
    if (typeof node !== "object" || node === null) return [];
    if ("support" in node) return [{ path: path.join("."), info: "info" in node ? String(node.info) : undefined }];
    return Object.entries(node).flatMap(([key, value]) => flattenUnsupported(value, [...path, key]));
};

const unsupportedLosses = (rule: string | undefined, unsupported: UnsupportedProperties | undefined, symbolizers: Symbolizer[]): StyleLoss[] =>
    flattenUnsupported(unsupported?.Symbolizer).flatMap(({ path, info }): StyleLoss[] => {
        // geostyler le déclare pour toute icône, alors qu’une image donnée par un lien est écrite telle quelle
        if (path === "IconSymbolizer.image") {
            return symbolizers.some((symbolizer) => symbolizer.kind === "Icon" && typeof symbolizer.image === "object" && "source" in symbolizer.image)
                ? [{ rule, key: "sprite" }]
                : [];
        }
        if (path === "FillSymbolizer.opacity") return [{ rule, key: "fill_opacity" }];
        return [{ rule, raw: info ? `${path} : ${info}` : path }];
    });

const isEmptySymbolizer = (symbolizer: Symbolizer) => Object.entries(symbolizer).every(([key, value]) => key === "kind" || value === undefined);

// l’analyseur SLD peut lever au lieu de renvoyer ses erreurs (règle sans symbole)
const writeSld = async (style: Style) => {
    try {
        return await sldParser.writeStyle(style);
    } catch (error) {
        return { errors: [error as Error], output: undefined, unsupportedProperties: undefined };
    }
};

// une règle seule ; en cas d’échec, symbole par symbole, les symboles fautifs étant retirés
const convertRule = async (name: string, rule: Rule): Promise<{ rule?: Rule; losses: StyleLoss[] }> => {
    const ruleName = rule.name || undefined;
    const symbolizers = rule.symbolizers ?? [];
    if (symbolizers.length === 0) return { losses: [] };

    const whole = await writeSld({ name, rules: [rule] });
    if (!whole.errors?.length) return { rule, losses: unsupportedLosses(ruleName, whole.unsupportedProperties, symbolizers) };

    const results = await Promise.all(symbolizers.map((symbolizer) => writeSld({ name, rules: [{ ...rule, symbolizers: [symbolizer] }] })));
    const kept: Symbolizer[] = [];
    const losses: StyleLoss[] = [];
    results.forEach((result, i) => {
        if (result.errors?.length) {
            losses.push(isEmptySymbolizer(symbolizers[i]) ? { rule: ruleName, key: "empty_symbol" } : { rule: ruleName, raw: result.errors[0].message });
        } else {
            kept.push(symbolizers[i]);
            losses.push(...unsupportedLosses(ruleName, result.unsupportedProperties, [symbolizers[i]]));
        }
    });
    return { rule: kept.length > 0 ? { ...rule, symbolizers: kept } : undefined, losses };
};

const readRefusal = (format: ConvertibleStyleFormat, errors: Error[]): ConversionResult => {
    // une erreur de syntaxe XML arrive sous la forme d’un TypeError, comme dans validateStyle
    const named = errors.find((error) => !(error instanceof TypeError));
    if (named && format === "sld") return { refusal: { code: "sld_error", message: named.message } };
    // le lecteur QGIS nomme seulement la classe d’un marqueur
    const symbol = named?.message.match(/MarkerClass (\S+)/)?.[1];
    if (symbol && format === "qml") return { refusal: { code: "qml_symbol", symbol } };
    return failed(errors);
};

/**
 * Convertit un SLD (1.0.0 ou 1.1.0) ou un QML en SLD 1.0.0 nommé comme la table ; refuse seulement un fichier illisible ou sans aucun symbole convertible.
 * @param lang langue des erreurs de lecture d’un SLD ; celles d’un QML ne sont qu’en anglais
 */
export async function convertToSld(text: string, format: ConvertibleStyleFormat, tableName: string, lang: Language): Promise<ConversionResult> {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    const renderer = format === "qml" ? doc.querySelector("qgis > renderer-v2") : null;
    const elseRules = renderer ? prepareQmlRenderer(renderer) : new Set<number>();

    let read;
    try {
        read = await (format === "sld"
            ? new SldStyleParser({ locale: lang }).readStyle(text)
            : qgisParser.readStyle(renderer ? new XMLSerializer().serializeToString(doc) : text));
    } catch (error) {
        return failed(error);
    }
    if (read.errors?.length) return readRefusal(format, read.errors);
    if (!read.output) return failed(read);

    // une règle ELSE dont la négation n’a pas été lue dessinerait tous les objets : retirée, elle compte dans la perte mesurée
    const readRules = read.output.rules.filter((rule, index) => !elseRules.has(index) || rule.filter !== undefined);
    const converted = await Promise.all(readRules.map((rule) => convertRule(tableName, rule)));
    const rules = converted.flatMap((item) => item.rule ?? []);
    const losses = converted.flatMap((item) => item.losses);
    if (rules.length === 0) return failed("no symbol left");

    if (format === "qml" && qmlLabelsLost(doc, rules)) losses.push({ key: "labels" });

    const written = await writeSld({ name: tableName, rules });
    if (written.errors?.length || !written.output) return failed(written.errors);

    // l’Entrepôt sert les colonnes en minuscules ; couvre aussi les attributs des étiquettes
    const sld = written.output.replace(
        /(<(?:\w+:)?PropertyName>)([^<]*)(<\/(?:\w+:)?PropertyName>)/g,
        (_, open, name: string, close) => open + name.toLowerCase() + close
    );

    const sourceRules = (format === "sld" ? doc.getElementsByTagNameNS("*", "Rule").length : countQmlRules(doc)) ?? read.output.rules.length;
    return { sld, report: { sourceRules, keptRules: rules.length, losses } };
}
