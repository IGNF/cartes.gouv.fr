import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";

import { useTranslation } from "@/i18n";
import { ServiceReadError } from "@/modules/WebServices";

/** Explique pourquoi les couches d’un flux manquent sur la carte. Ne rend rien sans erreur. */
export default function ServiceMapAlert({ error }: { error: unknown }) {
    const { t } = useTranslation("ServiceMapAlert");

    if (error === undefined) return null;

    // la raison n’est donnée que si elle est connue
    const reason = error instanceof ServiceReadError ? (error.reason === "http" ? t("reason.http", { status: error.status }) : t("reason.network")) : undefined;

    return (
        <Alert severity="warning" small className={fr.cx("fr-mb-2w")} description={reason === undefined ? t("unavailable") : `${t("unavailable")} ${reason}`} />
    );
}
