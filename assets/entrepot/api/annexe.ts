import { AnnexStandardListResponseDto } from "@/@types/entrepot";
import { Annexe, DatasheetThumbnailAnnexe } from "../../@types/app";
import SymfonyRouting, { type QueryParams } from "../../modules/Routing";
import { apiFetch, jsonFetch } from "../../modules/jsonFetch";

const getList = async (datastoreId: string, query: QueryParams = {}, otherOptions: RequestInit = {}) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_get_list", { datastoreId, ...query });
    const res = await apiFetch(url, {
        ...otherOptions,
    });

    return {
        data: (await res.json()) as AnnexStandardListResponseDto[],
        headers: res.headers,
    };
};

const getFileContent = async (datastoreId: string, annexeId: string, otherOptions: RequestInit = {}) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_get_file_content", { datastoreId, annexeId });

    const response = await apiFetch(url, {
        ...otherOptions,
    });
    return await response.text();
};

const modify = (datastoreId: string, annexeId: string, data: object) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_modify", { datastoreId, annexeId });
    return jsonFetch<Annexe>(url, { method: "PATCH" }, data);
};

const addThumbnail = (datastoreId: string, data: FormData) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_thumbnail_add", { datastoreId });
    return jsonFetch<DatasheetThumbnailAnnexe>(
        url,
        {
            method: "POST",
        },
        data,
        true
    );
};

const removeThumbnail = (datastoreId: string, datasheetName: string, annexeId: string) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_thumbnail_delete", { datastoreId, datasheetName, annexeId });
    return jsonFetch<null>(url, { method: "DELETE" });
};

const remove = (datastoreId: string, annexeId: string) => {
    const url = SymfonyRouting.generate("cartesgouvfr_api_annexe_delete", { datastoreId, annexeId });
    return jsonFetch<null>(url, { method: "DELETE" });
};

export default {
    getList,
    getFileContent,
    modify,
    addThumbnail,
    removeThumbnail,
    remove,
};
