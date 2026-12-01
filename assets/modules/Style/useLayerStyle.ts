import type BaseLayer from "ol/layer/Base";
import { useEffect } from "react";

import type { CartesStyle, GeostylerStyle, GeostylerStyles, StyleFormat, StyleLayer } from "@/@types/app";
import { getFileExtension } from "@/utils";
import { findStyleFor, isStylableLayer } from "./matchStyle";
import { toOlStyle } from "./olStyle";

/** Texte et format d’une entrée de style. Rien sans entrée, sans texte ou sans URL : aucune lecture. */
async function readStyleEntry(entry: StyleLayer | GeostylerStyle | undefined, signal: AbortSignal): Promise<{ text: string; format: StyleFormat } | undefined> {
    if (!entry) return undefined;
    if ("style" in entry) return entry.style ? { text: entry.style, format: entry.format } : undefined;
    if (!entry.url) return undefined;

    const response = await fetch(entry.url, { cache: "no-store", signal });
    if (!response.ok) {
        throw new Error(`Le fichier de style a répondu ${response.status}`);
    }

    const extension = getFileExtension(entry.url);
    return { text: await response.text(), format: extension === "sld" || extension === "qml" ? extension : "mapbox" };
}

/**
 * Applique aux couches WFS et TMS leur entrée du style.
 * Sans style, sans entrée pour la couche ou sur un échec, la couche revient au style par défaut d’OpenLayers.
 */
export function useLayerStyle(layers: BaseLayer[], style: CartesStyle | GeostylerStyles | undefined): void {
    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        layers.filter(isStylableLayer).forEach((layer) => {
            readStyleEntry(findStyleFor(layer, style), signal)
                .then((entry) => entry && toOlStyle(entry.text, entry.format))
                .then(
                    (olStyle) => {
                        // un résultat arrivé après un changement de style ou de couches est ignoré
                        if (!signal.aborted) layer.setStyle(olStyle);
                    },
                    (error: unknown) => {
                        if (signal.aborted) return;
                        console.warn("Style non appliqué à la couche", layer.get("name"), error);
                        layer.setStyle(undefined);
                    }
                );
        });

        return () => controller.abort();
    }, [layers, style]);
}
