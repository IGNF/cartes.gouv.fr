import { appendParams } from "ol/uri";

import { OfferingTypeEnum, type Service, StoredDataTypeEnum } from "@/@types/app";

/** Version de ce que montre la carte : la pyramide d’un TMS (un changement de style le synchronise sans changer ses tuiles), sinon la dernière synchronisation. */
export const serviceVersion = (service: Service): string | undefined =>
    service.type === OfferingTypeEnum.WMTSTMS && service.configuration.pyramid?.type === StoredDataTypeEnum.ROK4PYRAMIDVECTOR
        ? service.configuration.pyramid._id
        : service.configuration.last_event?.date;

/** URL nouvelle à chaque version (cache navigateur de 21 jours), accolades des gabarits gardées. */
export const withVersion = (url: string, version: string | undefined): string => (version ? appendParams(url, { CACHE_VERSION: version }) : url);
