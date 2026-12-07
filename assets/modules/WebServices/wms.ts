import type { Extent } from "ol/extent";
import WMSCapabilities from "ol/format/WMSCapabilities";
import TileLayer from "ol/layer/Tile";
import { transformExtent } from "ol/proj";
import TileWMS from "ol/source/TileWMS";

import type { Service } from "@/@types/app";
import { getRequestInfo } from "@/utils";
import { getAttribution } from "./attribution";
import { readDocument } from "./readDocument";
import { serviceVersion } from "./version";

import olDefaults from "@/data/ol-defaults.json";

// Champs lus dans le GetCapabilities WMS (OpenLayers ne type pas le résultat)
export type WmsCapabilities = {
    Capability: { Layer: { Layer: { Name?: string; Title?: string; Abstract?: string; EX_GeographicBoundingBox: Extent }[] } };
};

// lève si le flux n’a pas d’URL
const getWmsRequestInfo = (service: Service) => getRequestInfo((service.urls ?? [])[0].url);

export function getWmsLayerNames(service: Service): string[] {
    return [getWmsRequestInfo(service).layers];
}

export async function fetchWmsDocument(service: Service, signal?: AbortSignal): Promise<WmsCapabilities> {
    const requestInfo = getWmsRequestInfo(service);
    const url = `${requestInfo.base_url}?service=${requestInfo.service}&version=${requestInfo.version}&request=GetCapabilities`;
    return new WMSCapabilities().read(await readDocument(url, signal)) as WmsCapabilities;
}

export function createWmsLayers(service: Service, capabilities: WmsCapabilities): TileLayer<TileWMS>[] {
    const requestInfo = getWmsRequestInfo(service);

    const capsLayer = capabilities.Capability.Layer.Layer.find((layer) => layer.Name === requestInfo.layers);
    if (!capsLayer) {
        throw new Error(`Layer ${requestInfo.layers} not found in GetCapabilities`);
    }

    return [
        new TileLayer({
            source: new TileWMS({
                attributions: getAttribution(service),
                url: requestInfo.base_url,
                params: {
                    LAYERS: requestInfo.layers,
                    // images gardées 21 jours par le navigateur : une URL nouvelle après chaque synchronisation (voir `withVersion`)
                    VERSION_DATE: serviceVersion(service),
                },
            }),
            extent: transformExtent(capsLayer.EX_GeographicBoundingBox, "EPSG:4326", olDefaults.projection),
            properties: {
                name: capsLayer.Name,
                title: capsLayer.Title,
                description: capsLayer.Abstract,
            },
        }),
    ];
}
