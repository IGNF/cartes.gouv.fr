import { declareComponentKeys } from "i18nifty";

import { Translations } from "@/i18n/types";

const { i18n } = declareComponentKeys<"extent_layer_title" | "invalid_extent.title" | "invalid_extent.description">()("ExtentMap");

export type I18n = typeof i18n;

export const ExtentMapFrTranslations: Translations<"fr">["ExtentMap"] = {
    extent_layer_title: "Emprise",
    "invalid_extent.title": "Emprise invalide",
    "invalid_extent.description": "L’emprise de la donnée est invalide",
};

export const ExtentMapEnTranslations: Translations<"en">["ExtentMap"] = {
    extent_layer_title: "Extent",
    "invalid_extent.title": "Invalid extent",
    "invalid_extent.description": "The extent of this data is invalid",
};
