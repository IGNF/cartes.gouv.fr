import MapboxStyleParser from "geostyler-mapbox-parser";
import OlStyleParser from "geostyler-openlayers-parser";
import QGISStyleParser from "geostyler-qgis-parser";
import SldStyleParser from "geostyler-sld-parser";
import type { StyleParser } from "geostyler-style";

import { StyleFormatEnum, type StyleFormat } from "@/@types/app";

export const sldParser = new SldStyleParser({
    builderOptions: {
        format: true,
    },
    locale: "fr",
    sldVersion: "1.0.0",
    // sans lui, le décalage d’un point ou d’une icône (Displacement) est jeté en 1.0.0
    sldEnvironment: "GeoServer",
});
sldParser.title = "SLD 1.0.0";

export const qgisParser = new QGISStyleParser();
qgisParser.title = "QML (QGIS)";

export const mbParser = new MapboxStyleParser({
    pretty: true,
});

export const olParser = new OlStyleParser();

export function getParserForFormat(format: StyleFormat): StyleParser {
    switch (format) {
        case StyleFormatEnum.Mapbox:
            return mbParser;
        case StyleFormatEnum.SLD:
            return sldParser;
        case StyleFormatEnum.QML:
            return qgisParser;
        default:
            throw new Error(`No parser available for format: ${String(format)}`);
    }
}

export function getParserForExtension(extension: string | undefined): StyleParser {
    switch (extension?.toLowerCase()) {
        case "sld":
            return sldParser;
        case "json":
            return mbParser;
        case "qml":
            return qgisParser;
        default:
            throw new Error(`No parser available for extension: ${extension}`);
    }
}

export function getParsersForExtensions(fileExtensions: string[] = ["sld"]): StyleParser[] {
    return fileExtensions.map((ext) => getParserForExtension(ext));
}
