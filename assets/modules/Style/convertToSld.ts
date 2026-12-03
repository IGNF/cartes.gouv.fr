import SldStyleParser from "geostyler-sld-parser";
import type { Filter, Rule, Style, Symbolizer, UnsupportedProperties } from "geostyler-style";

import { type Language } from "@/i18n";

import { qgisParser, sldParser } from "./parsers";

export type ConvertibleStyleFormat = "sld" | "qml";

/** perte nommée par sa règle quand elle en a une : une clé du catalogue, ou le texte brut de geostyler */
export type StyleLoss = { rule?: string } & ({ key: "sprite" | "empty_symbol" | "filter" | "inline_image" } | { raw: string });

export type ConversionReport = {
    /** règles du fichier source, comptées dans le XML */
    sourceRules: number;
    keptRules: number;
    losses: StyleLoss[];
};

export type ConversionRefusal =
    | { code: "sld_error"; message: string }
    | { code: "malformed" }
    | { code: "sld_layers" }
    | { code: "qml_symbol"; symbol: string }
    | { code: "qml_empty" }
    | { code: "nothing_left"; losses: StyleLoss[] }
    | { code: "failed" };

export type ConversionResult = { sld: string; report: ConversionReport } | { refusal: ConversionRefusal };

const failed = (detail: unknown): ConversionResult => {
    console.warn("Style conversion failed", detail);
    return { refusal: { code: "failed" } };
};

const childRules = (parent: Element | null | undefined) => Array.from(parent?.children ?? []).filter((child) => child.localName === "rule");

// shortcut: geostyler-qgis-parser lit ELSE sans filtre et garde règles décochées et catégories masquées, à retirer quand il les gère ; renvoie les règles de premier niveau à filtre
const prepareQmlRenderer = (renderer: Element): Set<number> => {
    renderer.querySelectorAll('rule[checkstate="0"], category[render="false"], range[render="false"]').forEach((element) => element.remove());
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
        }
    }
    const topRules = childRules(Array.from(renderer.children).find((child) => child.localName === "rules"));
    return new Set(topRules.flatMap((rule, index) => (rule.getAttribute("filter")?.trim() ? [index] : [])));
};

// shortcut: geostyler-qgis-parser filtre la catégorie « toutes les autres valeurs » sur une valeur vide, à retirer quand il la gère ; elle exclut aussi hiddenValues
const withOtherValues = (renderer: Element, rules: Rule[], hiddenValues: string[]): Rule[] => {
    const isOther = (index: number) => renderer.getElementsByTagName("category")[index]?.getAttribute("value") === "";
    const attribute = renderer.getAttribute("attr") ?? "";
    const others = [
        ...rules.flatMap((rule, index) => (isOther(index) || !rule.filter ? [] : [rule.filter])),
        ...hiddenValues.map((value): Filter => ["==", attribute, value]),
    ];
    return rules.map((rule, index) => {
        if (!isOther(index)) return rule;
        const { filter: _, ...rest } = rule;
        if (others.length === 0) return rest;
        return { ...rest, filter: ["!", others.length === 1 ? others[0] : ["||", ...others]] as Filter };
    });
};

// règles dessinées par QGIS : règles avec un symbole à toute profondeur, catégories, classes ou symbole unique ; les étiquettes ne comptent pas
const countQmlRules = (doc: Document): number | undefined => {
    const renderer = doc.querySelector("qgis > renderer-v2");
    switch (renderer?.getAttribute("type")) {
        case "RuleRenderer": {
            const rules = Array.from(renderer.children).find((child) => child.localName === "rules");
            return rules ? rules.querySelectorAll("rule[symbol]").length : 0;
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
        // shortcut: geostyler-qgis-parser la renseigne pour toute surface, même opaque, à retirer quand il passe par fillOpacity
        if (path === "FillSymbolizer.opacity") return [];
        return [{ rule, raw: info ? `${path} : ${info}` : path }];
    });

const isEmptySymbolizer = (symbolizer: Symbolizer) => Object.entries(symbolizer).every(([key, value]) => key === "kind" || value === undefined);

// shortcut: geostyler-sld-parser lève au lieu de renvoyer ses erreurs (règle sans symbole), à retirer quand il les renvoie
const writeSld = async (style: Style) => {
    try {
        return await sldParser.writeStyle(style);
    } catch (error) {
        return { errors: [error as Error], output: undefined, unsupportedProperties: undefined };
    }
};

// shortcut: geostyler-sld-parser écrit InlineContent en SLD 1.0.0 (refusé par l’Entrepôt) et GeoServer refuse un lien data:, à retirer quand il le signale
const isInlineImage = (symbolizer: Symbolizer) =>
    symbolizer.kind === "Icon" && typeof symbolizer.image === "string" && /^(data|base64):/.test(symbolizer.image);

// une règle seule ; en cas d’échec, symbole par symbole, les symboles fautifs étant retirés
const convertRule = async (name: string, source: Rule): Promise<{ rule?: Rule; losses: StyleLoss[] }> => {
    const ruleName = source.name || undefined;
    const symbolizers = (source.symbolizers ?? []).filter((symbolizer) => !isInlineImage(symbolizer));
    const losses: StyleLoss[] = symbolizers.length < (source.symbolizers ?? []).length ? [{ rule: ruleName, key: "inline_image" }] : [];
    if (symbolizers.length === 0) return { losses };
    const rule = { ...source, symbolizers };

    const whole = await writeSld({ name, rules: [rule] });
    if (!whole.errors?.length) return { rule, losses: [...losses, ...unsupportedLosses(ruleName, whole.unsupportedProperties, symbolizers)] };

    const results = await Promise.all(symbolizers.map((symbolizer) => writeSld({ name, rules: [{ ...rule, symbolizers: [symbolizer] }] })));
    const kept: Symbolizer[] = [];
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

/** Convertit un SLD 1.1.0 ou un QML en SLD 1.0.0 nommé comme la table ; refuse un XML mal formé, un SLD à plusieurs couches ou styles, un QML sans rien d’affiché ou un fichier sans symbole convertible. */
export async function convertToSld(text: string, format: ConvertibleStyleFormat, tableName: string, lang: Language): Promise<ConversionResult> {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    // Chrome garde ce qui précède l’erreur : la conversion serait partielle
    if (doc.getElementsByTagName("parsererror").length > 0) return { refusal: { code: "malformed" } };
    const renderer = format === "qml" ? doc.querySelector("qgis > renderer-v2") : null;
    // geostyler lirait les règles de toutes les couches et de tous les styles en un seul
    const layers = doc.getElementsByTagNameNS("*", "NamedLayer").length + doc.getElementsByTagNameNS("*", "UserLayer").length;
    if (format === "sld" && (layers !== 1 || doc.getElementsByTagNameNS("*", "UserStyle").length !== 1)) return { refusal: { code: "sld_layers" } };
    const hiddenValues = Array.from(renderer?.querySelectorAll('category[render="false"]') ?? []).flatMap((category) => category.getAttribute("value") || []);
    const filteredRules = renderer ? prepareQmlRenderer(renderer) : new Set<number>();
    // sans règle, catégorie ni classe affichée, geostyler dessinerait tous les objets avec le premier symbole
    if (renderer && countQmlRules(doc) === 0) return { refusal: { code: "qml_empty" } };

    let read;
    try {
        // les erreurs de lecture d’un QML ne sont qu’en anglais
        read = await (format === "sld"
            ? new SldStyleParser({ locale: lang, sldVersion: "1.1.0" }).readStyle(text)
            : qgisParser.readStyle(renderer ? new XMLSerializer().serializeToString(doc) : text));
    } catch (error) {
        return failed(error);
    }
    if (read.errors?.length) return readRefusal(format, read.errors);
    if (!read.output) return failed(read);

    const losses: StyleLoss[] = [];
    // shortcut: geostyler-qgis-parser rend vide un filtre qu’il ne sait pas lire (la règle dessinerait tout), à retirer quand il le signale
    const readRules = read.output.rules.filter((rule, index) => {
        if (!filteredRules.has(index) || rule.filter !== undefined) return true;
        losses.push({ rule: rule.name || undefined, key: "filter" });
        return false;
    });
    const converted = await Promise.all(
        (renderer?.getAttribute("type") === "categorizedSymbol" ? withOtherValues(renderer, readRules, hiddenValues) : readRules).map((rule) =>
            convertRule(tableName, rule)
        )
    );
    const rules = converted.flatMap((item) => item.rule ?? []);
    losses.push(...converted.flatMap((item) => item.losses));
    if (rules.length === 0) return losses.length > 0 ? { refusal: { code: "nothing_left", losses } } : failed("no symbol left");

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
