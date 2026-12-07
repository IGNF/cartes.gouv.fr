import { XMLParser } from "fast-xml-parser";
import type { Feature } from "ol";
import GeoJSON from "ol/format/GeoJSON";
import VectorLayer from "ol/layer/Vector";
import { bbox as bboxStrategy } from "ol/loadingstrategy";
import { transformExtent } from "ol/proj";
import VectorSource from "ol/source/Vector";

import type { Service } from "@/@types/app";
import { getRequestInfo } from "@/utils";
import { getAttribution } from "./attribution";
import { readDocument } from "./readDocument";

import olDefaults from "@/data/ol-defaults.json";

export type WfsFeatureType = {
    Abstract: string;
    Name: string;
    Title: string;
    "ows:WGS84BoundingBox": {
        "ows:LowerCorner": string;
        "ows:UpperCorner": string;
    };
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "" });

export function getWfsLayerNames(service: Service): string[] {
    return (service.urls ?? []).map((endpointUrl) => getRequestInfo(endpointUrl.url).typeNames);
}

/** Lit les types d’objets du GetCapabilities. Sans URL : aucun type, aucune requête. */
export async function fetchWfsDocument(service: Service, signal?: AbortSignal): Promise<WfsFeatureType[]> {
    const url = service.urls?.[0]?.url;
    if (!url) return [];

    const requestInfo = getRequestInfo(url);
    const params = new URLSearchParams({ service: requestInfo.service, request: "GetCapabilities", version: requestInfo.version });
    const xml = await readDocument(`${requestInfo.base_url}?${params.toString()}`, signal);
    const parsed = parser.parse(xml) as { "wfs:WFS_Capabilities": { FeatureTypeList: { FeatureType?: WfsFeatureType | WfsFeatureType[] } } };
    // fast-xml-parser rend un objet pour une seule table, rien pour aucune
    return [parsed["wfs:WFS_Capabilities"]["FeatureTypeList"]["FeatureType"] ?? []].flat();
}

/** Une couche par table du flux présente dans les capacités. */
export function createWfsLayers(service: Service, featureTypes: WfsFeatureType[]): VectorLayer[] {
    const attributions = getAttribution(service);

    return (service.urls ?? []).flatMap((endpointUrl) => {
        const requestInfo = getRequestInfo(endpointUrl.url);
        const featureType = featureTypes.find((ft) => ft.Name === requestInfo.typeNames);
        if (!featureType) return [];

        const bbox = featureType["ows:WGS84BoundingBox"];
        const extent = [...bbox["ows:LowerCorner"].split(" "), ...bbox["ows:UpperCorner"].split(" ")].map(parseFloat);
        const format = new GeoJSON();

        const source = new VectorSource({
            format,
            attributions,
            loader: (ext, _, projection, success, failure) => {
                const proj = projection.getCode();
                const bboxParam = transformExtent(ext, proj, "EPSG:4326").join(",") + ",EPSG:4326";

                const url = `${requestInfo.base_url}?SERVICE=WFS&REQUEST=GetFeature&VERSION=${requestInfo.version}&typeNames=${featureType.Name}&outputFormat=application/json&srsname=${proj}&bbox=${bboxParam}`;
                // réponses gardées 21 jours par le navigateur : données toujours relues
                fetch(url, { cache: "no-store" })
                    .then((response) => {
                        if (!response.ok) {
                            throw new Error(response.statusText);
                        }
                        return response.json();
                    })
                    .then((response) => {
                        const features = format.readFeatures(response) as Feature[];
                        source.addFeatures(features);
                        success?.(features);
                    })
                    .catch(() => {
                        // l’emprise demandée, pas celle de la couche : elle sera redemandée
                        source.removeLoadedExtent(ext);
                        failure?.();
                    });
            },
            strategy: bboxStrategy,
        });

        return [
            new VectorLayer({
                source,
                extent: transformExtent(extent, "EPSG:4326", olDefaults.projection),
                properties: {
                    name: featureType.Name,
                    title: featureType.Title,
                    description: featureType.Abstract,
                },
            }),
        ];
    });
}
