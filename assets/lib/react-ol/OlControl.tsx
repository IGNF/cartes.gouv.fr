import type Control from "ol/control/Control";
import { useEffect } from "react";

import { useOlMap } from "./useOlMap";

export function OlControl({ control }: { control: Control }) {
    const map = useOlMap();

    useEffect(() => {
        map.addControl(control);
        return () => {
            map.removeControl(control);
        };
    }, [map, control]);

    return null;
}
