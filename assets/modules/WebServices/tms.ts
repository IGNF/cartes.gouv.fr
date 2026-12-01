import { XMLParser } from "fast-xml-parser";
import MVT from "ol/format/MVT";
import VectorTileLayer from "ol/layer/VectorTile";
import VectorTileSource from "ol/source/VectorTile";

import type { Service } from "@/@types/app";
import type { TMSResponse } from "@/@types/tms";
import { getAttribution } from "./attribution";

export function getTmsLayerNames(service: Service): string[] {
    return (service.tms_metadata?.vector_layers ?? []).map((layer) => layer.id);
}

export async function fetchTmsDocument(service: Service, signal?: AbortSignal): Promise<TMSResponse> {
    // sans métadonnées, les couches ne peuvent pas être construites : pas de lecture
    if (!service.tms_metadata) {
        throw new Error(`Metadata in service ${service._id} does not exist`);
    }

    const tmsUrl = (service.urls ?? []).find((descUrl) => descUrl.type === "TMS")?.url;
    if (!tmsUrl) {
        throw new Error(`TMS URL in service ${service._id} does not exist`);
    }

    const response = await fetch(tmsUrl, { signal });
    if (!response.ok) throw new Error(`Error fetching URL ${tmsUrl}.`);

    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "" });
    return parser.parse(await response.text()) as TMSResponse;
}

export function createTmsLayers(service: Service, document: TMSResponse): VectorTileLayer[] {
    const metadata = service.tms_metadata;
    if (!metadata) {
        throw new Error(`Metadata in service ${service._id} does not exist`);
    }

    const tileFormat = document.TileMap.TileFormat;

    return [
        new VectorTileLayer({
            minZoom: metadata.minzoom,
            maxZoom: metadata.maxzoom,
            declutter: true,
            source: new VectorTileSource({
                attributions: getAttribution(service),
                url: metadata.tiles?.[0],
                format: new MVT(),
                minZoom: metadata.minzoom,
                maxZoom: metadata.maxzoom,
                tileSize: [parseInt(tileFormat.width, 10), parseInt(tileFormat.height, 10)],
            }),
            properties: {
                title: document.TileMap.Title,
                description: metadata.description,
                name: metadata.name,
            },
        }),
    ];
}
