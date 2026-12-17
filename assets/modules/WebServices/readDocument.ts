/** Échec de lecture du document d’un flux : réponse en erreur (`status`) ou service injoignable. */
export class ServiceReadError extends Error {
    constructor(
        readonly reason: "http" | "network",
        readonly status?: number
    ) {
        super(reason === "http" ? `Service responded with status ${status}` : "Service unreachable");
        this.name = "ServiceReadError";
    }
}

/** Lit le texte du document d’un flux (GetCapabilities, TileMap). */
export async function readDocument(url: string, signal?: AbortSignal): Promise<string> {
    let response: Response;
    try {
        response = await fetch(url, { signal });
    } catch (error) {
        // une lecture annulée garde son erreur d’origine
        if (signal?.aborted) throw error;
        throw new ServiceReadError("network");
    }
    if (!response.ok) {
        throw new ServiceReadError("http", response.status);
    }

    return response.text();
}
