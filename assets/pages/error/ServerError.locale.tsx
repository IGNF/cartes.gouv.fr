import { declareComponentKeys } from "../../i18n/i18n";
import { Translations } from "../../i18n/types";

const { i18n } = declareComponentKeys<
    | "unavailable_title"
    | "unavailable_lead"
    | "unavailable_text"
    | "unexpected_title"
    | "unexpected_lead"
    | "unexpected_text"
    | { K: "error_code"; P: { status: number }; R: string }
    | "home"
    | "contact"
>()("ServerError");
export type I18n = typeof i18n;

// textes des modèles de pages d’erreur du DSFR
export const ServerErrorFrTranslations: Translations<"fr">["ServerError"] = {
    unavailable_title: "Service indisponible",
    unavailable_lead: "Le service est temporairement inaccessible.",
    unavailable_text: "Nous mettons tout en œuvre pour rétablir le service dès que possible. Merci de votre compréhension.",
    unexpected_title: "Erreur inattendue",
    unexpected_lead: "Désolé, le service rencontre un problème, nous travaillons pour le résoudre le plus rapidement possible.",
    unexpected_text: "Essayez de rafraîchir la page ou bien réessayez plus tard. Si vous avez besoin d’une aide immédiate, merci de nous contacter.",
    error_code: ({ status }) => `Erreur ${status}`,
    home: "Page d’accueil",
    contact: "Nous écrire",
};

export const ServerErrorEnTranslations: Translations<"en">["ServerError"] = {
    unavailable_title: "Service unavailable",
    unavailable_lead: "The service is temporarily unavailable.",
    unavailable_text: "We are doing everything we can to restore the service as soon as possible. Thank you for your understanding.",
    unexpected_title: "Unexpected error",
    unexpected_lead: "Sorry, the service is experiencing a problem, we are working to fix it as quickly as possible.",
    unexpected_text: "Try refreshing the page or try again later. If you need immediate help, please contact us.",
    error_code: ({ status }) => `Error ${status}`,
    home: "Home page",
    contact: "Contact us",
};
