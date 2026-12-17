import { annexesUrl, configCommunityId, configTechnicalName } from "@/env";
import { IApiAlert } from "../../@types/alert";
import SymfonyRouting from "../../modules/Routing";
import { jsonFetch } from "../../modules/jsonFetch";

const annexePath = "/public/alerts.json";
const baseUrl = `${annexesUrl}/${configTechnicalName}`;

const get = (otherOptions: RequestInit = {}) => {
    return jsonFetch<IApiAlert[]>(`${baseUrl}${annexePath}`, {
        ...otherOptions,
    });
};

const save = (datastoreId: string, alerts: IApiAlert[]) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_alerts_save", { datastoreId });
    return jsonFetch<null>(url, { method: "PUT" }, alerts);
};

export default {
    communityId: configCommunityId,
    get,
    save,
};
