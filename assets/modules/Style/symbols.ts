import { type Expression, type FillSymbolizer, type LineSymbolizer, type MarkSymbolizer, type Symbolizer } from "geostyler-style";

export const DEFAULT_COLOR = "#000091";

/** types de symbole modifiables dans l’onglet « Symboles » */
export const SYMBOL_KINDS = ["Mark", "Line", "Fill"] as const;
export type SymbolKind = (typeof SYMBOL_KINDS)[number];
export type EditableSymbolizer = MarkSymbolizer | LineSymbolizer | FillSymbolizer;

export const isEditableSymbolizer = (symbolizer: Symbolizer): symbolizer is EditableSymbolizer => (SYMBOL_KINDS as readonly string[]).includes(symbolizer.kind);

export const MARK_SHAPES = ["circle", "square", "triangle", "star", "cross", "x"] as const;
export const LINE_CAPS = ["butt", "round", "square"] as const;

/** motifs de remplissage, posés en Mark `shape://<motif>` dans `graphicFill` */
export const PATTERNS = ["horline", "vertline", "slash", "backslash", "plus", "times", "dot"] as const;
export type Pattern = (typeof PATTERNS)[number] | "none" | "custom";

export const defaultSymbolizerOfKind = (kind: SymbolKind): EditableSymbolizer => {
    switch (kind) {
        case "Fill":
            return { kind, color: DEFAULT_COLOR };
        case "Line":
            return { kind, color: DEFAULT_COLOR, width: 2 };
        case "Mark":
            return { kind, wellKnownName: "circle", color: DEFAULT_COLOR, radius: 5 };
    }
};

// opacité de la couleur principale : celle de la forme et du fond, celle de la ligne entière
const MAIN_OPACITY = { Mark: "fillOpacity", Line: "opacity", Fill: "fillOpacity" } as const;

/** symbole par défaut du nouveau type, avec la couleur principale et son opacité */
export const changeKind = (symbolizer: EditableSymbolizer, kind: SymbolKind): EditableSymbolizer => {
    const next = defaultSymbolizerOfKind(kind);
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

/** décalage retiré quand les deux valeurs sont nulles ou vides */
export const toOffset = (x: number | undefined, y: number | undefined): [number, number] | undefined => (x || y ? [x ?? 0, y ?? 0] : undefined);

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

/** motif choisi ; la couleur et la taille du motif précédent sont gardées */
export const setPattern = (fill: FillSymbolizer, pattern: Exclude<Pattern, "custom">): FillSymbolizer => {
    if (pattern === "none") return setProperty(fill, "graphicFill", undefined);
    const current = fill.graphicFill?.kind === "Mark" ? fill.graphicFill : undefined;
    return {
        ...fill,
        graphicFill: {
            kind: "Mark",
            wellKnownName: `shape://${pattern}`,
            strokeColor: current?.strokeColor ?? DEFAULT_COLOR,
            ...(current?.strokeOpacity !== undefined && { strokeOpacity: current.strokeOpacity }),
            radius: current?.radius ?? 4,
        },
    };
};
