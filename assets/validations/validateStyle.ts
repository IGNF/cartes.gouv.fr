import MapboxStyleParser, { type MbStyle } from "geostyler-mapbox-parser";

import type { Service, StyleFormat } from "@/@types/app";
import { qgisParser, sldParser } from "@/modules/Style/parsers";
import { getLayerNames } from "@/modules/WebServices";

/** Premier problème d’un fichier de style : une clé de traduction, ou un texte brut venu de l’analyseur. */
export type StyleProblem =
    { ns: "SldStyleValidationErrors" | "mapboxStyleValidation" | "QmlStyleValidation"; key: string; params?: Record<string, unknown> } | { raw: string };

const sldProblem = (key: string, params?: Record<string, unknown>): StyleProblem => ({ ns: "SldStyleValidationErrors", key, params });
const mapboxProblem = (key: string, params?: Record<string, unknown>): StyleProblem => ({ ns: "mapboxStyleValidation", key, params });

export async function validateSldStyle(text: string): Promise<StyleProblem | undefined> {
    const { output, warnings, errors, unsupportedProperties } = await sldParser.readStyle(text);

    if (errors) {
        // une erreur de syntaxe XML arrive sous la forme d’un TypeError
        if (errors.some((error) => error instanceof TypeError)) return sldProblem("file_invalid");
        return sldProblem("geostyler_parse_error", { geostylerError: errors.map((error) => error.message).join(" ") });
    }
    if (unsupportedProperties) return { raw: JSON.stringify(unsupportedProperties) };
    if (warnings) return { raw: JSON.stringify(warnings) };

    if (output) {
        if (output.name === "") return sldProblem("field_name_invalid_or_unspecified");
        if (output.rules.length === 0) return sldProblem("no_style_declared");

        const rulesWithNoSymbolizers = output.rules.filter((rule) => rule.symbolizers.length === 0);
        if (rulesWithNoSymbolizers.length > 0) {
            return sldProblem("rules_with_no_symbolizers", { ruleNames: rulesWithNoSymbolizers.map((rule) => rule.name) });
        }
    }
    return undefined;
}

export async function validateQmlStyle(text: string): Promise<StyleProblem | undefined> {
    const { warnings, errors, unsupportedProperties } = await qgisParser.readStyle(text);

    if (errors) {
        if (errors.some((error) => error instanceof TypeError)) return { ns: "QmlStyleValidation", key: "xml_invalid" };
        return { raw: JSON.stringify(errors) };
    }
    if (unsupportedProperties) return { raw: JSON.stringify(unsupportedProperties) };
    if (warnings) return { raw: JSON.stringify(warnings) };
    return undefined;
}

/** `layerNames` : les couches du flux, auxquelles chaque `source-layer` doit appartenir. */
export async function validateMapboxStyle(text: string, layerNames: string[]): Promise<StyleProblem | undefined> {
    let mapboxStyle: MbStyle;
    try {
        mapboxStyle = JSON.parse(text) as MbStyle;
    } catch (error) {
        return { raw: (error as SyntaxError).message };
    }

    try {
        if (!("sources" in mapboxStyle)) return mapboxProblem("no_source");

        const sourceNames = Object.keys(mapboxStyle.sources);
        if (sourceNames.length !== 1) return mapboxProblem("only_one_source");
        const [sourceName] = sourceNames;

        // boucle indexée : un style sans `layers` garde le message d’erreur d’avant
        for (let i = 0; i < mapboxStyle.layers.length; ++i) {
            const layer = mapboxStyle.layers[i];
            if (!("source" in layer)) return mapboxProblem("source_is_missing");
            if (!("source-layer" in layer)) return mapboxProblem("source_layer_is_missing");

            // présence vérifiée ci-dessus ; un JSON ne peut pas contenir undefined
            const sourceLayer = layer["source-layer"] ?? "";
            if (layer.source !== sourceName) return mapboxProblem("incorrect_source", { layer: sourceLayer, source: sourceName });
            if (!layerNames.includes(sourceLayer)) return mapboxProblem("source_layer_not_matching", { layer: sourceLayer });
        }

        // analyseur neuf : le partagé garde le sprite du dernier style lu
        const { warnings, errors, unsupportedProperties } = await new MapboxStyleParser().readStyle(mapboxStyle);
        if (errors) return { raw: JSON.stringify(errors) };
        if (unsupportedProperties) return { raw: JSON.stringify(unsupportedProperties) };
        if (warnings) return { raw: JSON.stringify(warnings) };
    } catch (error) {
        // par exemple un style sans `layers`
        return { raw: (error as Error).message };
    }
    return undefined;
}

/** Lève pour un format inconnu, ou pour un flux dont les couches ne peuvent pas être nommées (Mapbox). */
export function validateStyle(text: string, format: StyleFormat, service: Service): Promise<StyleProblem | undefined> {
    switch (format) {
        case "sld":
            return validateSldStyle(text);
        case "qml":
            return validateQmlStyle(text);
        case "mapbox":
            return validateMapboxStyle(text, getLayerNames(service));
        default:
            throw new Error("Not implemented yet");
    }
}
