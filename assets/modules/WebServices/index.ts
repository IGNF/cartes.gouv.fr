import type Layer from "ol/layer/Layer";
import { useEffect, useState } from "react";

import { OfferingTypeEnum, StoredDataTypeEnum, type Service } from "@/@types/app";
import { createTmsLayers, fetchTmsDocument, getTmsLayerNames } from "./tms";
import { createWfsLayers, fetchWfsDocument, getWfsLayerNames } from "./wfs";
import { createWmsLayers, fetchWmsDocument, getWmsLayerNames } from "./wms";
import { serviceVersion } from "./version";
import { createWmtsLayers, fetchWmtsDocument, getWmtsLayerNames } from "./wmts";

type ServiceKind = {
    getLayerNames: (service: Service) => string[];
    getLayers: (service: Service, signal?: AbortSignal) => Promise<Layer[]>;
};

const readThenCreate =
    <D>(fetchDocument: (service: Service, signal?: AbortSignal) => Promise<D>, createLayers: (service: Service, document: D) => Layer[]) =>
    async (service: Service, signal?: AbortSignal) => {
        const layers = createLayers(service, await fetchDocument(service, signal));
        // un flux sans couche à dessiner est un échec, pour qu’il soit signalé
        if (layers.length === 0) throw new Error(`Le document du flux ${service._id} ne décrit aucune de ses couches`);
        return layers;
    };

const wfs: ServiceKind = { getLayerNames: getWfsLayerNames, getLayers: readThenCreate(fetchWfsDocument, createWfsLayers) };
const wms: ServiceKind = { getLayerNames: getWmsLayerNames, getLayers: readThenCreate(fetchWmsDocument, createWmsLayers) };
const wmts: ServiceKind = { getLayerNames: getWmtsLayerNames, getLayers: readThenCreate(fetchWmtsDocument, createWmtsLayers) };
const tms: ServiceKind = { getLayerNames: getTmsLayerNames, getLayers: readThenCreate(fetchTmsDocument, createTmsLayers) };

function getServiceKind(service: Service): ServiceKind {
    switch (service.type) {
        case OfferingTypeEnum.WFS:
            return wfs;
        case OfferingTypeEnum.WMSVECTOR:
        case OfferingTypeEnum.WMSRASTER:
            return wms;
        case OfferingTypeEnum.WMTSTMS:
            if (service.configuration.pyramid?.type === StoredDataTypeEnum.ROK4PYRAMIDRASTER) return wmts;
            if (service.configuration.pyramid?.type === StoredDataTypeEnum.ROK4PYRAMIDVECTOR) return tms;
    }
    throw new Error(`L’affichage du flux du type ${service.type} n’est pas encore implémenté`);
}

/** Lève pour un type de flux non pris en charge, ou un WMS sans URL. */
export function getLayerNames(service: Service): string[] {
    return getServiceKind(service).getLayerNames(service);
}

/** Lit le document du flux puis construit ses couches. Tout échec est une promesse rejetée, y compris un flux sans aucune couche. */
export async function getServiceLayers(service: Service, signal?: AbortSignal): Promise<Layer[]> {
    return getServiceKind(service).getLayers(service, signal);
}

const NO_LAYERS: Layer[] = [];

// tout ce dont les couches sont faites : un flux qui ne change que de styles garde les siennes
const getLayersKey = (service: Service) =>
    JSON.stringify([
        service._id,
        service.type,
        service.urls,
        service.layer_name,
        service.tms_metadata,
        service.configuration.pyramid?.type,
        "attribution" in service.configuration ? service.configuration.attribution : undefined,
        // nouvelle synchronisation : couches reconstruites avec de nouvelles URL ; pas pour un TMS, dont un changement de style synchronise sans changer les tuiles
        service.type === OfferingTypeEnum.WMTSTMS && service.configuration.pyramid?.type === StoredDataTypeEnum.ROK4PYRAMIDVECTOR
            ? undefined
            : serviceVersion(service),
    ]);

/** `layers` reste vide tant que la lecture du flux n’a pas abouti, ou si elle échoue. Un flux qui ne change que de styles garde ses couches. */
export function useServiceLayers(service: Service, { enabled = true }: { enabled?: boolean } = {}): { layers: Layer[]; error: unknown } {
    const [state, setState] = useState<{ serviceId: string; layers: Layer[]; error?: unknown }>();
    // le flux lu n’est remplacé que si ses couches doivent être reconstruites
    const [readService, setReadService] = useState(service);
    if (getLayersKey(readService) !== getLayersKey(service)) setReadService(service);

    useEffect(() => {
        if (!enabled) return;

        const controller = new AbortController();
        getServiceLayers(readService, controller.signal).then(
            (layers) => {
                if (!controller.signal.aborted) setState({ serviceId: readService._id, layers });
            },
            (error: unknown) => {
                if (!controller.signal.aborted) setState({ serviceId: readService._id, layers: NO_LAYERS, error });
            }
        );

        return () => controller.abort();
    }, [readService, enabled]);

    // les couches d’un autre flux ne sont jamais rendues
    const current = enabled && state?.serviceId === service._id ? state : undefined;
    return { layers: current?.layers ?? NO_LAYERS, error: current?.error };
}

export { ServiceReadError } from "./readDocument";
