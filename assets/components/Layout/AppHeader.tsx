import Header from "@codegouvfr/react-dsfr/Header";
import { MainNavigationProps } from "@codegouvfr/react-dsfr/MainNavigation/MainNavigation";
import { useIsDark } from "@codegouvfr/react-dsfr/useIsDark";
import { FC, memo } from "react";

import { externalUrls } from "@/router/externalUrls";
import { serverError } from "@/utils/serverError";
import { HeaderMenuHelp, HeaderMenuServices, HeaderMenuUser, logout } from "./Header/HeaderMenus";
import SiteBadge from "./Header/SiteBadge";

import "../../sass/components/header.scss";

type AppHeaderProps = {
    navItems?: MainNavigationProps.Item[];
};
const AppHeader: FC<AppHeaderProps> = ({ navItems }) => {
    const { isDark } = useIsDark();

    return (
        <Header
            brandTop={
                <>
                    République
                    <br />
                    Française
                </>
            }
            homeLinkProps={{
                href: externalUrls.maps,
                title: "Accueil - cartes.gouv.fr",
            }}
            operatorLogo={{
                imgUrl: isDark
                    ? "https://data.geopf.fr/annexes/ressources/header/cartes-gouv-logo-dark.svg"
                    : "https://data.geopf.fr/annexes/ressources/header/cartes-gouv-logo.svg",
                orientation: "horizontal",
                alt: "Logo cartes.gouv.fr",
            }}
            serviceTitle={<>cartes.gouv.fr {serverError === null && <SiteBadge />}</>}
            serviceTagline="Notre territoire commun"
            // page d’erreur Symfony : pas de menu utilisateur (ses données viennent de l’Entrepôt), seulement la déconnexion
            quickAccessItems={[
                <HeaderMenuHelp key="header-menu-help" />,
                <HeaderMenuServices key="header-menu-services" />,
                ...(serverError === null ? [<HeaderMenuUser key="header-menu-user" />] : []),
                ...(serverError?.authenticated
                    ? [{ iconId: "fr-icon-logout-box-r-line" as const, text: "Se déconnecter", buttonProps: { onClick: () => void logout() } }]
                    : []),
            ]}
            // renderSearchInput={({ className, id, name, placeholder, type }) => (
            //     <input className={className} id={id} name={name} placeholder={placeholder} type={type} />
            // )}
            navigation={navItems}
        />
    );
};

export default memo(AppHeader);
