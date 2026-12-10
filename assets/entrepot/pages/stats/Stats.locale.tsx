import { declareComponentKeys } from "i18nifty";

import { StatsType } from "@/@types/stats";
import { Translations } from "@/i18n/types";
import type { StatsScope } from "./stats.types";

const { i18n } = declareComponentKeys<
    | { K: "scope_title"; P: { scope: StatsScope | undefined }; R: string }
    | "entity_select_label"
    | "entity_datastore_service"
    | "entity_datastore_permission"
    | "param_datastore_label"
    | "param_service_label"
    | "param_permission_label"
    | { K: "service_group_label"; P: { type: string; open: boolean }; R: string }
    | { K: "service_aggregate_label"; P: { type: string; open: boolean }; R: string }
    | "service_select_no_match"
    | "no_datastore_message"
    | "datastore_intro"
    | "options_loading"
    | "no_options"
    | "no_data"
    | "no_data_found"
    | "no_stats_for_scope"
    | { K: "data_type"; P: { type: StatsType }; R: string }
    | "view_chart"
    | "view_table"
    | "export_chart"
    | "export_data"
    | "date_column"
    | "view_mode_legend"
    | "error_loading"
>()("Stats");
export type I18n = typeof i18n;

export const StatsFrTranslations: Translations<"fr">["Stats"] = {
    scope_title: ({ scope }) => {
        switch (scope) {
            case "datastore":
                return "Statistiques de consommation";
            default:
                return "";
        }
    },
    entity_select_label: "Suivre les…",
    entity_datastore_service: "Services",
    entity_datastore_permission: "Permissions",
    param_datastore_label: "Entrepôt",
    param_service_label: "Service",
    param_permission_label: "Permission",
    service_group_label: ({ type, open }) => `${type} ${open ? "public" : "privé"}`,
    service_aggregate_label: ({ type, open }) => `Tous les ${type} ${open ? "publics" : "privés"}`,
    service_select_no_match: "Aucun service ne correspond à votre recherche",
    no_datastore_message: "Vous ne faites partie d’aucun entrepôt.",
    datastore_intro: "Sélectionnez un de vos entrepôts pour accéder à des statistiques de consommation détaillées.",
    options_loading: "Chargement…",
    no_options: "Aucune option",
    no_data: "Pas de données",
    no_data_found: "Aucune donnée trouvée",
    no_stats_for_scope: "Aucune statistique disponible pour ce périmètre.",
    data_type: ({ type }) => {
        switch (type) {
            case StatsType.DATA_TRANSFER:
                return "Volume de données transférées";
            case StatsType.HITS:
                return "Nombre d’appels";
            default:
                return type;
        }
    },
    view_chart: "Graphique",
    view_table: "Tableau",
    export_chart: "Exporter le graphique",
    export_data: "Exporter les données",
    date_column: "Date",
    view_mode_legend: "Mode d’affichage",
    error_loading: "Erreur lors du chargement des statistiques",
};
export const StatsEnTranslations: Translations<"en">["Stats"] = {
    scope_title: undefined,
    entity_select_label: undefined,
    entity_datastore_service: undefined,
    entity_datastore_permission: undefined,
    param_datastore_label: undefined,
    param_service_label: undefined,
    param_permission_label: undefined,
    service_group_label: undefined,
    service_aggregate_label: undefined,
    service_select_no_match: undefined,
    no_datastore_message: undefined,
    datastore_intro: undefined,
    options_loading: undefined,
    no_options: undefined,
    no_data: undefined,
    no_data_found: undefined,
    no_stats_for_scope: undefined,
    data_type: undefined,
    view_chart: undefined,
    view_table: undefined,
    export_chart: undefined,
    export_data: undefined,
    date_column: undefined,
    view_mode_legend: undefined,
    error_loading: undefined,
};
