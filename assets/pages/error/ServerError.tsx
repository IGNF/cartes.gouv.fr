import { FC } from "react";

import { useTranslation } from "@/i18n";
import ErrorPage from "./ErrorPage";

interface ServerErrorProps {
    status: number;
}

// erreur rendue par Symfony (page entière) : la 404 a sa propre page
const ServerError: FC<ServerErrorProps> = ({ status }) => {
    const { t } = useTranslation("ServerError");

    const kind = status === 503 ? "unavailable" : "unexpected";

    return <ErrorPage title={t(`${kind}_title`)} code={t("error_code", { status })} lead={t(`${kind}_lead`)} text={t(`${kind}_text`)} />;
};

export default ServerError;
