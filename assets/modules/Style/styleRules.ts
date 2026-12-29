import { type Rule, type ScaleDenominator, type Symbolizer } from "geostyler-style";

import { defaultSymbolizerOfKind, type GeometryKind } from "./symbols";

/** type de symbole d’une colonne géométrique, par exemple « geometry(MultiPolygon) » ; rien si le type est inconnu ou pas encore lu */
export const symbolKindOf = (geometry?: string): GeometryKind | undefined => {
    const type = geometry?.match(/^geometry\(([^,)]*)/i)?.[1] ?? "";
    if (/polygon|surface/i.test(type)) return "Fill";
    if (/line|curve/i.test(type)) return "Line";
    if (/point/i.test(type)) return "Mark";
    return undefined;
};

/** symbole par défaut selon la géométrie de la table ; point si elle est inconnue */
export const defaultSymbolizer = (geometry?: string): Symbolizer => defaultSymbolizerOfKind(symbolKindOf(geometry) ?? "Mark");

/** niveau de zoom le plus proche d’une échelle sur la grille Web Mercator de tuiles de 256 px (vérifié sur GeoServer, 17g étape 0) */
export const zoomLevelOf = (denominator: number): number => Math.min(21, Math.max(0, Math.round(Math.log2(559_082_264.03 / denominator))));

export type ScaleError = { field: "max"; code: "order" };

/** min inclus, max exclu : deux bornes égales ou inversées ne dessinent rien */
export const scaleErrors = (scale?: ScaleDenominator): ScaleError[] =>
    typeof scale?.min === "number" && typeof scale.max === "number" && scale.min >= scale.max ? [{ field: "max", code: "order" }] : [];

export const defaultRule = (name: string, geometry?: string): Rule => ({ name, symbolizers: [defaultSymbolizer(geometry)] });

/** règle de l’éditeur : l’identifiant sert de clé React et de nom de transition, les règles geostyler n’en ont pas */
export type RuleItem = { id: string; rule: Rule };

let lastId = 0;
const toItem = (rule: Rule): RuleItem => ({ id: String(++lastId), rule });

export const toRuleItems = (rules: Rule[]): RuleItem[] => rules.map(toItem);

export const addRule = (items: RuleItem[], rule: Rule): RuleItem[] => [...items, toItem(rule)];

/** copie indépendante insérée juste après la règle d’origine */
export const duplicateRule = (items: RuleItem[], index: number, name: string): RuleItem[] => [
    ...items.slice(0, index + 1),
    toItem({ ...structuredClone(items[index].rule), name }),
    ...items.slice(index + 1),
];

/** premier nom « Règle N » libre à partir du nombre de règles + 1 : une suppression ne fait pas répéter un nom */
export const nextRuleName = (items: RuleItem[], format: (n: number) => string): string => {
    const names = new Set(items.map((item) => item.rule.name));
    // au plus une collision par règle existante
    for (let n = items.length + 1; n <= 2 * items.length; n++) if (!names.has(format(n))) return format(n);
    return format(2 * items.length + 1);
};

export const removeItem = <T>(items: T[], index: number): T[] => items.filter((_, i) => i !== index);

export const moveItem = <T>(items: T[], from: number, to: number): T[] => {
    const moved = [...items];
    moved.splice(to, 0, ...moved.splice(from, 1));
    return moved;
};
