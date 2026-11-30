import type Map from "ol/Map";
import { createContext, useContext } from "react";

export const OlMapContext = createContext<Map | null>(null);

/** Rend la carte du `<OlMap>` englobant. */
export function useOlMap(): Map {
    const map = useContext(OlMapContext);
    if (map === null) {
        throw new Error("useOlMap doit être appelé dans un composant placé sous <OlMap>");
    }
    return map;
}
