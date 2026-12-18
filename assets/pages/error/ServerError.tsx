import { fr } from "@codegouvfr/react-dsfr";
import ButtonsGroup, { ButtonsGroupProps } from "@codegouvfr/react-dsfr/ButtonsGroup";
import { useSeoMeta } from "@unhead/react";
import { FC } from "react";

import Main from "@/components/Layout/Main";
import { useTranslation } from "@/i18n";
import { externalUrls } from "@/router/externalUrls";
import ErrorIllustration from "./ErrorIllustration";

interface ServerErrorProps {
    status: number;
}

// erreur rendue par Symfony (page entière) : la 404 a sa propre page
const ServerError: FC<ServerErrorProps> = ({ status }) => {
    const { t } = useTranslation("ServerError");
    useSeoMeta({ robots: "noindex" }, { tagPriority: "high" });

    const kind = status === 503 ? "unavailable" : "unexpected";
    const buttons: ButtonsGroupProps["buttons"] = [
        { children: t("home"), linkProps: { href: externalUrls.discover_cartesgouvfr } },
        { children: t("contact"), linkProps: { href: externalUrls.contact_us }, priority: "secondary" },
    ];
    // relancer le routeur ne servirait à rien : l’erreur vient du chargement de la page
    if (status >= 500) {
        buttons.unshift({ children: t("retry"), onClick: () => window.location.reload() });
    }

    return (
        <Main title={t(`${kind}_title`)}>
            <div
                className={fr.cx(
                    "fr-my-7w",
                    "fr-mt-md-12w",
                    "fr-mb-md-10w",
                    "fr-grid-row",
                    "fr-grid-row--gutters",
                    "fr-grid-row--center",
                    "fr-grid-row--middle"
                )}
            >
                <div className={fr.cx("fr-py-0", "fr-col-12", "fr-col-md-6")}>
                    <h1>{t(`${kind}_title`)}</h1>

                    <p className={fr.cx("fr-text--sm", "fr-mb-3w")}>{t("error_code", { status })}</p>

                    <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>{t(`${kind}_lead`)}</p>

                    <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>{t(`${kind}_text`)}</p>

                    <ButtonsGroup buttons={buttons} inlineLayoutWhen="md and up" />
                </div>
                <div className={fr.cx("fr-col-12", "fr-col-md-3", "fr-col-offset-md-1", "fr-px-6w", "fr-px-md-0", "fr-py-0")}>
                    <ErrorIllustration />
                </div>
            </div>
        </Main>
    );
};

export default ServerError;
