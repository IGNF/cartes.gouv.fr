import { FC } from "react";

import ErrorPage from "./ErrorPage";

const PageNotFound: FC = () => (
    <ErrorPage
        title="Page non trouvée"
        code="Erreur 404"
        lead="La page que vous cherchez est introuvable. Excusez-nous pour la gêne occasionnée."
        text="Si vous avez tapé l’adresse web dans le navigateur, vérifiez qu’elle est correcte. La page n’est peut-être plus disponible. Dans ce cas, pour continuer votre visite vous pouvez consulter notre page d’accueil. Sinon contactez-nous pour que l’on puisse vous rediriger vers la bonne information."
    />
);

export default PageNotFound;
