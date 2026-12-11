import { fr } from "@codegouvfr/react-dsfr";
import { Button, ConfigProvider, Input, Modal, Tabs } from "antd";
import { GeoStylerContext, locale, Renderer } from "geostyler";
import { type Rule } from "geostyler-style";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { tss } from "tss-react";

import DsfrAntdConfig from "@/components/Provider/DsfrAntdConfig";
import { useLang, useTranslation } from "@/i18n";
import { filterErrors, type FilterTree, toFilter, toFilterTree } from "@/modules/Style/filters";
import { scaleErrors, symbolKindOf } from "@/modules/Style/styleRules";
import { previewSymbolizers, setProperty, symbolErrors, type TableAttributes } from "@/modules/Style/symbols";
import FiltersTab from "./filters/FiltersTab";
import ScaleTab from "./ScaleTab";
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

/** modale « Modifier la règle » : nom, prévisualisation, symboles, filtres et échelle */
export default function RuleModal({ open, rule, geometry, attributes, onChange, onApply, onClose }: RuleModalProps) {
    const { t } = useTranslation("ServiceForm");
    const { lang } = useLang();
    const { classes } = useStyles();
    const nameId = useId();
    const [activeTab, setActiveTab] = useState("symbols");
    // erreurs montrées après un premier « Appliquer » refusé
    const [submitted, setSubmitted] = useState(false);
    const [focusRequest, setFocusRequest] = useState(0);
    // arbre du panneau « Filtres » : il garde les éléments incomplets, que le filtre geostyler ne peut pas porter ; non touché, le filtre garde son objet d’origine
    const [editedFilter, setEditedFilter] = useState<{ tree: FilterTree }>();
    const importedTree = useMemo(() => toFilterTree(rule?.filter, attributes), [rule?.filter, attributes]);
    const filterTree = editedFilter ? editedFilter.tree : importedTree;
    // erreurs par onglet, dans l’ordre des onglets
    const tabErrors = rule && {
        symbols: symbolErrors(rule.symbolizers, attributes),
        // un filtre importé non touché est enregistré tel quel : seul un attribut absent de la table bloque
        filters: filterErrors(filterTree, attributes, lang === "fr").filter((error) => editedFilter || error.code === "unknown"),
        scale: scaleErrors(rule.scaleDenominator),
    };
    const shownErrors = submitted ? tabErrors : undefined;

    // premier champ en erreur de l’onglet affiché ; un champ quitté en erreur peut rester dans un autre onglet
    useEffect(() => {
        if (!focusRequest) return;
        // le panneau d’un onglet qu’on vient d’afficher reste masqué jusqu’au rendu suivant
        // champs seulement : une liste antd porte aussi aria-invalid sur son enveloppe ; un groupe vide porte son erreur sur son bouton « Ajouter une condition »
        const timer = setTimeout(() =>
            document
                .querySelector<HTMLElement>('.ant-modal .ant-tabs-tabpane-active :is(input, textarea, button):is([aria-invalid="true"], [data-invalid="true"])')
                ?.focus()
        );
        return () => clearTimeout(timer);
    }, [focusRequest]);

    const close = () => {
        setSubmitted(false);
        setEditedFilter(undefined);
        setActiveTab("symbols");
        onClose();
    };

    const apply = () => {
        const tabInError = tabErrors && Object.entries(tabErrors).find(([, errors]) => errors.length > 0)?.[0];
        if (tabInError) {
            setSubmitted(true);
            setActiveTab(tabInError);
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
                                                    errors={shownErrors?.symbols}
                                                    onSymbolizersChange={(symbolizers) => onChange({ ...rule, symbolizers })}
                                                />
                                            ),
                                        },
                                        {
                                            key: "filters",
                                            label: t("styles.rule_modal.filters"),
                                            children: tabContent(
                                                <FiltersTab
                                                    tree={filterTree}
                                                    attributes={attributes}
                                                    errors={shownErrors?.filters}
                                                    onTreeChange={(tree) => {
                                                        setEditedFilter({ tree });
                                                        onChange(setProperty(rule, "filter", toFilter(tree, attributes)));
                                                    }}
                                                />
                                            ),
                                        },
                                        {
                                            key: "scale",
                                            label: t("styles.rule_modal.scale"),
                                            children: tabContent(
                                                <ScaleTab
                                                    scale={rule.scaleDenominator}
                                                    errors={shownErrors?.scale}
                                                    onScaleChange={(scale) => onChange(setProperty(rule, "scaleDenominator", scale))}
                                                />
                                            ),
                                        },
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
