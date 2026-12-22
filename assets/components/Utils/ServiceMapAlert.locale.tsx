import { declareComponentKeys } from "i18nifty";

import { Translations } from "@/i18n/types";

const { i18n } = declareComponentKeys<"unavailable" | { K: "reason.http"; P: { status?: number }; R: string } | "reason.network">()("ServiceMapAlert");

export type I18n = typeof i18n;

export const ServiceMapAlertFrTranslations: Translations<"fr">["ServiceMapAlert"] = {
    unavailable: "Le flux ne peut pas être affiché sur la carte.",
    "reason.http": ({ status }) => `Le service a répondu par une erreur (code ${status}).`,
    "reason.network": "Le service n’a pas répondu.",
};

export const ServiceMapAlertEnTranslations: Translations<"en">["ServiceMapAlert"] = {
    unavailable: "The service cannot be displayed on the map.",
    "reason.http": ({ status }) => `The service responded with an error (code ${status}).`,
    "reason.network": "The service did not respond.",
};
