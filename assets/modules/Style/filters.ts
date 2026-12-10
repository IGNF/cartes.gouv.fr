import { CqlParser } from "geostyler-cql-parser";
import { type Filter } from "geostyler-style";

import { type AttributeKind, type TableAttributes } from "./symbols";

/** opérateurs de l’onglet « Filtres », dans l’ordre de la liste */
export const FILTER_OPERATORS = [
    "eq",
    "ne",
    "gte",
    "lte",
    "gt",
    "lt",
    "between",
    "contains",
    "not_contains",
    "starts",
    "not_starts",
    "ends",
    "not_ends",
    "in",
    "not_in",
    "null",
    "not_null",
] as const;
export type FilterOperator = (typeof FILTER_OPERATORS)[number];

/** valeurs gardées en texte, typées à l’écriture ; `value` sert aussi de borne « de » pour « entre » */
export type FilterCondition = { kind: "condition"; id: string; attribute?: string; operator: FilterOperator; value: string; to: string; values: string[] };
export type FilterGroup = { kind: "group"; id: string; combinator: "&&" | "||"; children: FilterNode[] };
export type FilterNode = FilterCondition | FilterGroup;
/** filtre importé que le panneau ne sait pas afficher, gardé tel quel */
export type ReadonlyFilter = { kind: "readonly"; filter: Filter };
/** aucun filtre, une condition seule, un groupe, ou un filtre non affichable */
export type FilterTree = FilterNode | ReadonlyFilter | undefined;

const newId = () => crypto.randomUUID();

export const newCondition = (): FilterCondition => ({ kind: "condition", id: newId(), operator: "eq", value: "", to: "", values: [] });
export const newGroup = (combinator: FilterGroup["combinator"], children: FilterNode[] = []): FilterGroup => ({
    kind: "group",
    id: newId(),
    combinator,
    children,
});

/** copie avec des identifiants neufs, enfants compris */
export const duplicateNode = (node: FilterNode): FilterNode =>
    node.kind === "condition" ? { ...node, id: newId(), values: [...node.values] } : { ...node, id: newId(), children: node.children.map(duplicateNode) };

const cqlParser = new CqlParser();

/** texte CQL d’un filtre ; le lecteur CQL rend le filtre tel quel quand il ne sait pas l’écrire */
export const filterText = (filter: Filter | undefined): string | undefined => {
    try {
        const cql = filter && cqlParser.write(filter);
        return typeof cql === "string" ? cql : undefined;
    } catch {
        return undefined;
    }
};

// --- attributs ---

/** nom et type d’un attribut de la table, retrouvé sans casse (le SLD écrit les noms en minuscules) */
export const findAttribute = (attributes: TableAttributes | undefined, name: string | undefined): [string, AttributeKind] | undefined => {
    if (!attributes || name === undefined) return undefined;
    const lower = name.toLowerCase();
    return Object.entries(attributes).find(([key]) => key.toLowerCase() === lower);
};

const kindOf = (attributes: TableAttributes | undefined, name: string | undefined): AttributeKind => findAttribute(attributes, name)?.[1] ?? "other";

const LIKE_OPERATORS = new Set<FilterOperator>(["contains", "not_contains", "starts", "not_starts", "ends", "not_ends"]);
const ORDER_OPERATORS = new Set<FilterOperator>(["gte", "lte", "gt", "lt", "between"]);

export const isLikeOperator = (operator: FilterOperator) => LIKE_OPERATORS.has(operator);

/** opérateurs proposés selon le type de l’attribut ; type inconnu : tous */
export const operatorsFor = (kind: AttributeKind): readonly FilterOperator[] => {
    switch (kind) {
        case "text":
            return FILTER_OPERATORS.filter((operator) => !ORDER_OPERATORS.has(operator));
        case "number":
        case "date":
            return FILTER_OPERATORS.filter((operator) => !isLikeOperator(operator));
        // une liste de dates se comparerait à minuit : plusieurs jours passent par un groupe OU de « égal à »
        case "datetime":
            return FILTER_OPERATORS.filter((operator) => !isLikeOperator(operator) && operator !== "in" && operator !== "not_in");
        case "boolean":
            return ["eq", "ne", "null", "not_null"];
        default:
            return FILTER_OPERATORS;
    }
};

/** attribut choisi ; un opérateur devenu incompatible repasse à « égal à », la valeur est gardée */
export const setAttribute = (condition: FilterCondition, attribute: string, attributes?: TableAttributes): FilterCondition => ({
    ...condition,
    attribute,
    operator: operatorsFor(kindOf(attributes, attribute)).includes(condition.operator) ? condition.operator : "eq",
});

// --- valeurs ---

// exposant accepté : un petit nombre est relu « 1e-7 »
const NUMBER = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const isDate = (value: string) => {
    const time = Date.parse(`${value}T00:00:00Z`);
    // Chrome reporte le 30 février au 1er mars au lieu de le refuser
    return DATE.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};

type ValueError = "number" | "date" | "boolean";

const valueError = (value: string, kind: AttributeKind, decimalComma = true): ValueError | undefined => {
    // « 1e309 » s’écrirait Infinity
    const finite = Number.isFinite(Number(value.replace(",", ".")));
    if (kind === "number") return NUMBER.test(value) && finite && (decimalComma || !value.includes(",")) ? undefined : "number";
    if (kind === "date" || kind === "datetime") return isDate(value) ? undefined : "date";
    if (kind === "boolean") return value === "true" || value === "false" ? undefined : "boolean";
    return undefined;
};

const typedValue = (value: string, kind: AttributeKind): string | number | boolean => {
    if (kind === "number") {
        const number = Number(value.replace(",", "."));
        // entier au-delà de 2^53 (bigint) : gardé en texte, un nombre l’arrondirait
        return Number.isInteger(number) && !Number.isSafeInteger(number) ? value.replace(",", ".") : number;
    }
    if (kind === "boolean") return value === "true";
    return value;
};

const shiftDay = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

// --- LIKE ---

const escapeLike = (value: string) => value.replace(/[*.!]/g, "!$&");

// motif lu en jetons : joker « * » ou « . », ou caractère littéral ; un « ! » final seul rend le motif illisible
const likeTokens = (pattern: string): { wild?: string; char?: string }[] | undefined => {
    const tokens: { wild?: string; char?: string }[] = [];
    for (let i = 0; i < pattern.length; i++) {
        const char = pattern[i];
        if (char === "!") {
            if (i + 1 >= pattern.length) return undefined;
            tokens.push({ char: pattern[++i] });
        } else if (char === "*" || char === ".") tokens.push({ wild: char });
        else tokens.push({ char });
    }
    return tokens;
};

// formes « *v* », « v* », « *v » seulement
const readLike = (pattern: string): { operator: "contains" | "starts" | "ends"; value: string } | undefined => {
    const tokens = likeTokens(pattern);
    if (!tokens) return undefined;
    const leading = tokens[0]?.wild === "*";
    const trailing = tokens.length > 1 && tokens[tokens.length - 1].wild === "*";
    const middle = tokens.slice(leading ? 1 : 0, trailing ? -1 : undefined);
    if (middle.length === 0 || middle.some((token) => token.wild)) return undefined;
    const value = middle.map((token) => token.char).join("");
    if (leading && trailing) return { operator: "contains", value };
    if (trailing) return { operator: "starts", value };
    if (leading) return { operator: "ends", value };
    return undefined;
};

// --- arbre → filtre geostyler ---

const NEGATED: Partial<Record<FilterOperator, FilterOperator>> = {
    contains: "not_contains",
    starts: "not_starts",
    ends: "not_ends",
    in: "not_in",
    null: "not_null",
    eq: "ne",
};
const POSITIVE = Object.fromEntries(Object.entries(NEGATED).map(([positive, negative]) => [negative, positive])) as Partial<
    Record<FilterOperator, FilterOperator>
>;

const COMPARISON = { gte: ">=", lte: "<=", gt: ">", lt: "<" } as const;

const not = (filter: unknown[]): unknown[] => ["!", filter];

const conditionFilter = (condition: FilterCondition, attributes?: TableAttributes): unknown[] | undefined => {
    const { attribute, operator } = condition;
    if (!attribute) return undefined;
    const kind = kindOf(attributes, attribute);
    // devant ou derrière un joker, une espace compte
    const value = isLikeOperator(operator) ? condition.value : condition.value.trim();
    const to = condition.to.trim();
    const values = condition.values.map((item) => item.trim()).filter(Boolean);
    // seuls les champs de l’opérateur comptent : les autres gardent une ancienne saisie, masquée
    const used = { in: values, not_in: values, between: [value, to], null: [], not_null: [] }[operator as string] ?? [value];
    // valeur invalide (bloquée par la validation) : rien d’écrit plutôt qu’un NaN ou une date illisible
    if (used.some((item) => item && valueError(item, kind))) return undefined;
    const negative = POSITIVE[operator];
    // les opérateurs négatifs (sauf « différent de » hors timestamp) s’écrivent en « NON » autour du positif
    if (negative && !(operator === "ne" && kind !== "datetime")) {
        const positive = conditionFilter({ ...condition, operator: negative }, attributes);
        return positive && not(positive);
    }
    // un timestamp comparé à une date l’est à minuit : « égal à » devient le jour entier
    const day = (from: string, until: string) => {
        const next = shiftDay(until, 1);
        // après le 31/12/9999, pas de lendemain qui s’écrive : borne de début seule
        return isDate(next) ? ["&&", [">=", attribute, from], ["<", attribute, next]] : [">=", attribute, from];
    };
    switch (operator) {
        case "null":
            return ["==", attribute, null];
        case "contains":
            return value ? ["*=", attribute, `*${escapeLike(value)}*`] : undefined;
        case "starts":
            return value ? ["*=", attribute, `${escapeLike(value)}*`] : undefined;
        case "ends":
            return value ? ["*=", attribute, `*${escapeLike(value)}`] : undefined;
        case "in":
            if (values.length === 0) return undefined;
            // un « ou » à un seul élément s’écrirait en filtre vide
            return values.length === 1
                ? ["==", attribute, typedValue(values[0], kind)]
                : ["||", ...values.map((item) => ["==", attribute, typedValue(item, kind)])];
        case "between": {
            if (!value || !to) return undefined;
            if (kind === "datetime") return day(value, to);
            const [from, until] = [typedValue(value, kind), typedValue(to, kind)];
            // geostyler n’écrit que des bornes numériques
            return typeof from === "number" && typeof until === "number"
                ? ["<=x<=", attribute, from, until]
                : ["&&", [">=", attribute, from], ["<=", attribute, until]];
        }
        case "eq":
            if (!value) return undefined;
            return kind === "datetime" ? day(value, value) : ["==", attribute, typedValue(value, kind)];
        case "ne":
            return value ? ["!=", attribute, typedValue(value, kind)] : undefined;
        case "gte":
        case "lte":
        case "gt":
        case "lt":
            return value ? [COMPARISON[operator], attribute, typedValue(value, kind)] : undefined;
        default:
            return undefined;
    }
};

const nodeFilter = (node: FilterNode, attributes?: TableAttributes): unknown[] | undefined => {
    if (node.kind === "condition") return conditionFilter(node, attributes);
    const children = node.children.map((child) => nodeFilter(child, attributes)).filter((child) => child !== undefined);
    if (children.length === 0) return undefined;
    // un groupe à un seul élément s’écrirait en filtre vide
    return children.length === 1 ? children[0] : [node.combinator, ...children];
};

/** filtre geostyler de l’arbre ; les éléments incomplets (bloqués par la validation) sont laissés de côté */
export const toFilter = (tree: FilterTree, attributes?: TableAttributes): Filter | undefined => {
    if (!tree) return undefined;
    if (tree.kind === "readonly") return tree.filter;
    return nodeFilter(tree, attributes) as Filter | undefined;
};

// --- filtre geostyler → arbre ---

type Literal = string | number | boolean | null;
const isLiteral = (value: unknown): value is Literal => value === null || ["string", "number", "boolean"].includes(typeof value);

const READ_COMPARISON: Record<string, FilterOperator> = { "==": "eq", "!=": "ne", ">=": "gte", "<=": "lte", ">": "gt", "<": "lt" };

const condition = (attribute: string, operator: FilterOperator, fields: Partial<Pick<FilterCondition, "value" | "to" | "values">> = {}): FilterCondition => ({
    ...newCondition(),
    attribute,
    operator,
    ...fields,
});

// comparaison simple attribut / littéral
const comparison = (filter: unknown): [string, string, Literal] | undefined => {
    if (!Array.isArray(filter) || filter.length !== 3) return undefined;
    const [operator, attribute, value] = filter as unknown[];
    return typeof operator === "string" && operator in READ_COMPARISON && typeof attribute === "string" && isLiteral(value)
        ? [operator, attribute, value]
        : undefined;
};

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// « &&(>= a, <= b) » ou, sur un timestamp, « &&(>= a, < b) » : « entre », ou « égal à » pour un jour entier
const readRange = (args: unknown[], attributes?: TableAttributes): FilterCondition | undefined => {
    if (args.length !== 2) return undefined;
    const [low, high] = args.map(comparison);
    if (!low || !high || low[0] !== ">=" || !sameName(low[1], high[1]) || low[2] === null || high[2] === null) return undefined;
    const attribute = low[1];
    const from = String(low[2]);
    const until = String(high[2]);
    if (high[0] === "<=") return condition(attribute, "between", { value: from, to: until });
    if (high[0] !== "<" || kindOf(attributes, attribute) !== "datetime" || !isDate(from) || !isDate(until)) return undefined;
    const last = shiftDay(until, -1);
    return last === from ? condition(attribute, "eq", { value: from }) : condition(attribute, "between", { value: from, to: last });
};

// « ou » de « égal à » sur un même attribut, ou « et » de « différent de » : liste de valeurs
const readList = (operator: "&&" | "||", args: unknown[]): FilterCondition | undefined => {
    if (args.length < 2) return undefined;
    const items = args.map(comparison);
    const expected = operator === "||" ? "==" : "!=";
    const first = items[0];
    if (!first || items.some((item) => !item || item[0] !== expected || !sameName(item[1], first[1]) || item[2] === null)) return undefined;
    return condition(first[1], operator === "||" ? "in" : "not_in", { values: items.map((item) => String(item![2])) });
};

const readNode = (filter: unknown, attributes?: TableAttributes): FilterNode | undefined => {
    if (!Array.isArray(filter)) return undefined;
    const [operator, ...args] = filter as unknown[];
    switch (operator) {
        case "&&":
        case "||": {
            const folded = readList(operator, args) ?? (operator === "&&" ? readRange(args, attributes) : undefined);
            if (folded) return folded;
            const children = args.map((arg) => readNode(arg, attributes));
            if (args.length < 2 || children.some((child) => child === undefined)) return undefined;
            return newGroup(operator, children as FilterNode[]);
        }
        case "!": {
            // pas de négation de groupe : seul un opérateur négatif de condition porte un « NON », le reste est gardé en lecture
            const inner = args.length === 1 ? readNode(args[0], attributes) : undefined;
            if (inner?.kind !== "condition") return undefined;
            // « différent de » le dernier jour d’un timestamp, écrit sans borne de fin
            const lastDay = inner.operator === "gte" && isDate(inner.value) && !isDate(shiftDay(inner.value, 1));
            if (lastDay && kindOf(attributes, inner.attribute) === "datetime") return { ...inner, operator: "ne" };
            return NEGATED[inner.operator] ? { ...inner, operator: NEGATED[inner.operator]! } : undefined;
        }
        case "*=": {
            const [attribute, pattern] = args;
            const like = typeof attribute === "string" && typeof pattern === "string" ? readLike(pattern) : undefined;
            return like && condition(attribute as string, like.operator, { value: like.value });
        }
        case "<=x<=": {
            const [attribute, from, until] = args;
            return typeof attribute === "string" && Number.isFinite(from) && Number.isFinite(until)
                ? condition(attribute, "between", { value: String(from), to: String(until) })
                : undefined;
        }
        default: {
            const read = comparison(filter);
            if (!read) return undefined;
            const [symbol, attribute, value] = read;
            if (value === null) return symbol === "==" ? condition(attribute, "null") : undefined;
            return condition(attribute, READ_COMPARISON[symbol], { value: String(value) });
        }
    }
};

/** arbre du panneau d’un filtre geostyler, sous sa forme normalisée ; non affichable : gardé en lecture */
export const toFilterTree = (filter: Filter | undefined, attributes?: TableAttributes): FilterTree => {
    if (filter === undefined) return undefined;
    return readNode(filter, attributes) ?? { kind: "readonly", filter };
};

// --- erreurs bloquantes ---

export type FilterError =
    | { id: string; field: "attribute"; code: "required" }
    | { id: string; field: "attribute"; code: "unknown"; name: string }
    | { id: string; field: "value" | "to" | "values"; code: "required" | ValueError }
    | { id: string; field: "to"; code: "order" }
    | { id: string; field: "group"; code: "empty" };

const conditionErrors = (condition: FilterCondition, attributes?: TableAttributes, decimalComma?: boolean): FilterError[] => {
    const { id, attribute, operator } = condition;
    if (!attribute) return [{ id, field: "attribute", code: "required" }];
    // l’Entrepôt refuse un attribut absent de la table
    if (attributes && !findAttribute(attributes, attribute)) return [{ id, field: "attribute", code: "unknown", name: attribute }];
    if (operator === "null" || operator === "not_null") return [];
    const kind = kindOf(attributes, attribute);
    const check = (field: "value" | "to", value: string): FilterError[] => {
        if (!value.trim()) return [{ id, field, code: "required" }];
        const error = valueError(value.trim(), kind, decimalComma);
        return error ? [{ id, field, code: error }] : [];
    };
    if (operator === "in" || operator === "not_in") {
        const values = condition.values.map((value) => value.trim()).filter(Boolean);
        if (values.length === 0) return [{ id, field: "values", code: "required" }];
        const error = values.map((value) => valueError(value, kind, decimalComma)).find(Boolean);
        return error ? [{ id, field: "values", code: error }] : [];
    }
    if (operator !== "between") return check("value", condition.value);
    const errors = [...check("value", condition.value), ...check("to", condition.to)];
    if (errors.length > 0) return errors;
    const [from, to] = [condition.value.trim(), condition.to.trim()];
    const numeric = NUMBER.test(from) && NUMBER.test(to);
    // hors nombres et dates, l’ordre dépend de la base
    const greater = numeric ? Number(from.replace(",", ".")) > Number(to.replace(",", ".")) : (kind === "date" || kind === "datetime") && from > to;
    return greater ? [{ id, field: "to", code: "order" }] : [];
};

const nodeErrors = (node: FilterNode, attributes?: TableAttributes, decimalComma?: boolean): FilterError[] =>
    node.kind === "condition"
        ? conditionErrors(node, attributes, decimalComma)
        : node.children.length === 0
          ? [{ id: node.id, field: "group", code: "empty" }]
          : node.children.flatMap((child) => nodeErrors(child, attributes, decimalComma));

/** erreurs qui empêchent d’appliquer la règle ; un filtre non affichable n’est pas contrôlé ; `decimalComma` à faux refuse « 1,5 » (en anglais, « 1,000 » vaut mille) */
export const filterErrors = (tree: FilterTree, attributes?: TableAttributes, decimalComma?: boolean): FilterError[] =>
    !tree || tree.kind === "readonly" ? [] : nodeErrors(tree, attributes, decimalComma);
