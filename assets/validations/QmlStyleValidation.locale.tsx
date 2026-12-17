import { declareComponentKeys } from "i18nifty";

import { Translations } from "@/i18n/types";

const { i18n } = declareComponentKeys<"xml_invalid">()("QmlStyleValidation");

export type I18n = typeof i18n;

export const QmlStyleValidationFrTranslations: Translations<"fr">["QmlStyleValidation"] = {
    xml_invalid: "Ce fichier n’est pas un fichier de style valide. Erreur de syntaxe XML.",
};

export const QmlStyleValidationEnTranslations: Translations<"en">["QmlStyleValidation"] = {
    xml_invalid: "This file is not a valid style file. XML syntax error.",
};
