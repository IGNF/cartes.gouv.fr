import type BaseLayer from "ol/layer/Base";
import { useEffect } from "react";

import { useOlMap } from "./useOlMap";

export function OlLayer({ layer }: { layer: BaseLayer }) {
    const map = useOlMap();

    useEffect(() => {
        map.addLayer(layer);
        return () => {
            map.removeLayer(layer);
            // une couche remontée repasse au-dessus au lieu de garder son ancien rang : l’appelant ne pose pas de zIndex
            layer.setZIndex(0);
        };
    }, [map, layer]);

    return null;
}
