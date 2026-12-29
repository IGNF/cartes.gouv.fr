import Map from "ol/Map";
import View, { type ViewOptions } from "ol/View";
import { type ReactNode, useLayoutEffect, useRef } from "react";

import { useConst } from "./useConst";
import { OlMapContext } from "./useOlMap";

export type OlMapProps = {
    /** Lues au montage seulement, comme `defaultControls` et `defaultInteractions`. */
    view?: ViewOptions;
    defaultControls?: boolean;
    defaultInteractions?: boolean;
    className?: string;
    children?: ReactNode;
};

export function OlMap({ view, defaultControls = true, defaultInteractions = true, className, children }: OlMapProps) {
    const map = useConst(
        () =>
            new Map({
                view: new View(view),
                controls: defaultControls ? undefined : [],
                interactions: defaultInteractions ? undefined : [],
            })
    );
    const targetRef = useRef<HTMLDivElement>(null);

    // avant les effets des enfants : un cadrage fait par un enfant voit la taille réelle de la carte
    useLayoutEffect(() => {
        map.setTarget(targetRef.current ?? undefined);
        return () => map.setTarget(undefined);
    }, [map]);

    return (
        <OlMapContext value={map}>
            <div ref={targetRef} className={className} />
            {children}
        </OlMapContext>
    );
}
