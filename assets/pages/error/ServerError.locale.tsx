import { fr } from "@codegouvfr/react-dsfr";
import { ReactNode } from "react";

import { declareComponentKeys } from "../../i18n/i18n";
import { Translations } from "../../i18n/types";

const { i18n } = declareComponentKeys<
    | "unavailable_title"
    | { K: "unavailable_description"; R: ReactNode }
    | "unexpected_title"
    | { K: "unexpected_description"; R: ReactNode }
    | { K: "error_code"; P: { status: number }; R: string }
    | "home"
    | "contact"
>()("ServerError");
export type I18n = typeof i18n;

// textes des modèles de pages d’erreur du DSFR
export const ServerErrorFrTranslations: Translations<"fr">["ServerError"] = {
    unavailable_title: "Service indisponible",
    unavailable_description: (
        <>
            <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>Le service est temporairement inaccessible.</p>
            <p className={fr.cx("fr-text--lead", "fr-mb-5w")}>
                Nous mettons tout en œuvre pour rétablir le service dès que possible. Merci de votre compréhension.
            </p>
        </>
    ),
    unexpected_title: "Erreur inattendue",
    unexpected_description: (
        <>
            <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>
                Désolé, le service rencontre un problème, nous travaillons pour le résoudre le plus rapidement possible.
            </p>
            <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>
                Essayez de rafraîchir la page ou bien réessayez plus tard. Si vous avez besoin d’une aide immédiate, merci de nous contacter.
            </p>
        </>
    ),
    error_code: ({ status }) => `Erreur ${status}`,
    home: "Page d’accueil",
    contact: "Nous écrire",
};

export const ServerErrorEnTranslations: Translations<"en">["ServerError"] = {
    unavailable_title: "Service unavailable",
    unavailable_description: (
        <>
            <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>The service is temporarily unavailable.</p>
            <p className={fr.cx("fr-text--lead", "fr-mb-5w")}>
                We are doing everything we can to restore the service as soon as possible. Thank you for your understanding.
            </p>
        </>
    ),
    unexpected_title: "Unexpected error",
    unexpected_description: (
        <>
            <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>Sorry, the service is experiencing a problem, we are working to fix it as quickly as possible.</p>
            <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>Try refreshing the page or try again later. If you need immediate help, please contact us.</p>
        </>
    ),
    error_code: ({ status }) => `Error ${status}`,
    home: "Home page",
    contact: "Contact us",
};
