import { useAuthStore } from "../stores/AuthStore";

/** corps d'erreur de l'API interne (Problem Details, RFC 9457) */
export type ApiError = {
    status: number;
    title: string;
    detail?: string;
    type?: string;
    details?: unknown;
    violations?: { propertyPath: string; title: string; template?: string; parameters?: Record<string, string>; type?: string }[];
};

/** valeurs de `type` sur lesquelles le front branche (App\Exception\ApiErrorType côté Symfony) */
export const ApiErrorType = {
    ANONYMOUS: "/errors/anonymous",
} as const;

export async function apiFetch(
    url: RequestInfo | URL,
    config: Omit<RequestInit, "body"> = {},
    body: FormData | object | null = null,
    isFileUpload: boolean = false,
    isXMLHttpRequest: boolean = true
): Promise<Response> {
    const defaultHeaders: HeadersInit = { Accept: "application/json" };

    const fetchConfig: RequestInit = { ...config };

    if (isFileUpload) {
        // ne rien changer au FormData si c'est un envoi de fichier
        fetchConfig.body = body as FormData;
    } else {
        // convertir en chaîne JSON
        fetchConfig.body = body && typeof body === "object" ? JSON.stringify(body) : body;
    }

    // ajouter le header XMLHttpRequest si nécessaire/demandé
    if (isXMLHttpRequest) {
        defaultHeaders["X-Requested-With"] = "XMLHttpRequest";
    }

    // Headers accepte aussi un objet Headers ou une liste de paires, que la décomposition perdrait
    const headers = new Headers(defaultHeaders);
    new Headers(config.headers).forEach((value, key) => headers.set(key, value));
    fetchConfig.headers = headers;

    // NOTE : les erreurs réseau et les annulations (AbortError) sont propagées telles quelles, react-query les gère
    const response = await fetch(new Request(url, fetchConfig));

    // la fin de l’expiration est posée par reconnect() : une réponse OK d’une ressource publique ne prouve pas la reconnexion
    if (response.ok) {
        return response;
    }

    // corps non-JSON (page d'erreur proxy...) : erreur normalisée à partir du status HTTP
    const data = (await response.json().catch(() => null)) as Partial<ApiError> | null;

    // session expirée, jamais connecté ou jeton refusé aussi par Keycloak (pas un 401 relayé d'une API amont) : l'alerte ne s'affiche que si un utilisateur est connu
    if (response.status === 401 && data?.type === ApiErrorType.ANONYMOUS) {
        useAuthStore.getState().setSessionExpired(true);
    }

    // cause technique réservée aux développeurs, le message affiché reste court
    const diagnostic = (data?.details as { diagnostic?: unknown } | undefined)?.diagnostic;
    if (typeof diagnostic === "string") {
        console.error(diagnostic);
    }

    const apiError: ApiError = {
        ...data,
        status: typeof data?.status === "number" ? data.status : response.status,
        title: typeof data?.title === "string" ? data.title : response.statusText,
    };
    throw apiError;
}

export async function jsonFetch<T>(
    url: RequestInfo | URL,
    config: Omit<RequestInit, "body"> = {},
    body: FormData | object | null = null,
    isFileUpload: boolean = false,
    isXMLHttpRequest: boolean = true
): Promise<T> {
    const response = await apiFetch(url, config, body, isFileUpload, isXMLHttpRequest);
    return response.json().catch(() => ({})) as Promise<T>;
}
