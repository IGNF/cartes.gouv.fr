import { fr } from "@codegouvfr/react-dsfr";
import { FC } from "react";

import ErrorPage from "./ErrorPage";

const PageNotFound: FC = () => (
    <ErrorPage
        title="Page non trouvée"
        code="Erreur 404"
        description={
            <>
                <p className={fr.cx("fr-text--lead", "fr-mb-3w")}>La page que vous cherchez est introuvable. Excusez-nous pour la gêne occasionnée.</p>
                <p className={fr.cx("fr-text--sm", "fr-mb-5w")}>
                    Si vous avez tapé l’adresse web dans le navigateur, vérifiez qu’elle est correcte. La page n’est peut-être plus disponible. Dans ce cas,
                    pour continuer votre visite vous pouvez consulter notre page d’accueil. Sinon contactez-nous pour que l’on puisse vous rediriger vers la
                    bonne information.
                </p>
            </>
        }
    />
);

export default PageNotFound;
