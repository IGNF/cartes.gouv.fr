import SldStyleParser from "geostyler-sld-parser";
import { type Filter, isFilter, type Rule, type Style, type Symbolizer, type UnsupportedProperties } from "geostyler-style";

import { type Language } from "@/i18n";

import { qgisParser, sldParser } from "./parsers";

export type ConvertibleStyleFormat = "sld" | "qml";

/** perte nommée par sa règle quand elle en a une : une clé du catalogue, ou le texte brut de geostyler */
export type StyleLoss = { rule?: string } & (
    | {
          key:
              | "sprite"
              | "empty_symbol"
              | "filter"
              | "inline_image"
              | "else_rule"
              | "hidden"
              | "other_values"
              | "merged_category"
              | "opacity"
              | "unit"
              | "scale"
              | "nested_rule";
      }
    | { raw: string }
);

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

export type ConversionResult = { sld: string; style: Style; report: ConversionReport } | { refusal: ConversionRefusal };

const failed = (detail: unknown): ConversionResult => {
    console.warn("Style conversion failed", detail);
    return { refusal: { code: "failed" } };
};

const childRules = (parent: Element | null | undefined) => Array.from(parent?.children ?? []).filter((child) => child.localName === "rule");

type RuleFlag = "else_rule" | "hidden" | "other_values" | "merged_category" | "filter";

// --- filtres ---

// noms entre guillemets et textes entre apostrophes d’un filtre QGIS : une apostrophe dans un nom ne commence pas un texte
const QUOTED = /("(?:[^"]|"")*"|'(?:[^']|'')*')/;

// parties d’un filtre QGIS hors des noms et des textes
const outsideStrings = (filter: string) => filter.split(QUOTED).filter((_, i) => i % 2 === 0);

const IS_NOT_NULL = /^\s+IS\s+NOT\s+NULL\b/i;
const BARE_NOT_NULL = /(^|[^\p{L}\p{N}_])([\p{L}_][\p{L}\p{N}_]*)\s+IS\s+NOT\s+NULL\b/giu;

/** « x IS NOT NULL » réécrit « NOT (x IS NULL) », nom entre guillemets ou non, hors textes */
const rewriteNotNull = (filter: string): string => {
    const parts = filter.split(QUOTED);
    for (let i = 0; i < parts.length; i += 2) {
        if (i > 0 && parts[i - 1].startsWith('"') && IS_NOT_NULL.test(parts[i])) {
            parts[i - 1] = `NOT (${parts[i - 1]}`;
            parts[i] = parts[i].replace(IS_NOT_NULL, " IS NULL)");
        }
        parts[i] = parts[i].replace(BARE_NOT_NULL, "$1NOT ($2 IS NULL)");
    }
    return parts.join("");
};

// textes passés tels quels, puis « nom NOT BETWEEN borne AND borne » à bornes littérales non suivies d’un calcul, puis noms entre guillemets passés tels quels
const NOT_BETWEEN =
    /('(?:[^']|'')*')|("(?:[^"]|"")*"|(?<![\p{L}\p{N}_])[\p{L}_][\p{L}\p{N}_]*)\s+NOT\s+BETWEEN\s+('(?:[^']|'')*'|-?\d+(?:\.\d+)?)\s+AND\s+('(?:[^']|'')*'|-?\d+(?:\.\d+)?)(?=\s*(?:$|\)|AND\b|OR\b))|("(?:[^"]|"")*")/giu;

/** « x NOT BETWEEN a AND b » réécrit « NOT (x BETWEEN a AND b) » ; une borne calculée reste telle quelle (perte `filter`) */
const rewriteNotBetween = (filter: string): string =>
    filter.replace(NOT_BETWEEN, (match, _text, name, from, to) => (name ? `NOT (${name} BETWEEN ${from} AND ${to})` : match));

// shortcut: geostyler-cql-parser lit « x IS NOT NULL » comme « x IS NULL » et perd le NOT de « NOT BETWEEN », réécrits avant lecture, à retirer quand il les lit ; nom d’une règle sans libellé (son filtre) rendu
const rewriteQmlNegations = (renderer: Element): { changed: boolean; names: Map<string, string> } => {
    let changed = false;
    const names = new Map<string, string>();
    renderer.querySelectorAll("rule[filter]").forEach((rule) => {
        const filter = rule.getAttribute("filter") ?? "";
        const rewritten = rewriteNotBetween(rewriteNotNull(filter));
        if (rewritten === filter) return;
        changed = true;
        rule.setAttribute("filter", rewritten);
        if (!rule.getAttribute("label")) names.set(rewritten, filter);
    });
    return { changed, names };
};

// le lecteur perd le NOT de ces formes : la règle serait gardée avec le sens inverse
const LOST_NOT = /\bNOT\s+BETWEEN\b|\bIS\s+NOT\s+NULL\b/i;

const literalLikeChar = (char: string) => ("*.!".includes(char) ? `!${char}` : char);

/** motif LIKE réécrit dans la syntaxe écrite par geostyler (`*`, `.`, `!`) ; un caractère échappé dans la source reste littéral */
const toGeostylerLike = (pattern: string, { wildCard, singleChar, escape }: { wildCard: string; singleChar: string; escape: string }) => {
    let result = "";
    for (let i = 0; i < pattern.length; i++) {
        const char = pattern[i];
        if (char === escape && i + 1 < pattern.length) result += literalLikeChar(pattern[++i]);
        else if (char === wildCard) result += "*";
        else if (char === singleChar) result += ".";
        else result += literalLikeChar(char);
    }
    return result;
};

// shortcut: geostyler-sld-parser ignore les jokers du fichier et écrit `*`, `.`, `!` : motifs réécrits avant lecture, à retirer quand il les convertit
const rewriteSldLikes = (doc: Document): boolean => {
    const likes = Array.from(doc.getElementsByTagNameNS("*", "PropertyIsLike"));
    likes.forEach((like) => {
        // escape en SLD 1.0.0, escapeChar en 1.1.0
        const escapeName = like.hasAttribute("escapeChar") ? "escapeChar" : "escape";
        const literal = Array.from(like.children).find((child) => child.localName === "Literal");
        if (literal) {
            literal.textContent = toGeostylerLike(literal.textContent ?? "", {
                wildCard: like.getAttribute("wildCard") ?? "*",
                singleChar: like.getAttribute("singleChar") ?? ".",
                escape: like.getAttribute(escapeName) ?? "!",
            });
        }
        like.setAttribute("wildCard", "*");
        like.setAttribute("singleChar", ".");
        like.setAttribute(escapeName, "!");
    });
    return likes.length > 0;
};

type CqlPredicate = { type?: unknown; hasNot?: unknown; left?: unknown; right?: unknown; escape?: unknown };

// shortcut: geostyler-qgis-parser garde les objets bruts du lecteur CQL (LIKE, IN) et `<>`, que l’écriture SLD vide ; traduits ici, à retirer quand il les traduit
const translateQmlFilter = (filter: unknown): unknown => {
    if (Array.isArray(filter)) {
        const [operator, ...args] = filter as unknown[];
        if (operator === "<>") return ["!=", ...args];
        if (operator === "!") return ["!", translateQmlFilter(args[0])];
        // « a AND b AND c » est lu imbriqué à gauche
        if (operator === "&&" || operator === "||")
            return [
                operator,
                ...args.map(translateQmlFilter).flatMap((arg) => (Array.isArray(arg) && arg[0] === operator ? (arg.slice(1) as unknown[]) : [arg])),
            ];
        return filter;
    }
    if (typeof filter !== "object" || filter === null) return filter;
    const { type, hasNot, left, right, escape } = filter as CqlPredicate;
    if (typeof left !== "string") return filter;
    let translated: unknown[];
    if (type === "LikePredicate" && typeof right === "string") {
        translated = ["*=", left, toGeostylerLike(right, { wildCard: "%", singleChar: "_", escape: typeof escape === "string" ? escape : "\\" })];
    } else if (type === "InExpressionListPredicate" && Array.isArray(right) && right.length > 0) {
        const values = right as unknown[];
        // un « ou » à un seul élément s’écrirait en filtre vide
        translated = values.length === 1 ? ["==", left, values[0]] : ["||", ...values.map((value) => ["==", left, value])];
    } else {
        return filter;
    }
    return hasNot ? ["!", translated] : translated;
};

// geostyler-sld-parser lit en NaN une borne qui n’est pas un nombre (une date) et l’écrit vide
const hasUnreadableBetween = (filter: unknown): boolean =>
    Array.isArray(filter) && (filter[0] === "<=x<=" ? !Number.isFinite(filter[2]) || !Number.isFinite(filter[3]) : filter.some(hasUnreadableBetween));

// shortcut: geostyler-sld-parser relit sans valeur un texte vide ou fait d’espaces, la règle disparaîtrait au « Modifier » suivant ; à retirer quand il le relit
const hasEmptyText = (filter: unknown): boolean =>
    Array.isArray(filter) && filter.some((item) => (typeof item === "string" ? item.trim() === "" : hasEmptyText(item)));

// shortcut: geostyler-qgis-parser rend mal ELSE, éléments masqués, « autres valeurs » et catégories fusionnées ; repérés par position pour être retirés, à revoir quand il les gère
const inspectQmlRenderer = (renderer: Element): { flags: Map<number, RuleFlag>; filtered: Set<number>; labels: Map<number, string> } => {
    const flags = new Map<number, RuleFlag>();
    // geostyler nomme une catégorie fusionnée « attribut = undefined »
    const labels = new Map<number, string>();
    const filtered = new Set<number>();
    const rules = childRules(Array.from(renderer.children).find((child) => child.localName === "rules"));
    rules.forEach((rule, index) => {
        const filter = rule.getAttribute("filter")?.trim();
        if (rule.getAttribute("checkstate") === "0") flags.set(index, "hidden");
        else if (filter?.toUpperCase() === "ELSE") flags.set(index, "else_rule");
        else if (filter && outsideStrings(filter).some((part) => LOST_NOT.test(part))) flags.set(index, "filter");
        else if (filter) filtered.add(index);
    });
    Array.from(renderer.getElementsByTagName("category")).forEach((category, index) => {
        if (category.getAttribute("render") === "false") flags.set(index, "hidden");
        else if (!category.hasAttribute("value")) {
            flags.set(index, "merged_category");
            labels.set(index, category.getAttribute("label") ?? "");
        } else if (category.getAttribute("value") === "") flags.set(index, "other_values");
    });
    Array.from(renderer.getElementsByTagName("range")).forEach((range, index) => {
        if (range.getAttribute("render") === "false") flags.set(index, "hidden");
    });
    return { flags, filtered, labels };
};

// shortcut: geostyler-sld-parser perd ElseFilter, la règle dessinerait tout ; repérée par position pour être retirée, à revoir quand il le lit
const sldElseRules = (doc: Document) =>
    new Map(
        Array.from(doc.getElementsByTagNameNS("*", "Rule")).flatMap((rule, index): [number, RuleFlag][] =>
            Array.from(rule.children).some((child) => child.localName === "ElseFilter") ? [[index, "else_rule"]] : []
        )
    );

const isReadableScale = (bound: Element) => {
    const value = Number(bound.textContent);
    // un min à 0 dessine comme sans limite
    return (Number.isFinite(value) && value > 0) || (bound.localName === "MinScaleDenominator" && value === 0);
};

// shortcut: geostyler-sld-parser ne rend aucune échelle quand aucune borne n’est un nombre, la perte serait muette ; repérée par position, à retirer quand il la signale
const sldUnreadableScales = (doc: Document) =>
    new Set(
        Array.from(doc.getElementsByTagNameNS("*", "Rule")).flatMap((rule, index) =>
            Array.from(rule.children).some((child) => /^M(in|ax)ScaleDenominator$/.test(child.localName) && !isReadableScale(child)) ? [index] : []
        )
    );

// shortcut: geostyler-qgis-parser ne lit que les règles du premier niveau, les règles imbriquées sont signalées une à une, à revoir quand il les lit
/** règles imbriquées visibles et dessinées, sous leur libellé ou leur filtre */
const nestedQmlRules = (renderer: Element): (string | undefined)[] =>
    Array.from(renderer.querySelectorAll(":scope > rules > rule rule[symbol]"))
        .filter((rule) => !rule.closest('rule[checkstate="0"]'))
        .map((rule) => (rule.getAttribute("label") || rule.getAttribute("filter")) ?? undefined);

// règles dessinées par QGIS : règles affichées avec un symbole à toute profondeur, catégories, classes ou symbole unique ; les étiquettes ne comptent pas
const countQmlRules = (renderer: Element): number | undefined => {
    switch (renderer.getAttribute("type")) {
        case "RuleRenderer": {
            const rules = Array.from(renderer.children).find((child) => child.localName === "rules");
            return Array.from(rules?.querySelectorAll("rule[symbol]") ?? []).filter((rule) => !rule.closest('rule[checkstate="0"]')).length;
        }
        case "categorizedSymbol":
            return renderer.querySelectorAll('category:not([render="false"])').length;
        case "graduatedSymbol":
            return renderer.querySelectorAll('range:not([render="false"])').length;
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
        // shortcut: geostyler-qgis-parser met la transparence d’une surface dans l’opacité globale, que l’écriture SLD 1.0.0 perd ; à 1 rien n’est perdu ; à retirer quand il passe par fillOpacity
        if (path === "FillSymbolizer.opacity") {
            return symbolizers.some((symbolizer) => symbolizer.kind === "Fill" && symbolizer.opacity !== undefined && symbolizer.opacity !== 1)
                ? [{ rule, key: "opacity" }]
                : [];
        }
        return [{ rule, raw: info ? `${path} : ${info}` : path }];
    });

// shortcut: geostyler lit les tailles QGIS (millimètres, points...) et SLD 1.1.0 (uom) sans leur unité et les écrit en pixels, à retirer quand il les convertit
const SIZE_UNIT_KEYS = new Set(["line_width_unit", "outline_width_unit", "size_unit"]);
const hasNonPixelSizes = (doc: Document, renderer: Element | null): boolean =>
    renderer
        ? Array.from(renderer.querySelectorAll("Option[name], prop[k]")).some((option) => {
              // QML récent : Option name/value ; ancien : prop k/v
              const name = option.getAttribute("name") ?? option.getAttribute("k") ?? "";
              return SIZE_UNIT_KEYS.has(name) && (option.getAttribute("value") ?? option.getAttribute("v")) !== "Pixel";
          })
        : Array.from(doc.querySelectorAll("[uom]")).some((element) => !element.getAttribute("uom")?.endsWith("/pixel"));

const isEmptySymbolizer = (symbolizer: Symbolizer) => Object.entries(symbolizer).every(([key, value]) => key === "kind" || value === undefined);

// shortcut: geostyler-sld-parser lève au lieu de renvoyer ses erreurs (règle sans symbole), à retirer quand il les renvoie
const writeSld = async (style: Style) => {
    try {
        return await sldParser.writeStyle(style);
    } catch (error) {
        return { errors: [error as Error], output: undefined, unsupportedProperties: undefined };
    }
};

// l’Entrepôt sert les colonnes en minuscules ; couvre aussi les attributs des étiquettes
const lowercasePropertyNames = (sld: string) =>
    sld.replace(/(<(?:\w+:)?PropertyName>)([^<]*)(<\/(?:\w+:)?PropertyName>)/g, (_, open, name: string, close) => open + name.toLowerCase() + close);

// un littéral garde son texte ; avec CDATA, seulement ses sections CDATA (l’indentation de `format: true` suit `]]>`)
const cleanLiteral = (literal: string) => {
    const cdata = literal.match(/<!\[CDATA\[[\s\S]*?\]\]>/g);
    if (!cdata) return literal;
    const open = literal.slice(0, literal.indexOf(">") + 1);
    const close = literal.slice(literal.lastIndexOf("</"));
    return open + cdata.join("") + close;
};

// GeoServer dessine les espaces entre les éléments d’un libellé : l’indentation de `format: true` en est retirée, hors littéraux
const collapseLabelWhitespace = (sld: string) =>
    sld.replace(
        /(<(?:\w+:)?Label>)([\s\S]*?)(<\/(?:\w+:)?Label>)/g,
        (_, open, content: string, close) =>
            open +
            content
                .split(/(<(?:\w+:)?Literal>[\s\S]*?<\/(?:\w+:)?Literal>)/)
                .map((part, i) => (i % 2 ? cleanLiteral(part) : part.replace(/>\s+</g, "><").trim()))
                .join("") +
            close
    );

// null : valeur gardée en texte ; ailleurs geostyler attend des nombres (ancre, rotation)
const keepFilterText = (_tag: string, value: string, jPath: unknown) => (/(^|[.:])Filter\./.test(String(jPath)) ? null : value);

const cleanSld = (sld: string) => collapseLabelWhitespace(lowercasePropertyNames(sld));

/** SLD 1.0.0 d’un style édité, nommé comme la table ; lève si un filtre n’est pas valide ou si geostyler ne l’écrit pas */
export async function writeTableSld(style: Style, tableName: string): Promise<string> {
    // geostyler écrirait un filtre vide, la règle dessinerait tout
    if (style.rules.some((rule) => rule.filter !== undefined && !isFilter(rule.filter))) throw new Error("Invalid filter");
    const written = await writeSld({ ...style, name: tableName });
    if (written.errors?.length || !written.output) throw new AggregateError(written.errors ?? [], "SLD write failed");
    return cleanSld(written.output);
}

// shortcut: geostyler-sld-parser écrit InlineContent en SLD 1.0.0 (refusé par l’Entrepôt) et GeoServer refuse un lien data:, à retirer quand il le signale ; cherché aussi dans les motifs de fond et de trait
const hasInlineImage = (symbolizer: unknown): boolean => {
    if (typeof symbolizer !== "object" || symbolizer === null) return false;
    const { kind, image, graphicFill, graphicStroke } = symbolizer as { kind?: unknown; image?: unknown; graphicFill?: unknown; graphicStroke?: unknown };
    return (kind === "Icon" && typeof image === "string" && /^(data|base64):/.test(image)) || hasInlineImage(graphicFill) || hasInlineImage(graphicStroke);
};

// motif à image intégrée retiré seul : la couleur et le contour du symbole restent
const withoutInlineImage = (symbolizer: Symbolizer): Symbolizer | undefined => {
    if (!hasInlineImage(symbolizer)) return symbolizer;
    if (symbolizer.kind === "Icon") return undefined;
    const kept = Object.fromEntries(
        Object.entries(symbolizer).filter(([key, value]) => !((key === "graphicFill" || key === "graphicStroke") && hasInlineImage(value)))
    ) as Symbolizer;
    return isEmptySymbolizer(kept) ? undefined : kept;
};

// une règle seule ; en cas d’échec, symbole par symbole, les symboles fautifs étant retirés
const convertRule = async (name: string, source: Rule): Promise<{ rule?: Rule; losses: StyleLoss[] }> => {
    const ruleName = source.name || undefined;
    const symbolizers = (source.symbolizers ?? []).map(withoutInlineImage).filter((symbolizer) => symbolizer !== undefined);
    const losses: StyleLoss[] = (source.symbolizers ?? []).some(hasInlineImage) ? [{ rule: ruleName, key: "inline_image" }] : [];
    if (symbolizers.length === 0) return { losses };
    const { scaleDenominator, ...rest } = source;
    // un min à 0 dessine comme sans limite : retiré sans perte
    const bounds = Object.entries(scaleDenominator ?? {}).filter(([key, value]) => !(key === "min" && value === 0));
    // texte non numérique (lu en NaN) ou expression : l’éditeur ne voit que des nombres
    const readable = bounds.filter(([, value]) => typeof value === "number" && Number.isFinite(value) && value > 0);
    if (readable.length < bounds.length) losses.push({ rule: ruleName, key: "scale" });
    const rule: Rule = readable.length > 0 ? { ...rest, scaleDenominator: Object.fromEntries(readable), symbolizers } : { ...rest, symbolizers };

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

/** Convertit un SLD 1.1.0 ou un QML en SLD 1.0.0 nommé comme la table, sans les règles mal rendues ; refuse un fichier illisible, ambigu ou vide. */
export async function convertToSld(text: string, format: ConvertibleStyleFormat, tableName: string, lang: Language): Promise<ConversionResult> {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    // Chrome garde ce qui précède l’erreur : la conversion serait partielle
    if (doc.getElementsByTagName("parsererror").length > 0) return { refusal: { code: "malformed" } };
    const renderer = format === "qml" ? doc.querySelector("qgis > renderer-v2") : null;
    // geostyler lirait les règles de toutes les couches et de tous les styles en un seul, et ne lit pas une UserLayer
    const count = (name: string) => doc.getElementsByTagNameNS("*", name).length;
    if (format === "sld" && (count("NamedLayer") !== 1 || count("UserLayer") !== 0 || count("UserStyle") !== 1)) return { refusal: { code: "sld_layers" } };
    // noms lus avant la réécriture des filtres
    const nested = renderer?.getAttribute("type") === "RuleRenderer" ? nestedQmlRules(renderer) : [];
    const negations = renderer ? rewriteQmlNegations(renderer) : undefined;
    const rewritten = negations?.changed || (format === "sld" && rewriteSldLikes(doc));
    const source = rewritten ? new XMLSerializer().serializeToString(doc) : text;
    const { flags, filtered, labels } = renderer
        ? inspectQmlRenderer(renderer)
        : { flags: sldElseRules(doc), filtered: new Set<number>(), labels: new Map<number, string>() };
    // sans règle, catégorie ni classe affichée, geostyler dessinerait tous les objets avec le premier symbole
    if (renderer && countQmlRules(renderer) === 0) return { refusal: { code: "qml_empty" } };

    let read;
    try {
        // les erreurs de lecture d’un QML ne sont qu’en anglais ; littéraux des filtres SLD gardés en texte (null), sinon « 01 » est lu 1
        read = await (format === "sld"
            ? new SldStyleParser({ locale: lang, parserOptions: { tagValueProcessor: keepFilterText }, sldVersion: "1.1.0" }).readStyle(source)
            : qgisParser.readStyle(source));
    } catch (error) {
        return failed(error);
    }
    if (read.errors?.length) return readRefusal(format, read.errors);
    if (!read.output) return failed(read);

    const losses: StyleLoss[] = nested.map((rule) => ({ rule, key: "nested_rule" }));
    const unreadableScales = format === "sld" ? sldUnreadableScales(doc) : new Set<number>();
    const translated =
        format === "qml"
            ? read.output.rules.map((rule) => ({
                  ...rule,
                  name: negations?.names.get(rule.name) ?? rule.name,
                  ...(rule.filter !== undefined && { filter: translateQmlFilter(rule.filter) as Filter }),
              }))
            : read.output.rules;
    const readRules = translated.filter((rule, index) => {
        // shortcut: geostyler-qgis-parser rend vide un filtre qu’il ne sait pas lire (la règle dessinerait tout) ou garde un arbre que l’écriture SLD vide (IN, LIKE, <>), à retirer quand il le signale
        const unreadable =
            (filtered.has(index) && rule.filter === undefined) ||
            (rule.filter !== undefined && (!isFilter(rule.filter) || hasUnreadableBetween(rule.filter) || hasEmptyText(rule.filter)));
        const key = flags.get(index) ?? (unreadable ? "filter" : undefined);
        if (!key) {
            // borne illisible mêlée à une borne lisible : gardée par le lecteur, signalée par convertRule
            if (unreadableScales.has(index) && !rule.scaleDenominator && rule.symbolizers?.length) losses.push({ rule: rule.name || undefined, key: "scale" });
            return true;
        }
        // une règle sans symbole ne dessine rien : la retirer ne perd rien
        if (rule.symbolizers?.length) losses.push({ rule: (labels.get(index) ?? rule.name) || undefined, key });
        return false;
    });
    const converted = await Promise.all(readRules.map((rule) => convertRule(tableName, rule)));
    const rules = converted.flatMap((item) => item.rule ?? []);
    losses.push(...converted.flatMap((item) => item.losses));
    if (rules.length === 0) return losses.length > 0 ? { refusal: { code: "nothing_left", losses } } : failed("no symbol left");
    // seulement pour un style produit : une unité n’explique pas un refus
    if (hasNonPixelSizes(doc, renderer)) losses.unshift({ key: "unit" });

    const written = await writeSld({ name: tableName, rules });
    if (written.errors?.length || !written.output) return failed(written.errors);

    const sld = cleanSld(written.output);

    const sourceRules = (format === "sld" ? doc.getElementsByTagNameNS("*", "Rule").length : renderer && countQmlRules(renderer)) ?? read.output.rules.length;
    return { sld, style: { name: tableName, rules }, report: { sourceRules, keptRules: rules.length, losses } };
}
