import { fr } from "@codegouvfr/react-dsfr";
import { Button, Dropdown, Form, Mentions } from "antd";
import { type TextSymbolizer } from "geostyler-style";
import { type ComponentRef, type KeyboardEvent, useId, useRef, useState } from "react";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";
import { singleLine, type TableAttributes, unknownAttributes } from "@/modules/Style/symbols";

type LabelFieldProps = {
    label: TextSymbolizer["label"];
    attributes?: TableAttributes;
    onChange: (label: string) => void;
};

const NO_ATTRIBUTES: TableAttributes = {};

/** libellé d’un texte : saisie libre, `{{attribut}}` proposé à la frappe de `{{` ou inséré par la liste (chemin accessible, la liste de `Mentions` n’est pas annoncée) */
export default function LabelField({ label, attributes = NO_ATTRIBUTES, onChange }: LabelFieldProps) {
    const { t } = useTranslation("ServiceForm");
    const id = useId();
    const { classes } = useStyles();
    // liste aussi large que le champ, mesurée à l’ouverture : celle d’antd prend la largeur du bouton
    const [menuWidth, setMenuWidth] = useState<number>();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const mentionsRef = useRef<ComponentRef<typeof Mentions>>(null);
    const names = Object.keys(attributes);
    const optionLabel = (name: string) => t("styles.symbols.attribute_option", { name, kind: t(`styles.symbols.attribute_${attributes[name]}`) });

    // fenêtre dans l’onglet de la modale : `Mentions` ne lit pas le `getPopupContainer` du fournisseur
    const popupContainer = () => wrapperRef.current?.closest<HTMLElement>(".ant-tabs-tabpane") ?? document.body;

    if (typeof label !== "string" && label !== undefined) {
        return (
            <Form.Item label={t("styles.symbols.label")}>
                <p className={fr.cx("fr-mb-1w")}>{t("styles.symbols.label_expression")}</p>
                <Button
                    onClick={() => {
                        onChange("");
                        requestAnimationFrame(() => mentionsRef.current?.focus());
                    }}
                >
                    {t("styles.symbols.label_replace")}
                </Button>
            </Form.Item>
        );
    }

    const text = label ?? "";
    const unknown = names.length ? unknownAttributes(text, attributes) : [];

    const textarea = () => mentionsRef.current?.nativeElement.querySelector("textarea");

    const insert = (name: string) => {
        const field = textarea();
        const start = field?.selectionStart ?? text.length;
        const end = field?.selectionEnd ?? text.length;
        const token = `{{${name}}}`;
        onChange(text.slice(0, start) + token + text.slice(end));
        requestAnimationFrame(() => {
            mentionsRef.current?.focus();
            textarea()?.setSelectionRange(start + token.length, start + token.length);
        });
    };

    // une seule ligne : Entrée ne sert qu’à choisir dans la liste ouverte
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !popupContainer().querySelector(".ant-mentions-dropdown:not(.ant-mentions-dropdown-hidden)")) event.preventDefault();
    };

    return (
        <div ref={wrapperRef}>
            <Form.Item
                // aide entre le libellé et le champ, comme le DSFR
                label={
                    <span>
                        {t("styles.symbols.label")}
                        <span className={fr.cx("fr-hint-text")}>{t("styles.symbols.label_hint")}</span>
                    </span>
                }
                htmlFor={id}
                validateStatus={unknown.length ? "error" : undefined}
                help={unknown.length ? t("styles.symbols.unknown_attributes", { names: unknown }) : undefined}
            >
                <div className={classes.field}>
                    <Mentions
                        id={id}
                        ref={mentionsRef}
                        value={text}
                        rows={1}
                        prefix="{{"
                        split=""
                        // sans ce test, avec `split=""`, relâcher Maj après `{{nom}}` rouvrirait la liste
                        validateSearch={(search) => !search.includes("}")}
                        getPopupContainer={popupContainer}
                        notFoundContent={t("styles.symbols.no_attribute")}
                        options={names.map((name) => ({ key: name, value: `${name}}}`, label: optionLabel(name) }))}
                        onKeyDown={onKeyDown}
                        onChange={(next) => onChange(singleLine(next))}
                    />
                    <Dropdown
                        trigger={["click"]}
                        disabled={!names.length}
                        getPopupContainer={popupContainer}
                        placement="bottomRight"
                        // oxlint-disable-next-line jsx-a11y/no-autofocus -- focus dans la liste à son ouverture (bouton de menu), pas au chargement
                        autoFocus
                        onOpenChange={(open) => open && setMenuWidth(wrapperRef.current?.offsetWidth)}
                        overlayStyle={{ width: menuWidth }}
                        overlayClassName={classes.menu}
                        menu={{ items: names.map((name) => ({ key: name, label: optionLabel(name) })), onClick: ({ key }) => insert(key) }}
                    >
                        <Button
                            className={classes.insert}
                            aria-label={t("styles.symbols.insert_attribute")}
                            title={t("styles.symbols.insert_attribute")}
                            icon={<span className={fr.cx("fr-icon-braces-line", "fr-icon--sm")} aria-hidden />}
                        />
                    </Dropdown>
                </div>
            </Form.Item>
        </div>
    );
}

const useStyles = tss.withName({ LabelField }).create({
    field: {
        display: "flex",
        gap: fr.spacing("1w"),
        "& > .ant-mentions": { flex: 1 },
    },
    menu: {
        "& .ant-dropdown-menu": { maxHeight: "16rem", overflowY: "auto" },
    },
    // bouton secondaire DSFR (bouton par défaut de `DsfrAntdConfig`), carré
    insert: {
        width: 40,
        flexShrink: 0,
    },
});
