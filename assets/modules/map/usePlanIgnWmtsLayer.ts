import TileLayer from "ol/layer/Tile";
import WMTS, { optionsFromCapabilities } from "ol/source/WMTS";
import { useEffect } from "react";

import useCapabilities from "@/hooks/useCapabilities";
import { useConst } from "@/lib/react-ol";

import olDefaults from "@/data/ol-defaults.json";

const identifier = olDefaults.default_background_layer;

/** Rend la couche dès le premier rendu, sans source ; les capacités WMTS apportent la source et remplacent le titre. */
export default function usePlanIgnWmtsLayer(): TileLayer<WMTS> {
    // titré dès la création : sans titre, le LayerSwitcher affiche un identifiant numérique
    const layer = useConst(() => new TileLayer<WMTS>({ properties: { name: identifier, title: "Plan IGN" } }));
    const { data: capabilities } = useCapabilities();

    useEffect(() => {
        if (!capabilities) return;

        const wmtsOptions = optionsFromCapabilities(capabilities, { layer: identifier });
        if (!wmtsOptions) return;

        layer.setSource(new WMTS(wmtsOptions));

        const title = capabilities.Contents.Layer?.find((l) => l.Identifier === identifier)?.Title;
        if (title) {
            layer.set("title", title);
        }
    }, [capabilities, layer]);

    return layer;
}
