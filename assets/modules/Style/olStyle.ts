import type { MbStyle } from "geostyler-mapbox-parser";

import type { StyleFormat } from "@/@types/app";
import { getParserForFormat, olParser } from "./parsers";

/** Convertit le texte d’un fichier de style en style OpenLayers. Lève si le texte est illisible. */
export async function toOlStyle(text: string, format: StyleFormat) {
    const { output, errors } = await getParserForFormat(format).readStyle(format === "mapbox" ? (JSON.parse(text) as MbStyle) : text);
    if (!output) {
        throw new Error(`Style ${format} illisible`, { cause: errors });
    }

    const { output: olStyle, errors: writeErrors } = await olParser.writeStyle(output);
    if (!olStyle) {
        throw new Error(`Style ${format} non convertible en style OpenLayers`, { cause: writeErrors });
    }
    return olStyle;
}
