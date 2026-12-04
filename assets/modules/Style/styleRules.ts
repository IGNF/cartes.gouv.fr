import { type Rule, type Symbolizer } from "geostyler-style";

const DEFAULT_COLOR = "#000091";

/** symbole par défaut selon le type de la colonne géométrique, par exemple « geometry(MultiPolygon) » ; point si illisible */
export const defaultSymbolizer = (geometry?: string): Symbolizer => {
    const type = geometry?.match(/^geometry\(([^,)]*)/i)?.[1] ?? "";
    if (/polygon|surface/i.test(type)) return { kind: "Fill", color: DEFAULT_COLOR };
    if (/line|curve/i.test(type)) return { kind: "Line", color: DEFAULT_COLOR, width: 2 };
    return { kind: "Mark", wellKnownName: "circle", color: DEFAULT_COLOR, radius: 5 };
};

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

export const removeRule = (items: RuleItem[], index: number): RuleItem[] => items.filter((_, i) => i !== index);

export const moveRule = (items: RuleItem[], from: number, to: number): RuleItem[] => {
    const moved = [...items];
    moved.splice(to, 0, ...moved.splice(from, 1));
    return moved;
};
