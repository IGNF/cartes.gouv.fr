import { fr } from "@codegouvfr/react-dsfr";
import { Button, ConfigProvider, Input, Modal, Tabs } from "antd";
import { GeoStylerContext, locale, Renderer } from "geostyler";
import { type Rule } from "geostyler-style";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useState } from "react";
import { tss } from "tss-react";

import DsfrAntdConfig from "@/components/Provider/DsfrAntdConfig";
import { useTranslation } from "@/i18n";
import { symbolKindOf } from "@/modules/Style/styleRules";
import { previewSymbolizers, symbolErrors, type TableAttributes } from "@/modules/Style/symbols";
import SymbolsTab from "./symbols/SymbolsTab";

type RuleModalProps = {
    open: boolean;
    /** copie de travail de la règle, appliquée seulement par « Valider » */
    rule?: Rule;
    /** colonne géométrique de la table, par exemple « geometry(MultiPolygon) » */
    geometry?: string;
    /** attributs de la table, proposés dans les libellés */
    attributes?: TableAttributes;
    onChange: (rule: Rule) => void;
    onApply: () => void;
    onClose: () => void;
};

const OPEN_LISTS = [".ant-select-dropdown", ".ant-mentions-dropdown", ".ant-dropdown"].map((list) => `${list}:not(${list}-hidden)`).join(", ");

// Échap ferme d’abord la fenêtre antd ouverte (liste, couleur), puis la modale
const onEscape = (event: KeyboardEvent<HTMLElement>, onClose: () => void) => {
    if (event.key !== "Escape") return;
    // une liste ouverte (choix, attributs d’un libellé) se ferme d’elle-même
    if (event.currentTarget.querySelector(OPEN_LISTS)) return;
    // le bouton d’une fenêtre ouverte (couleur) porte ant-popover-open : un clic la referme
    const trigger = event.currentTarget.querySelector<HTMLElement>(".ant-popover-open");
    if (!trigger) return onClose();
    trigger.click();
    trigger.focus();
};

/** modale « Modifier la règle » : nom, prévisualisation et symboles ; onglets « Filtres » et « Échelle » remplis par les tranches suivantes */
export default function RuleModal({ open, rule, geometry, attributes, onChange, onApply, onClose }: RuleModalProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles();
    const nameId = useId();
    const [activeTab, setActiveTab] = useState("symbols");
    // erreurs montrées après un premier « Appliquer » refusé
    const [submitted, setSubmitted] = useState(false);
    const [focusRequest, setFocusRequest] = useState(0);
    const errors = rule && submitted ? symbolErrors(rule.symbolizers, attributes) : undefined;

    // premier champ en erreur, une fois l’onglet « Symboles » affiché
    useEffect(() => {
        if (focusRequest) document.querySelector<HTMLElement>('.ant-modal [aria-invalid="true"]')?.focus();
    }, [focusRequest]);

    const close = () => {
        setSubmitted(false);
        setActiveTab("symbols");
        onClose();
    };

    const apply = () => {
        if (rule && symbolErrors(rule.symbolizers, attributes).length) {
            setSubmitted(true);
            setActiveTab("symbols");
            setFocusRequest((n) => n + 1);
            return;
        }
        onApply();
        close();
    };

    const tabContent = (content: ReactNode) => <div className={classes.panel}>{content}</div>;

    return (
        <GeoStylerContext value={{ locale: locale.fr_FR }}>
            <DsfrAntdConfig>
                {/* fenêtres antd dans l’onglet actif : hors de la zone qui défile, avant le pied de modale dans l’ordre de tabulation */}
                <ConfigProvider getPopupContainer={(trigger) => trigger?.closest<HTMLElement>(".ant-tabs-tabpane") ?? document.body}>
                    <Modal
                        open={open}
                        title={t("styles.rule_modal.title")}
                        width={800}
                        maskClosable={false}
                        keyboard={false}
                        // en capture : onKeyDown porte la boucle de tabulation d’antd
                        wrapProps={{ onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => onEscape(event, close) }}
                        rootClassName={classes.modal}
                        destroyOnHidden
                        onCancel={close}
                        footer={[
                            <Button key="cancel" onClick={close}>
                                {t("styles.rule_modal.cancel")}
                            </Button>,
                            <Button key="apply" type="primary" onClick={apply}>
                                {t("styles.rule_modal.apply")}
                            </Button>,
                        ]}
                    >
                        {rule && (
                            <div className={classes.layout}>
                                <div>
                                    <label htmlFor={nameId} className={classes.label}>
                                        {t("styles.rule_modal.name")}
                                    </label>
                                    <Input id={nameId} value={rule.name} onChange={(event) => onChange({ ...rule, name: event.target.value })} />
                                    <p className={classes.label}>{t("styles.rule_modal.preview")}</p>
                                    <div className={classes.preview} aria-hidden>
                                        {/* objet d’exemple de la géométrie de la table ; inconnue : geostyler suit le premier symbole */}
                                        <Renderer symbolizers={previewSymbolizers(rule.symbolizers)} symbolizerKind={symbolKindOf(geometry)} />
                                    </div>
                                </div>
                                <Tabs
                                    activeKey={activeTab}
                                    onChange={setActiveTab}
                                    items={[
                                        {
                                            key: "symbols",
                                            label: t("styles.rule_modal.symbols"),
                                            children: tabContent(
                                                <SymbolsTab
                                                    symbolizers={rule.symbolizers}
                                                    geometry={geometry}
                                                    attributes={attributes}
                                                    errors={errors}
                                                    onSymbolizersChange={(symbolizers) => onChange({ ...rule, symbolizers })}
                                                />
                                            ),
                                        },
                                        { key: "filters", label: t("styles.rule_modal.filters"), children: tabContent(null) },
                                        { key: "scale", label: t("styles.rule_modal.scale"), children: tabContent(null) },
                                    ]}
                                />
                            </div>
                        )}
                    </Modal>
                </ConfigProvider>
            </DsfrAntdConfig>
        </GeoStylerContext>
    );
}

const useStyles = tss.withName({ RuleModal }).create({
    modal: {
        "& .ant-tabs-tabpane": { position: "relative" },
    },
    layout: {
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 2fr)",
        gap: fr.spacing("3w"),
        alignItems: "start",
        [fr.breakpoints.down("md")]: { gridTemplateColumns: "minmax(0, 1fr)" },
    },
    // même hauteur pour tous les onglets : la modale ne change pas de taille d’un onglet à l’autre
    panel: { height: "55vh", overflowY: "auto", paddingRight: fr.spacing("1w") },
    label: { display: "block", margin: `${fr.spacing("2w")} 0 ${fr.spacing("1w")}` },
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
