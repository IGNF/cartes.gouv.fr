import { FC } from "react";

import { useTranslation } from "@/i18n";
import ErrorPage from "./ErrorPage";

interface ServerErrorProps {
    status: number;
}

// erreur rendue par Symfony (page entière) : la 404 a sa propre page
const ServerError: FC<ServerErrorProps> = ({ status }) => {
    const { t } = useTranslation("ServerError");

    // indisponibilité ou surcharge en amont : même texte que le 503
    const kind = [429, 502, 503, 504].includes(status) ? "unavailable" : "unexpected";

    return <ErrorPage title={t(`${kind}_title`)} code={t("error_code", { status })} description={t(`${kind}_description`)} />;
};

export default ServerError;
