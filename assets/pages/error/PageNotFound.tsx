import { fr } from "@codegouvfr/react-dsfr";
import ButtonsGroup from "@codegouvfr/react-dsfr/ButtonsGroup";
import { useSeoMeta } from "@unhead/react";
import { FC } from "react";

import Main from "@/components/Layout/Main";
import { externalUrls } from "@/router/externalUrls";
import ErrorIllustration from "./ErrorIllustration";

const PageNotFound: FC = () => {
    useSeoMeta({ robots: "noindex" }, { tagPriority: "high" });

    return (
        <Main title="Page non trouvée">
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
                    <h1>Page non trouvée</h1>

                    <p className={fr.cx("fr-text--sm", "fr-mb-3w")}>Erreur 404</p>

                    <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>La page que vous cherchez est introuvable. Excusez-nous pour la gêne occasionnée.</p>

                    <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>
                        Si vous avez tapé l’adresse web dans le navigateur, vérifiez qu’elle est correcte. La page n’est peut-être plus disponible. Dans ce cas,
                        pour continuer votre visite vous pouvez consulter notre page d’accueil. Sinon contactez-nous pour que l’on puisse vous rediriger vers la
                        bonne information.
                    </p>

                    <ButtonsGroup
                        buttons={[
                            {
                                children: "Page d’accueil",
                                linkProps: { href: externalUrls.discover_cartesgouvfr },
                            },
                            {
                                children: "Nous écrire",
                                linkProps: { href: externalUrls.contact_us },
                                priority: "secondary",
                            },
                        ]}
                        inlineLayoutWhen="md and up"
                    />
                </div>
                <div className={fr.cx("fr-col-12", "fr-col-md-3", "fr-col-offset-md-1", "fr-px-6w", "fr-px-md-0", "fr-py-0")}>
                    <ErrorIllustration />
                </div>
            </div>
        </Main>
    );
};

export default PageNotFound;
