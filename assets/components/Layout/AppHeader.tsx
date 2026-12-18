import Header from "@codegouvfr/react-dsfr/Header";
import { MainNavigationProps } from "@codegouvfr/react-dsfr/MainNavigation/MainNavigation";
import { useIsDark } from "@codegouvfr/react-dsfr/useIsDark";
import { FC, memo } from "react";

import { serverErrorStatus } from "@/env";
import { externalUrls } from "@/router/externalUrls";
import { HeaderMenuHelp, HeaderMenuServices, HeaderMenuUser } from "./Header/HeaderMenus";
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
            serviceTitle={<>cartes.gouv.fr {serverErrorStatus === null && <SiteBadge />}</>}
            serviceTagline="Notre territoire commun"
            // page d’erreur Symfony : ni menu utilisateur ni « Se connecter », la page ne sait pas qui est connecté
            quickAccessItems={[
                <HeaderMenuHelp key="header-menu-help" />,
                <HeaderMenuServices key="header-menu-services" />,
                ...(serverErrorStatus === null ? [<HeaderMenuUser key="header-menu-user" />] : []),
            ]}
            // renderSearchInput={({ className, id, name, placeholder, type }) => (
            //     <input className={className} id={id} name={name} placeholder={placeholder} type={type} />
            // )}
            navigation={navItems}
        />
    );
};

export default memo(AppHeader);
