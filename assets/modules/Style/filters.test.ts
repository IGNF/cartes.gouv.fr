import { type Filter, isFilter } from "geostyler-style";
import { describe, expect, it } from "vitest";

import {
    duplicateNode,
    type FilterNode,
    filterErrors,
    type FilterTree,
    newCondition,
    newGroup,
    operatorsFor,
    setAttribute,
    toFilter,
    toFilterTree,
} from "./filters";
import { type TableAttributes } from "./symbols";

const attributes: TableAttributes = { nom: "text", surface: "number", creation: "date", maj: "datetime", actif: "boolean", forme: "other" };

// arbre sans identifiants, pour comparer les formes
const shape = (tree: FilterTree): unknown =>
    tree &&
    (tree.kind === "readonly"
        ? tree
        : tree.kind === "condition"
          ? (({ id: _id, ...rest }) => rest)(tree)
          : { combinator: tree.combinator, children: tree.children.map(shape) });

const cond = (attribute: string, operator: FilterNode extends never ? never : Parameters<typeof setAttribute>[0]["operator"], fields: object = {}) => ({
    ...newCondition(),
    attribute,
    operator,
    ...fields,
});

describe("toFilter et toFilterTree", () => {
    it.each<[string, ReturnType<typeof cond>, unknown]>([
        ["égal à", cond("nom", "eq", { value: "12" }), ["==", "nom", "12"]],
        ["égal à (nombre, virgule)", cond("surface", "eq", { value: "3,14" }), ["==", "surface", 3.14]],
        ["différent de", cond("surface", "ne", { value: "10" }), ["!=", "surface", 10]],
        ["supérieur à", cond("surface", "gte", { value: "1" }), [">=", "surface", 1]],
        ["inférieur à", cond("surface", "lte", { value: "1" }), ["<=", "surface", 1]],
        ["strictement supérieur à", cond("surface", "gt", { value: "1" }), [">", "surface", 1]],
        ["strictement inférieur à", cond("surface", "lt", { value: "1" }), ["<", "surface", 1]],
        ["contient", cond("nom", "contains", { value: "S.A*!" }), ["*=", "nom", "*S!.A!*!!*"]],
        ["commence par", cond("nom", "starts", { value: "Font" }), ["*=", "nom", "Font*"]],
        ["finit par", cond("nom", "ends", { value: "aine" }), ["*=", "nom", "*aine"]],
        ["ne contient pas", cond("nom", "not_contains", { value: "x" }), ["!", ["*=", "nom", "*x*"]]],
        ["ne commence pas par", cond("nom", "not_starts", { value: "x" }), ["!", ["*=", "nom", "x*"]]],
        ["ne finit pas par", cond("nom", "not_ends", { value: "x" }), ["!", ["*=", "nom", "*x"]]],
        ["fait partie de", cond("nom", "in", { values: ["a", "b"] }), ["||", ["==", "nom", "a"], ["==", "nom", "b"]]],
        ["ne fait pas partie de", cond("nom", "not_in", { values: ["a", "b"] }), ["!", ["||", ["==", "nom", "a"], ["==", "nom", "b"]]]],
        ["est nul", cond("nom", "null"), ["==", "nom", null]],
        ["n’est pas nul", cond("nom", "not_null"), ["!", ["==", "nom", null]]],
        ["entre (nombre)", cond("surface", "between", { value: "3", to: "5" }), ["<=x<=", "surface", 3, 5]],
        [
            "entre (date)",
            cond("creation", "between", { value: "2024-01-01", to: "2024-01-31" }),
            ["&&", [">=", "creation", "2024-01-01"], ["<=", "creation", "2024-01-31"]],
        ],
        [
            "entre (timestamp)",
            cond("maj", "between", { value: "2024-01-01", to: "2024-01-31" }),
            ["&&", [">=", "maj", "2024-01-01"], ["<", "maj", "2024-02-01"]],
        ],
        ["égal à (timestamp)", cond("maj", "eq", { value: "2024-12-31" }), ["&&", [">=", "maj", "2024-12-31"], ["<", "maj", "2025-01-01"]]],
        ["différent de (timestamp)", cond("maj", "ne", { value: "2024-03-30" }), ["!", ["&&", [">=", "maj", "2024-03-30"], ["<", "maj", "2024-03-31"]]]],
        ["égal à (booléen)", cond("actif", "eq", { value: "true" }), ["==", "actif", true]],
        ["différent de (booléen faux)", cond("actif", "ne", { value: "false" }), ["!=", "actif", false]],
        ["égal à (date)", cond("creation", "eq", { value: "2024-01-31" }), ["==", "creation", "2024-01-31"]],
        ["égal à (« 12 » sur un texte)", cond("nom", "eq", { value: " 12 " }), ["==", "nom", "12"]],
    ])("%s : écrit et relu", (_, condition, filter) => {
        const written = toFilter(condition, attributes);
        expect(written).toEqual(filter);
        expect(isFilter(written)).toBe(true);
        const { value, to, values } = condition;
        // relu sous la forme saisie, valeurs en texte
        expect(shape(toFilterTree(written, attributes))).toEqual(
            shape({ ...condition, value: value.trim().replace(",", condition.attribute === "surface" ? "." : ","), to, values })
        );
    });

    it("écrit « fait partie de » à une seule valeur en « égal à », et son contraire en « différent de », relus ainsi", () => {
        const written = toFilter(cond("surface", "in", { values: ["2"] }), attributes);
        expect(written).toEqual(["==", "surface", 2]);
        expect(shape(toFilterTree(written, attributes))).toEqual(shape(cond("surface", "eq", { value: "2" })));
        const negated = toFilter(cond("nom", "not_in", { values: ["a"] }), attributes);
        expect(negated).toEqual(["!", ["==", "nom", "a"]]);
        expect(shape(toFilterTree(negated, attributes))).toEqual(shape(cond("nom", "ne", { value: "a" })));
    });

    it("écrit un groupe à un seul élément comme l’élément seul", () => {
        expect(toFilter(newGroup("&&", [cond("nom", "eq", { value: "a" })]), attributes)).toEqual(["==", "nom", "a"]);
    });

    it.each([
        ["nombre invalide", cond("surface", "eq", { value: "abc" })],
        ["date et heure importée", cond("maj", "eq", { value: "2013-03-15T17:03:04Z" })],
        ["booléen inconnu", cond("actif", "eq", { value: "1" })],
    ])("n’écrit pas une valeur invalide : %s", (_, condition) => {
        expect(toFilter(condition, attributes)).toBeUndefined();
    });

    // pas de négation de groupe : seuls les opérateurs négatifs de condition portent un « NON »
    it.each<[string, unknown]>([
        ["un groupe", ["!", ["&&", ["==", "nom", "a"], ["==", "surface", "1"]]]],
        ["un groupe imbriqué", ["&&", ["==", "a", "1"], ["!", ["||", ["==", "b", null], ["==", "d", "y"]]]]],
        ["un « entre »", ["!", ["<=x<=", "surface", 1, 2]]],
        ["une comparaison", ["!", [">", "surface", 5]]],
        ["une condition déjà négative", ["!", ["!=", "nom", "a"]]],
    ])("garde en lecture, tel quel, un « NON » autour d’%s", (_, filter) => {
        const tree = toFilterTree(filter as Filter, attributes);
        expect(tree).toEqual({ kind: "readonly", filter });
        expect(toFilter(tree, attributes)).toBe(filter);
        expect(filterErrors(tree, attributes)).toEqual([]);
    });

    it("replie une liste sans tenir compte de la casse des noms", () => {
        expect(shape(toFilterTree(["||", ["==", "NOM", "a"], ["==", "nom", "b"]] as unknown as Filter, attributes))).toEqual(
            shape(cond("NOM", "in", { values: ["a", "b"] }))
        );
    });

    it("n’écrit ni groupe vide ni condition incomplète", () => {
        expect(toFilter(newGroup("||"), attributes)).toBeUndefined();
        expect(toFilter(newGroup("||", [newCondition(), cond("nom", "eq", { value: "a" })]), attributes)).toEqual(["==", "nom", "a"]);
        expect(toFilter(undefined)).toBeUndefined();
    });

    it("garde un groupe à trois niveaux", () => {
        const filter: Filter = ["&&", ["==", "a", "1"], ["||", ["==", "b", null], ["&&", ["!=", "c", "x"], ["==", "d", "y"]]]] as unknown as Filter;
        const tree = toFilterTree(filter, attributes);
        expect(shape(tree)).toEqual({
            combinator: "&&",
            children: [
                shape(cond("a", "eq", { value: "1" })),
                {
                    combinator: "||",
                    children: [
                        shape(cond("b", "null")),
                        { combinator: "&&", children: [shape(cond("c", "ne", { value: "x" })), shape(cond("d", "eq", { value: "y" }))] },
                    ],
                },
            ],
        });
        expect(toFilter(tree, attributes)).toEqual(filter);
    });

    it.each<[string, unknown, ReturnType<typeof cond>]>([
        ["« ou » d’égalités sur un attribut", ["||", ["==", "nom", "a"], ["==", "nom", "b"]], cond("nom", "in", { values: ["a", "b"] })],
        ["« et » de différences sur un attribut", ["&&", ["!=", "nom", "a"], ["!=", "nom", "b"]], cond("nom", "not_in", { values: ["a", "b"] })],
        ["« NON » autour d’un « contient »", ["!", ["*=", "nom", "*x*"]], cond("nom", "not_contains", { value: "x" })],
        ["« NON » autour d’un « est nul »", ["!", ["==", "nom", null]], cond("nom", "not_null")],
        ["« NON » autour d’un « égal à »", ["!", ["==", "nom", "a"]], cond("nom", "ne", { value: "a" })],
        [
            "« et » de ≥ et ≤ sur une date",
            ["&&", [">=", "creation", "2024-01-01"], ["<=", "creation", "2024-02-01"]],
            cond("creation", "between", { value: "2024-01-01", to: "2024-02-01" }),
        ],
        ["littéral numérique", ["==", "surface", 10.5], cond("surface", "eq", { value: "10.5" })],
    ])("reconnaît %s", (_, filter, expected) => {
        expect(shape(toFilterTree(filter as Filter, attributes))).toEqual(shape(expected));
    });

    it("ne replie pas un « ou » d’égalités dont l’une est à nul", () => {
        const tree = toFilterTree(["||", ["==", "nom", null], ["==", "nom", "a"]] as unknown as Filter, attributes);
        expect(tree).toMatchObject({ kind: "group", combinator: "||" });
    });

    it.each([
        ["joker au milieu", ["*=", "nom", "a*b"]],
        ["point non échappé", ["*=", "nom", "*a.b*"]],
        ["sans joker", ["*=", "nom", "abc"]],
        ["joker seul", ["*=", "nom", "*"]],
        ["fonction", ["==", ["strToLowerCase", "nom"], "a"]],
        ["deux attributs", ["==", "nom", ["property", "autre"]]],
    ])("garde en lecture un filtre non affichable : %s", (_, filter) => {
        expect(toFilterTree(filter as unknown as Filter, attributes)).toEqual({ kind: "readonly", filter });
    });

    it("ignore la saisie masquée d’un autre opérateur", () => {
        expect(toFilter(cond("surface", "null", { value: "abc" }), attributes)).toEqual(["==", "surface", null]);
        expect(toFilter(cond("surface", "in", { value: "5, 6", values: ["5", "6"] }), attributes)).toEqual(["||", ["==", "surface", 5], ["==", "surface", 6]]);
        expect(toFilter(cond("surface", "gte", { value: "1", to: "1 000" }), attributes)).toEqual([">=", "surface", 1]);
    });

    it("garde l’espace d’un motif au bord d’un joker", () => {
        const filter = ["*=", "nom", "Rue *"] as unknown as Filter;
        expect(toFilter(toFilterTree(filter, attributes), attributes)).toEqual(filter);
    });

    it("garde en texte un entier trop grand pour un nombre", () => {
        expect(toFilter(cond("surface", "eq", { value: "9007199254740993" }), attributes)).toEqual(["==", "surface", "9007199254740993"]);
        expect(toFilter(cond("surface", "between", { value: "1", to: "9007199254740993" }), attributes)).toEqual([
            "&&",
            [">=", "surface", 1],
            ["<=", "surface", "9007199254740993"],
        ]);
    });

    it("écrit un nombre en notation exponentielle", () => {
        expect(toFilter(cond("surface", "eq", { value: "1e-7" }), attributes)).toEqual(["==", "surface", 1e-7]);
    });

    it("écrit le 31/12/9999 d’un timestamp sans borne de fin, relu « égal à »", () => {
        const condition = cond("maj", "eq", { value: "9999-12-31" });
        const filter = toFilter(condition, attributes);
        expect(filter).toEqual([">=", "maj", "9999-12-31"]);
        expect(shape(toFilterTree(filter, attributes))).toEqual(shape(condition));
        expect(toFilterTree([">=", "creation", "9999-12-31"] as unknown as Filter, attributes)).toMatchObject({ operator: "gte" });
        expect(toFilterTree([">=", "maj", "2024-01-01"] as unknown as Filter, attributes)).toMatchObject({ operator: "gte" });
    });

    it("relit « différent de » le 31/12/9999 d’un timestamp, seul « NON » lu autour d’une comparaison", () => {
        const condition = cond("maj", "ne", { value: "9999-12-31" });
        const filter = toFilter(condition, attributes);
        expect(filter).toEqual(["!", [">=", "maj", "9999-12-31"]]);
        expect(shape(toFilterTree(filter, attributes))).toEqual(shape(condition));
        expect(toFilterTree(["!", [">=", "maj", "2024-01-01"]] as unknown as Filter, attributes)).toMatchObject({ kind: "readonly" });
        expect(toFilterTree(["!", [">=", "creation", "9999-12-31"]] as unknown as Filter, attributes)).toMatchObject({ kind: "readonly" });
    });

    it("garde telle quelle une liste de dates importée sur un timestamp", () => {
        const list = ["||", ["==", "maj", "2024-01-01"], ["==", "maj", "2024-01-02"]] as unknown as Filter;
        const tree = toFilterTree(list, attributes);
        expect(shape(tree)).toMatchObject({ operator: "in", values: ["2024-01-01", "2024-01-02"] });
        expect(toFilter(tree, attributes)).toEqual(list);
        const excluded = ["&&", ["!=", "maj", "2024-01-01"], ["!=", "maj", "2024-01-02"]] as unknown as Filter;
        expect(toFilter(toFilterTree(excluded, attributes), attributes)).toEqual(["!", list]);
        expect(filterErrors(tree, attributes)).toEqual([]);
    });

    it("relit l’échappement LIKE", () => {
        expect(shape(toFilterTree(["*=", "nom", "*S!.A!*!!*"], attributes))).toEqual(shape(cond("nom", "contains", { value: "S.A*!" })));
    });

    it("rend tel quel un filtre non affichable", () => {
        const filter = ["==", ["strToLowerCase", "nom"], "a"] as unknown as Filter;
        expect(toFilter(toFilterTree(filter, attributes), attributes)).toBe(filter);
    });

    it("produit des filtres valides pour tout arbre complet", () => {
        const tree = newGroup("||", [
            cond("nom", "in", { values: ["a"] }),
            newGroup("&&", [
                cond("maj", "between", { value: "2024-01-01", to: "2024-01-01" }),
                cond("creation", "between", { value: "2024-01-01", to: "2024-01-02" }),
            ]),
            newGroup("&&", [cond("actif", "ne", { value: "false" })]),
        ]);
        expect(isFilter(toFilter(tree, attributes))).toBe(true);
    });
});

describe("attributs et opérateurs", () => {
    it("retrouve le type d’un attribut sans casse", () => {
        expect(shape(toFilterTree(["&&", [">=", "MAJ", "2024-01-01"], ["<", "MAJ", "2024-01-02"]], attributes))).toEqual(
            shape(cond("MAJ", "eq", { value: "2024-01-01" }))
        );
    });

    it("propose les opérateurs selon le type", () => {
        expect(operatorsFor("text")).not.toContain("between");
        expect(operatorsFor("number")).not.toContain("contains");
        expect(operatorsFor("datetime")).not.toContain("in");
        expect(operatorsFor("datetime")).not.toContain("not_in");
        expect(operatorsFor("boolean")).toEqual(["eq", "ne", "null", "not_null"]);
        expect(operatorsFor("other")).toHaveLength(17);
    });

    it("repasse à « égal à » un opérateur devenu incompatible et garde la valeur", () => {
        const condition = cond("nom", "contains", { value: "12" });
        expect(setAttribute(condition, "surface", attributes)).toMatchObject({ attribute: "surface", operator: "eq", value: "12" });
        expect(setAttribute(condition, "forme", attributes)).toMatchObject({ operator: "contains" });
    });

    it("donne des identifiants neufs à une copie de groupe", () => {
        const group = newGroup("&&", [cond("nom", "eq", { value: "a" })]);
        const copy = duplicateNode(group);
        expect(copy.id).not.toBe(group.id);
        expect(copy.kind === "group" && copy.children[0].id).not.toBe(group.children[0].id);
    });
});

describe("filterErrors", () => {
    it.each<[string, FilterTree, unknown[]]>([
        ["condition sans attribut", newCondition(), [{ field: "attribute", code: "required" }]],
        ["valeur vide", cond("nom", "eq", { value: " " }), [{ field: "value", code: "required" }]],
        ["« est nul » sans valeur", cond("nom", "null"), []],
        ["nombre invalide", cond("surface", "eq", { value: "1 000" }), [{ field: "value", code: "number" }]],
        ["date invalide", cond("creation", "eq", { value: "2024-02-30x" }), [{ field: "value", code: "date" }]],
        ["« entre » inversé", cond("surface", "between", { value: "10", to: "9,5" }), [{ field: "to", code: "order" }]],
        ["« entre » numérique sur un type inconnu", cond("forme", "between", { value: "9", to: "10" }), []],
        ["booléen inconnu", cond("actif", "eq", { value: "1" }), [{ field: "value", code: "boolean" }]],
        ["« entre » sur date inversé", cond("creation", "between", { value: "2024-02-01", to: "2024-01-01" }), [{ field: "to", code: "order" }]],
        ["nombre en notation exponentielle", cond("surface", "eq", { value: "1e-7" }), []],
        ["« entre » sur un type inconnu, hors nombres", cond("forme", "between", { value: "9:00", to: "17:00" }), []],
        ["date impossible", cond("creation", "eq", { value: "2024-02-30" }), [{ field: "value", code: "date" }]],
        ["nombre non fini", cond("surface", "eq", { value: "1e309" }), [{ field: "value", code: "number" }]],
        ["liste vide", cond("nom", "in"), [{ field: "values", code: "required" }]],
        ["liste à valeur invalide", cond("surface", "not_in", { values: ["1", "x"] }), [{ field: "values", code: "number" }]],
        ["groupe vide", newGroup("&&"), [{ field: "group", code: "empty" }]],
        ["attribut absent de la table", cond("inconnu", "eq", { value: "a" }), [{ field: "attribute", code: "unknown", name: "inconnu" }]],
        ["attribut en majuscules", cond("NOM", "eq", { value: "a" }), []],
        ["filtre non affichable", { kind: "readonly", filter: ["==", "x", "y"] }, []],
    ])("%s", (_, tree, expected) => {
        expect(filterErrors(tree, attributes)).toMatchObject(expected);
        expect(filterErrors(tree, attributes)).toHaveLength(expected.length);
    });

    it("refuse la virgule décimale sur demande", () => {
        const tree = cond("surface", "gte", { value: "1,000" });
        expect(filterErrors(tree, attributes)).toEqual([]);
        expect(filterErrors(tree, attributes, false)).toMatchObject([{ field: "value", code: "number" }]);
    });

    it("ne contrôle pas l’attribut quand la table n’est pas lue", () => {
        expect(filterErrors(cond("inconnu", "eq", { value: "a" }))).toEqual([]);
        expect(filterErrors(toFilterTree(["<=x<=", "x", 9, 10] as unknown as Filter))).toEqual([]);
    });
});
