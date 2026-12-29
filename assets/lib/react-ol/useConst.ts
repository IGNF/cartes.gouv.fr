import { useState } from "react";

/** Construit une instance et rend toujours la même. `init` ne fait que construire : React peut l’appeler deux fois et jeter un résultat. */
export function useConst<T>(init: () => T): T {
    // oxlint-disable-next-line react/hook-use-state
    const [value] = useState(init);
    return value;
}
