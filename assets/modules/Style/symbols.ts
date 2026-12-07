import {
    type Expression,
    type FillSymbolizer,
    type IconSymbolizer,
    type LineSymbolizer,
    type MarkSymbolizer,
    type Symbolizer,
    type TextSymbolizer,
} from "geostyler-style";

export const DEFAULT_COLOR = "#000091";

/** types de symbole modifiables dans l’onglet « Symboles » */
export const SYMBOL_KINDS = ["Mark", "Line", "Fill", "Icon", "Text"] as const;
export type SymbolKind = (typeof SYMBOL_KINDS)[number];
export type EditableSymbolizer = MarkSymbolizer | LineSymbolizer | FillSymbolizer | IconSymbolizer | TextSymbolizer;

/** type d’un attribut de table, pour l’affichage */
export type AttributeKind = "text" | "number" | "date" | "boolean" | "other";
/** attributs d’une table proposés dans les libellés, par nom */
export type TableAttributes = Readonly<Record<string, AttributeKind>>;

/** type de symbole d’une géométrie de table */
export type GeometryKind = "Mark" | "Line" | "Fill";

/** table du style : type de géométrie et attributs, pour le symbole par défaut */
export type SymbolContext = { geometryKind?: GeometryKind; attributes?: TableAttributes };

// une icône en sprite ou calculée n’a pas d’URL à modifier
export const isEditableSymbolizer = (symbolizer: Symbolizer): symbolizer is EditableSymbolizer =>
    (SYMBOL_KINDS as readonly string[]).includes(symbolizer.kind) && (symbolizer.kind !== "Icon" || typeof symbolizer.image === "string");

export const MARK_SHAPES = ["circle", "square", "triangle", "star", "cross", "x"] as const;
export const LINE_CAPS = ["butt", "round", "square"] as const;

/** polices installées sur l’Entrepôt (passe du 07/12/2026) ; GeoServer remplace une autre police par un serif */
export const TEXT_FONTS = ["Arial", "DejaVu Sans", "DejaVu Serif"] as const;
export const TEXT_PLACEMENTS = ["line", "point"] as const;

/** motifs de remplissage, posés en Mark `shape://<motif>` dans `graphicFill` */
export const PATTERNS = ["horline", "vertline", "slash", "backslash", "plus", "times", "dot"] as const;
export type Pattern = (typeof PATTERNS)[number] | "none" | "custom";

// premier attribut texte, sinon le premier ; les attributs sont triés par nom
const defaultLabel = (attributes: TableAttributes = {}) => {
    const names = Object.keys(attributes);
    const name = names.find((key) => attributes[key] === "text") ?? names[0];
    return name === undefined ? "" : `{{${name}}}`;
};

export const defaultSymbolizerOfKind = (kind: SymbolKind, { geometryKind, attributes }: SymbolContext = {}): EditableSymbolizer => {
    switch (kind) {
        case "Text":
            return {
                kind,
                label: defaultLabel(attributes),
                font: [TEXT_FONTS[0]],
                size: 12,
                color: DEFAULT_COLOR,
                ...(geometryKind === "Line" && { placement: "line" as const }),
            };
        case "Icon":
            return { kind, image: "", size: 24 };
        case "Fill":
            return { kind, color: DEFAULT_COLOR };
        case "Line":
            return { kind, color: DEFAULT_COLOR, width: 2 };
        case "Mark":
            return { kind, wellKnownName: "circle", color: DEFAULT_COLOR, radius: 5 };
    }
};

// opacité de la couleur principale : celle de la forme et du fond, celle de la ligne entière
const MAIN_OPACITY = { Mark: "fillOpacity", Line: "opacity", Fill: "fillOpacity", Text: "opacity" } as const;

/** symbole par défaut du nouveau type, avec la couleur principale et son opacité */
export const changeKind = (symbolizer: EditableSymbolizer, kind: SymbolKind, context?: SymbolContext): EditableSymbolizer => {
    const next = defaultSymbolizerOfKind(kind, context);
    // une icône n’a pas de couleur : son opacité est celle de l’image
    if (kind === "Icon" || symbolizer.kind === "Icon") return next;
    const opacity = (symbolizer as unknown as Record<string, unknown>)[MAIN_OPACITY[symbolizer.kind]];
    return {
        ...next,
        ...(typeof symbolizer.color === "string" && { color: symbolizer.color }),
        ...(opacity !== undefined && { [MAIN_OPACITY[kind]]: opacity }),
    } as EditableSymbolizer;
};

/** propriété posée, ou retirée si la valeur est vide */
export const setProperty = <T extends object, K extends keyof T>(object: T, key: K, value: T[K] | undefined): T => {
    const next = { ...object };
    if (value === undefined) delete next[key];
    else next[key] = value;
    return next;
};

// shortcut: une expression geostyler (valeur lue d’un attribut) s’affiche vide et est remplacée à la saisie, à revoir si un fichier importé en contient
export const numberValue = (value: Expression<number> | undefined): number | undefined => (typeof value === "number" ? value : undefined);
export const stringValue = <T extends string>(value: Expression<T> | undefined): T | undefined => (typeof value === "string" ? (value as T) : undefined);

/** taille affichée (diamètre) ↔ rayon du symbole */
export const radiusToSize = (radius: Expression<number> | undefined) => {
    const value = numberValue(radius);
    return value === undefined ? undefined : value * 2;
};
export const sizeToRadius = (size: number | undefined) => (size === undefined ? undefined : size / 2);

/** valeur du sélecteur de couleur : « #rrggbbaa » pour une couleur hexadécimale */
export const toColorValue = (color: string, opacity = 1): string =>
    /^#[0-9a-f]{6}$/i.test(color)
        ? color +
          Math.round(opacity * 255)
              .toString(16)
              .padStart(2, "0")
        : color;

/** couleur « #rrggbb » et opacité (vide à 100 %) d’une valeur hexadécimale du sélecteur */
export const fromColorValue = (hex: string): { color: string; opacity?: number } => {
    const alpha = hex.length === 9 ? Math.round((parseInt(hex.slice(7), 16) / 255) * 100) / 100 : 1;
    return { color: hex.slice(0, 7), opacity: alpha === 1 ? undefined : alpha };
};

/** paires tiret / espace d’un `dasharray` ; une liste impaire est complétée par un espace égal à sa dernière valeur */
export const toDashPairs = (dasharray: Expression<number>[] | undefined): [number, number][] => {
    const values = (dasharray ?? []).map((value) => numberValue(value) ?? 0);
    if (values.length % 2) values.push(values[values.length - 1]);
    return values.flatMap((value, i) => (i % 2 ? [] : [[value, values[i + 1]] as [number, number]]));
};
export const fromDashPairs = (pairs: [number, number][]): number[] | undefined => (pairs.length ? pairs.flat() : undefined);

export const getPattern = (fill: FillSymbolizer): Pattern => {
    const graphic = fill.graphicFill;
    if (!graphic) return "none";
    return (graphic.kind === "Mark" && PATTERNS.find((pattern) => graphic.wellKnownName === `shape://${pattern}`)) || "custom";
};

/** motif choisi ; la couleur et la taille du motif précédent sont gardées, la couleur du fond est retirée */
export const setPattern = (fill: FillSymbolizer, pattern: Exclude<Pattern, "custom">): FillSymbolizer => {
    if (pattern === "none") return setProperty(fill, "graphicFill", undefined);
    const current = fill.graphicFill?.kind === "Mark" ? fill.graphicFill : undefined;
    // GeoServer ne dessine pas la couleur d’un fond qui a un motif
    const { color: _color, fillOpacity: _fillOpacity, ...rest } = fill;
    return {
        ...rest,
        graphicFill: {
            kind: "Mark",
            wellKnownName: `shape://${pattern}`,
            strokeColor: current?.strokeColor ?? DEFAULT_COLOR,
            ...(current?.strokeOpacity !== undefined && { strokeOpacity: current.strokeOpacity }),
            radius: current?.radius ?? 4,
        },
    };
};

// --- texte ---

const TEMPLATE_ATTRIBUTE = /\{\{(.*?)\}\}/g;

/** attributs d’un libellé `{{nom}}` absents de la table, sans tenir compte de la casse (l’écriture SLD passe les noms en minuscules) */
export const unknownAttributes = (label: string, attributes: TableAttributes): string[] => {
    const known = new Set(Object.keys(attributes).map((name) => name.toLowerCase()));
    return [...new Set([...label.matchAll(TEMPLATE_ATTRIBUTE)].map((match) => match[1]))].filter((name) => !known.has(name.toLowerCase()));
};

/** libellé d’une seule ligne */
export const singleLine = (label: string) => label.replace(/[\r\n]+/g, " ");

/** copie pour l’aperçu : `{{nom}}` est montré « nom » (l’objet d’exemple de geostyler n’a pas les attributs de la table) ; une icône d’URL incomplète n’est pas chargée à chaque frappe */
export const previewSymbolizers = (symbolizers: Symbolizer[]): Symbolizer[] =>
    symbolizers.flatMap((symbolizer) => {
        if (symbolizer.kind === "Text" && typeof symbolizer.label === "string")
            return [{ ...symbolizer, label: symbolizer.label.replace(TEMPLATE_ATTRIBUTE, "$1") }];
        if (symbolizer.kind === "Icon" && typeof symbolizer.image === "string" && !hasIconFormat(symbolizer.image)) return [];
        return [symbolizer];
    });

/** placement affiché : sans `LabelPlacement`, GeoServer place le libellé comme un point */
export const textPlacement = (symbolizer: TextSymbolizer): (typeof TEXT_PLACEMENTS)[number] => (symbolizer.placement === "line" ? "line" : "point");

/** décalage affiché en pixels, vertical positif vers le haut (geostyler compte y vers le bas) */
export const textOffset = (symbolizer: TextSymbolizer, axis: "x" | "y"): number | undefined => {
    const value = numberValue(symbolizer.offset?.[axis === "x" ? 0 : 1]);
    return value === undefined ? undefined : axis === "x" ? value : 0 - value || 0;
};

/** décalage posé ; « point » posé si aucun placement, sinon le parseur n’écrit pas un décalage seul */
export const setTextOffset = (symbolizer: TextSymbolizer, axis: "x" | "y", value: number | undefined): TextSymbolizer => {
    const x = axis === "x" ? value : textOffset(symbolizer, "x");
    const y = axis === "y" ? value : textOffset(symbolizer, "y");
    // aucun décalage : retiré, un champ vidé ne laisse pas un 0 dans l’autre
    if (!x && !y) return setProperty(symbolizer, "offset", undefined);
    return { ...symbolizer, offset: [x ?? 0, 0 - (y ?? 0) || 0], placement: symbolizer.placement ?? "point" };
};

/** épaisseur de bordure ; posée sans couleur, la bordure devient blanche : un `Halo` sans `Fill` est dessiné en blanc opaque */
export const setHaloWidth = (symbolizer: TextSymbolizer, width: number | undefined): TextSymbolizer => {
    const next = setProperty(symbolizer, "haloWidth", width);
    return width !== undefined && next.haloColor === undefined ? { ...next, haloColor: "#ffffff" } : next;
};

// --- icône ---

/** extensions dont `geostyler-sld-parser` déduit le `Format` : texte après le dernier point, casse comprise */
const ICON_EXTENSIONS = new Set(["png", "jpeg", "jpg", "gif", "svg"]);

// sans `Format`, GeoServer ne dessine plus aucune table de la couche (passe du 07/12/2026)
export const hasIconFormat = (url: string) => ICON_EXTENSIONS.has(url.split(".").pop() ?? "");

/** GeoServer de l’Entrepôt ne charge que les images de data.geopf.fr (passe du 07/12/2026) */
export const isGeopfUrl = (url: string) => url.startsWith("https://data.geopf.fr/");

/** opacité affichée en pourcentage entier */
export const toPercent = (opacity: Expression<number> | undefined) => Math.round((numberValue(opacity) ?? 1) * 100);
export const fromPercent = (percent: number | undefined) => (percent === undefined || percent === 100 ? undefined : percent / 100);

// --- erreurs bloquantes de la règle ---

export type SymbolError =
    | { index: number; field: "image"; code: "required" | "format" }
    | { index: number; field: "label"; code: "required" }
    | { index: number; field: "label"; code: "unknown_attributes"; names: string[] };

/** erreurs qui empêchent d’appliquer la règle ; les attributs inconnus seulement si la liste de la table est connue */
export const symbolErrors = (symbolizers: Symbolizer[], attributes?: TableAttributes): SymbolError[] =>
    symbolizers.flatMap((symbolizer, index): SymbolError[] => {
        if (symbolizer.kind === "Icon" && typeof symbolizer.image === "string") {
            if (!symbolizer.image) return [{ index, field: "image", code: "required" }];
            return hasIconFormat(symbolizer.image) ? [] : [{ index, field: "image", code: "format" }];
        }
        // libellé calculé importé : gardé tel quel
        if (symbolizer.kind === "Text" && typeof symbolizer.label !== "object") {
            if (!symbolizer.label?.trim()) return [{ index, field: "label", code: "required" }];
            const names = attributes && Object.keys(attributes).length ? unknownAttributes(symbolizer.label, attributes) : [];
            return names.length ? [{ index, field: "label", code: "unknown_attributes", names }] : [];
        }
        return [];
    });
