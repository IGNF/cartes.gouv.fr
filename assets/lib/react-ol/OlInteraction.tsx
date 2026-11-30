import type Interaction from "ol/interaction/Interaction";
import { useEffect } from "react";

import { useOlMap } from "./useOlMap";

export function OlInteraction({ interaction }: { interaction: Interaction }) {
    const map = useOlMap();

    useEffect(() => {
        map.addInteraction(interaction);
        return () => {
            map.removeInteraction(interaction);
        };
    }, [map, interaction]);

    return null;
}
