import WMTSCapabilities from "ol/format/WMTSCapabilities";
import TileLayer from "ol/layer/Tile";
import WMTS, { optionsFromCapabilities } from "ol/source/WMTS";

import type { Service } from "@/@types/app";
import type { Capabilities } from "@/@types/ol";
import { getRequestInfo } from "@/utils";
import { getAttribution } from "./attribution";

export function getWmtsLayerNames(service: Service): string[] {
    return [service.layer_name];
}

export async function fetchWmtsDocument(service: Service, signal?: AbortSignal): Promise<Capabilities> {
    // On ne conserve que l'URL du WMTS
    const wmtsUrl = (service.urls ?? []).find((descUrl) => descUrl.type === "WMTS")?.url;
    if (wmtsUrl === undefined) {
        throw new Error("L'URL du flux WMTS n'a pas été trouvée");
    }

    const requestInfo = getRequestInfo(wmtsUrl);
    const params = new URLSearchParams({ service: requestInfo.service, request: "GetCapabilities", version: requestInfo.version });
    const response = await fetch(`${requestInfo.base_url}?${params.toString()}`, { signal });
    if (!response.ok) {
        throw new Error("GetCapabilities failed");
    }

    return new WMTSCapabilities().read(await response.text()) as Capabilities;
}

/** Aucune couche si les capacités ne décrivent pas celle du flux. */
export function createWmtsLayers(service: Service, capabilities: Capabilities): TileLayer<WMTS>[] {
    const wmtsOptions = optionsFromCapabilities(capabilities, { layer: service.layer_name });
    if (!wmtsOptions) return [];

    const capsLayer = capabilities.Contents.Layer?.find((layer) => layer.Identifier === service.layer_name);

    return [
        new TileLayer({
            source: new WMTS({ ...wmtsOptions, attributions: getAttribution(service) }),
            properties: capsLayer ? { name: capsLayer.Identifier ?? null, title: capsLayer.Title ?? null, description: capsLayer.Abstract ?? null } : undefined,
        }),
    ];
}
