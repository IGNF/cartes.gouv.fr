import { useTranslation } from "@/i18n";
import { type FilterError } from "@/modules/Style/filters";

/** message affiché sous le champ en erreur */
export function useFilterErrorMessage() {
    const { t } = useTranslation("ServiceForm");
    return (error: FilterError): string => {
        switch (error.code) {
            case "required":
                if (error.field === "attribute") return t("styles.filters.attribute_required");
                return error.field === "values" ? t("styles.filters.values_required") : t("styles.filters.value_required");
            case "unknown":
                return t("styles.filters.attribute_unknown", { name: error.name });
            case "empty":
                return t("styles.filters.group_empty");
            default:
                return t(`styles.filters.${error.code}`);
        }
    };
}
