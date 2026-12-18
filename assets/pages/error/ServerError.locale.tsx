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
    | "retry"
    | "home"
    | "contact"
>()("ServerError");
export type I18n = typeof i18n;

// textes des modèles de pages d’erreur du DSFR
export const ServerErrorFrTranslations: Translations<"fr">["ServerError"] = {
    unavailable_title: "Service indisponible",
    unavailable_lead: "Le service rencontre un problème, nous travaillons pour le résoudre le plus rapidement possible.",
    unavailable_text: "Merci de réessayer plus tard, vous serez bientôt en mesure de réutiliser le service.",
    unexpected_title: "Erreur inattendue",
    unexpected_lead: "Désolé, le service rencontre un problème, nous travaillons pour le résoudre le plus rapidement possible.",
    unexpected_text: "Essayez de rafraîchir la page ou bien réessayez plus tard. Si vous avez besoin d’une aide immédiate, merci de nous contacter.",
    error_code: ({ status }) => `Erreur ${status}`,
    retry: "Réessayer",
    home: "Page d’accueil",
    contact: "Nous écrire",
};

export const ServerErrorEnTranslations: Translations<"en">["ServerError"] = {
    unavailable_title: "Service unavailable",
    unavailable_lead: "The service is experiencing a problem, we are working to fix it as quickly as possible.",
    unavailable_text: "Please try again later, you will soon be able to use the service again.",
    unexpected_title: "Unexpected error",
    unexpected_lead: "Sorry, the service is experiencing a problem, we are working to fix it as quickly as possible.",
    unexpected_text: "Try refreshing the page or try again later. If you need immediate help, please contact us.",
    error_code: ({ status }) => `Error ${status}`,
    retry: "Try again",
    home: "Home page",
    contact: "Contact us",
};
