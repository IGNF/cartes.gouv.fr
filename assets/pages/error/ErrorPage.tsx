import { fr } from "@codegouvfr/react-dsfr";
import ButtonsGroup from "@codegouvfr/react-dsfr/ButtonsGroup";
import { useSeoMeta } from "@unhead/react";
import { FC, ReactNode } from "react";

import Main from "@/components/Layout/Main";
import { useTranslation } from "@/i18n";
import { externalUrls } from "@/router/externalUrls";

import ovoidSvgUrl from "@codegouvfr/react-dsfr/dsfr/artwork/background/ovoid.svg?no-inline";
import technicalErrorSvgUrl from "@codegouvfr/react-dsfr/dsfr/artwork/pictograms/system/technical-error.svg?no-inline";

interface ErrorPageProps {
    title: string;
    code: string;
    lead: string;
    text?: ReactNode;
}

// modèle de page d’erreur du DSFR
const ErrorPage: FC<ErrorPageProps> = ({ title, code, lead, text }) => {
    const { t } = useTranslation("ServerError");
    useSeoMeta({ robots: "noindex" }, { tagPriority: "high" });

    return (
        <Main title={title}>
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
                    <h1>{title}</h1>

                    <p className={fr.cx("fr-text--sm", "fr-mb-3w")}>{code}</p>

                    <p className={fr.cx("fr-text--lead", text ? "fr-mb-3w" : "fr-mb-5w")}>{lead}</p>

                    {text && <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>{text}</p>}

                    <ButtonsGroup
                        buttons={[
                            { children: t("home"), linkProps: { href: externalUrls.discover_cartesgouvfr } },
                            { children: t("contact"), linkProps: { href: externalUrls.contact_us }, priority: "secondary" },
                        ]}
                        inlineLayoutWhen="md and up"
                    />
                </div>
                <div className={fr.cx("fr-col-12", "fr-col-md-3", "fr-col-offset-md-1", "fr-px-6w", "fr-px-md-0", "fr-py-0")}>
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={fr.cx("fr-responsive-img", "fr-artwork")}
                        aria-hidden="true"
                        width="160"
                        height="200"
                        viewBox="0 0 160 200"
                    >
                        <use className={fr.cx("fr-artwork-motif")} href={`${ovoidSvgUrl}#artwork-motif`} />
                        <use className={fr.cx("fr-artwork-background")} href={`${ovoidSvgUrl}#artwork-background`} />
                        <g transform="translate(40, 60)">
                            <use className={fr.cx("fr-artwork-decorative")} href={`${technicalErrorSvgUrl}#artwork-decorative`} />
                            <use className={fr.cx("fr-artwork-minor")} href={`${technicalErrorSvgUrl}#artwork-minor`} />
                            <use className={fr.cx("fr-artwork-major")} href={`${technicalErrorSvgUrl}#artwork-major`} />
                        </g>
                    </svg>
                </div>
            </div>
        </Main>
    );
};

export default ErrorPage;
