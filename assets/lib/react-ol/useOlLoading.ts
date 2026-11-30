import { useState } from "react";

import { useOlEvent } from "./useOlEvent";
import { useOlMap } from "./useOlMap";

/** `true` entre `loadstart` et `loadend` de la carte englobante. */
export function useOlLoading(): boolean {
    const map = useOlMap();
    const [loading, setLoading] = useState(false);

    useOlEvent(map, "loadstart", () => setLoading(true));
    useOlEvent(map, "loadend", () => setLoading(false));

    return loading;
}
