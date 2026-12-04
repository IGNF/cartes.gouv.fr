import { fr } from "@codegouvfr/react-dsfr";
import Input from "@codegouvfr/react-dsfr/Input";
import { type createModal } from "@codegouvfr/react-dsfr/Modal";
import Tabs from "@codegouvfr/react-dsfr/Tabs";
import { Renderer } from "geostyler";
import { type Rule } from "geostyler-style";
import { createPortal } from "react-dom";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";

type RuleModalProps = {
    modal: ReturnType<typeof createModal>;
    /** copie de travail de la règle, appliquée seulement par « Valider » */
    rule?: Rule;
    onChange: (rule: Rule) => void;
    onApply: () => void;
};

/** modale « Modifier la règle » : nom et prévisualisation ; onglets remplis par les tranches suivantes */
export default function RuleModal({ modal, rule, onChange, onApply }: RuleModalProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles();

    return createPortal(
        <modal.Component
            title={t("styles.rule_modal.title")}
            size="large"
            buttons={[
                { children: t("styles.rule_modal.cancel"), priority: "secondary", doClosesModal: true },
                { children: t("styles.rule_modal.apply"), onClick: () => onApply(), doClosesModal: true },
            ]}
        >
            {rule && (
                <div className={classes.layout}>
                    <div>
                        <Input
                            label={t("styles.rule_modal.name")}
                            nativeInputProps={{ value: rule.name, onChange: (event) => onChange({ ...rule, name: event.target.value }) }}
                        />
                        <p className={fr.cx("fr-label", "fr-mb-1w")}>{t("styles.rule_modal.preview")}</p>
                        <div className={classes.preview} aria-hidden>
                            <Renderer symbolizers={rule.symbolizers} />
                        </div>
                    </div>
                    <Tabs
                        tabs={[
                            { label: t("styles.rule_modal.symbols"), content: null },
                            { label: t("styles.rule_modal.filters"), content: null },
                            { label: t("styles.rule_modal.scale"), content: null },
                        ]}
                    />
                </div>
            )}
        </modal.Component>,
        document.body
    );
}

const useStyles = tss.withName({ RuleModal }).create({
    layout: {
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 2fr)",
        gap: fr.spacing("3w"),
        alignItems: "start",
        [fr.breakpoints.down("md")]: { gridTemplateColumns: "minmax(0, 1fr)" },
    },
    // fond blanc dans les deux thèmes : le symbole est dessiné comme sur la carte
    preview: {
        "& .gs-symbolizer-olrenderer": {
            width: "100%",
            height: "12rem",
            backgroundColor: "#fff",
            border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        },
    },
});
