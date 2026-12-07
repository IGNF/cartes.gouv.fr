import Select from "@codegouvfr/react-dsfr/SelectNext";
import { useFormContext } from "react-hook-form";

import { useTranslation } from "@/i18n/i18n";
import { MetadataFormValues, UPDATE_FREQUENCIES } from "../metadataSchema";

export default function UpdateFrequencySection() {
    const { t } = useTranslation("DatasheetSections");
    const {
        register,
        formState: { errors },
    } = useFormContext<Partial<MetadataFormValues>>();

    return (
        <Select
            label={t("field.updateFrequency")}
            placeholder={t("field.updateFrequency.placeholder")}
            options={UPDATE_FREQUENCIES.map((code) => ({
                value: code,
                label: t("field.updateFrequency.option", { code }),
            }))}
            state={errors.update_frequency ? "error" : "default"}
            stateRelatedMessage={errors.update_frequency?.message}
            nativeSelectProps={{ ...register("update_frequency") }}
        />
    );
}
