import { unByKey } from "ol/Observable";
import { type ListenerFunction, listen } from "ol/events";
import type { EventTargetLike } from "ol/events/Target";
import { useEffect, useEffectEvent } from "react";

/** S’abonne une fois à `type` sur `target` et appelle toujours le dernier `listener`. */
export function useOlEvent(target: EventTargetLike, type: string, listener: ListenerFunction): void {
    const onEvent = useEffectEvent(listener);

    useEffect(() => {
        const key = listen(target, type, (event) => onEvent(event));
        return () => unByKey(key);
    }, [target, type]);
}
