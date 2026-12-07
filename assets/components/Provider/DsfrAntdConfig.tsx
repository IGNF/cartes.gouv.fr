// antd 5 sous React 19 : rendu des méthodes statiques et de l’effet de clic ; ici plutôt que dans main.tsx pour ne pas charger antd sur toutes les pages
import "@ant-design/v5-patch-for-react-19";
import { fr } from "@codegouvfr/react-dsfr";
import { useIsDark } from "@codegouvfr/react-dsfr/useIsDark";
import { ConfigProvider, theme } from "antd";
import frFR from "antd/locale/fr_FR";
import { FC, PropsWithChildren } from "react";
import { GlobalStyles, tss } from "tss-react";

import { useLang, useTranslation } from "@/i18n";

const DsfrAntdConfig: FC<PropsWithChildren> = ({ children }) => {
    const { isDark } = useIsDark();
    const { t } = useTranslation("Common");
    const { lang } = useLang();
    const { classes } = useStyles();

    const { decisions, options } = fr.colors.getHex({ isDark });
    // champs DSFR : fond « filled », 40 px de haut, 16 px de marge intérieure
    const filledField = {
        colorFillTertiary: decisions.background.contrast.grey.default,
        colorFillSecondary: decisions.background.contrast.grey.hover,
        controlHeight: 40,
        paddingInline: 16,
    };

    return (
        <ConfigProvider
            // antd est en anglais par défaut
            locale={lang === "fr" ? frFR : undefined}
            variant="filled"
            tabs={{ className: classes.tabs }}
            modal={{
                className: classes.modal,
                // rc-dialog pose aria-label="Close" sur le bouton, sauf si closable en fournit un
                closable: {
                    "aria-label": t("close"),
                    closeIcon: (
                        <span className={classes.close}>
                            {t("close")} <span className={fr.cx("fr-icon-close-line", "fr-icon--sm")} aria-hidden />
                        </span>
                    ),
                },
            }}
            theme={{
                algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
                token: {
                    colorPrimary: options.blueFrance.sun113_625.default,
                    colorPrimaryHover: options.blueFrance.sun113_625.hover,
                    colorPrimaryActive: options.blueCumulus.sun368moon732.active,

                    colorSuccess: options.success._425_625.default,
                    colorSuccessHover: options.success._425_625.hover,
                    colorSuccessActive: options.success._425_625.active,

                    colorError: options.error._425_625.default,
                    colorErrorHover: options.error._425_625.hover,
                    colorErrorActive: options.error._425_625.active,

                    colorWarning: options.warning._425_625.default,
                    colorWarningHover: options.warning._425_625.hover,
                    colorWarningActive: options.warning._425_625.active,

                    colorInfo: options.info._425_625.default,
                    colorInfoHover: options.info._425_625.hover,
                    colorInfoActive: options.info._425_625.active,

                    colorBgBase: decisions.background.default.grey.default,
                    colorBorder: decisions.border.default.grey.default,
                    colorText: decisions.text.default.grey.default,
                    colorTextDisabled: decisions.text.disabled.grey.default,
                    colorTextLabel: decisions.text.label.grey.default,

                    borderRadius: 0,
                    colorBorderBg: decisions.border.plain.grey.default,

                    fontFamily: "Marianne, arial, sans-serif",
                    fontSize: 16,

                    fontSizeHeading1: 40,
                    lineHeightHeading1: 48 / 40,

                    fontSizeHeading2: 32,
                    lineHeightHeading2: 40 / 32,

                    fontSizeHeading3: 28,
                    lineHeightHeading3: 36 / 28,

                    fontSizeHeading4: 24,
                    lineHeightHeading4: 32 / 24,

                    fontSizeHeading5: 22,
                    lineHeightHeading5: 28 / 22,

                    // margin: fr.spacing("10v")
                    padding: 16,
                },
                components: {
                    Button: {
                        defaultShadow: "none",
                        primaryShadow: "none",
                        padding: 16,
                        paddingBlock: 16,
                        paddingInline: 24,
                        controlHeight: 40,
                        fontWeight: 500,
                        defaultBorderColor: decisions.border.actionHigh.blueFrance.default,
                        defaultColor: decisions.text.actionHigh.blueFrance.default,
                        primaryColor: decisions.text.inverted.blueFrance.default,
                        // l’algorithme sombre d’antd recalcule colorPrimary : couleurs DSFR imposées au bouton
                        colorPrimary: decisions.background.actionHigh.blueFrance.default,
                        colorPrimaryHover: decisions.background.actionHigh.blueFrance.hover,
                        colorPrimaryActive: decisions.background.actionHigh.blueFrance.active,
                    },
                    Modal: {
                        borderRadiusLG: 0,
                        titleFontSize: 24,
                        titleLineHeight: 32 / 24,
                        paddingContentHorizontalLG: 32,
                        contentBg: decisions.background.lifted.grey.default,
                        headerBg: decisions.background.lifted.grey.default,
                        footerBg: decisions.background.lifted.grey.default,
                    },
                    Table: { rowHoverBg: decisions.background.default.grey.hover },
                    Tabs: { horizontalItemPadding: "8px 16px", horizontalItemGutter: 4, titleFontSize: 16 },
                    Input: filledField,
                    InputNumber: filledField,
                    Mentions: filledField,
                    // le sélecteur retire l’épaisseur de bordure de paddingSM
                    Select: { ...filledField, paddingSM: 17 },
                    // Input: {
                    //     padding: 16,
                    //     paddingBlock: 8,
                    //     paddingInline: 16,
                    //     colorBgContainer: decisions.background.contrast.grey.default,
                    //     // colorBorder: decisions.border.plain.grey.default,
                    //     // borderRadius: 5,
                    // },
                    // InputNumber: {
                    //     padding: 16,
                    //     paddingBlock: 8,
                    //     paddingInline: 16,
                    //     colorBgContainer: decisions.background.contrast.grey.default,
                    // },
                },
            }}
        >
            <GlobalStyles
                styles={{
                    // champs DSFR : coins hauts arrondis, bordure basse ; classes globales car antd ne transmet pas la classe du fournisseur à tous les champs
                    [filledFieldSelectors]: {
                        borderRadius: "4px 4px 0 0",
                        boxShadow: `inset 0 -2px 0 0 ${decisions.border.plain.grey.default}`,
                    },
                    // messages des champs en couleurs DSFR : l’algorithme sombre d’antd recalcule colorError (contraste 3:1) ; classe doublée pour passer devant la règle d’antd
                    ".ant-form-item .ant-form-item-explain-error.ant-form-item-explain-error": { color: fr.colors.decisions.text.default.error.default },
                    ".ant-form-item .ant-form-item-explain-warning.ant-form-item-explain-warning": { color: fr.colors.decisions.text.default.warning.default },
                    // zone de texte d’une ligne : 40 px avec sa bordure, comme les autres champs (antd y met 8 px)
                    ".ant-mentions-filled > textarea": { paddingBlock: 7 },
                    // shortcut: geostyler rend la poignée de glisser-déposer sans classe ant-table-cell, à retirer quand geostyler la corrige
                    ".ant-table-tbody > tr.ant-table-row:hover > td:not(.ant-table-cell)": { backgroundColor: decisions.background.default.grey.hover },
                }}
            />
            {children}
        </ConfigProvider>
    );
};

// variante « filled » : posée par ce fournisseur seulement
const filledFieldSelectors = [
    ".ant-input-filled",
    ".ant-input-affix-wrapper-filled",
    ".ant-input-number-filled",
    ".ant-mentions-filled",
    ".ant-input-number-group-wrapper-filled .ant-input-number-group-addon",
    ".ant-input-group-wrapper-filled .ant-input-group-addon",
    ".ant-select-filled .ant-select-selector",
].join(", ");

const useStyles = tss.withName({ DsfrAntdConfig }).create(() => ({
    // onglets DSFR encadrés : onglet actif sur fond de page avec trait bleu en haut
    tabs: {
        "& > .ant-tabs-nav::before": { borderBottomColor: fr.colors.decisions.border.default.grey.default },
        "& > .ant-tabs-nav .ant-tabs-ink-bar": { display: "none" },
        "& > .ant-tabs-nav .ant-tabs-tab": {
            backgroundColor: fr.colors.decisions.background.actionLow.blueFrance.default,
            color: fr.colors.decisions.text.title.grey.default,
            fontWeight: 700,
            "&:hover": { backgroundColor: fr.colors.decisions.background.actionLow.blueFrance.hover },
        },
        "& > .ant-tabs-nav .ant-tabs-tab-active": {
            backgroundColor: fr.colors.decisions.background.default.grey.default,
            boxShadow: `inset 0 2px 0 0 ${fr.colors.decisions.border.active.blueFrance.default}, inset 1px 0 0 0 ${fr.colors.decisions.border.default.grey.default}, inset -1px 0 0 0 ${fr.colors.decisions.border.default.grey.default}`,
            "&:hover": { backgroundColor: fr.colors.decisions.background.default.grey.hover },
            "& .ant-tabs-tab-btn": { color: fr.colors.decisions.text.active.blueFrance.default },
        },
    },
    modal: {
        // place réservée au bouton « Fermer », plus large que l’icône prévue par antd
        "& .ant-modal-title": { fontWeight: 700, paddingInlineEnd: "6rem" },
        // antd taille le bouton pour une icône seule
        "& .ant-modal-close": { width: "auto", height: "auto", top: fr.spacing("2w"), insetInlineEnd: fr.spacing("2w"), padding: "4px 8px" },
    },
    close: {
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        color: fr.colors.decisions.text.actionHigh.blueFrance.default,
        fontSize: 14,
        fontWeight: 500,
    },
}));

export default DsfrAntdConfig;
