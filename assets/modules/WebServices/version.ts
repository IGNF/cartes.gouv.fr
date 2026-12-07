import { appendParams } from "ol/uri";

import type { Service } from "@/@types/app";

/** Date du dernier événement de la configuration : change à chaque synchronisation, donc avec ce que montre la carte. */
export const serviceVersion = (service: Service): string | undefined => service.configuration.last_event?.date;

/**
 * URL des données d’un flux avec sa version : les réponses de l’Entrepôt restent 21 jours dans le cache du navigateur,
 * une URL nouvelle après chaque synchronisation montre l’état à jour. Accolades des gabarits gardées (`{z}`, `{TileMatrix}`).
 */
export const withVersion = (url: string, version: string | undefined): string => (version ? appendParams(url, { VERSION_DATE: version }) : url);
