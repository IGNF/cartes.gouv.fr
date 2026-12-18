import { FC } from "react";

import { useTranslation } from "@/i18n";
import ErrorPage from "./ErrorPage";

interface ServerErrorProps {
    status: number;
}

// erreur rendue par Symfony (page entière) : la 404 a sa propre page
const ServerError: FC<ServerErrorProps> = ({ status }) => {
    const { t } = useTranslation("ServerError");

    return status === 503 ? (
        <ErrorPage title={t("unavailable_title")} code={t("error_code", { status })} lead={t("unavailable_lead")} />
    ) : (
        <ErrorPage title={t("unexpected_title")} code={t("error_code", { status })} lead={t("unexpected_lead")} text={t("unexpected_text")} />
    );
};

export default ServerError;
