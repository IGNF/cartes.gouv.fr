import { fr } from "@codegouvfr/react-dsfr";
import { Button, Dropdown, Form, Mentions } from "antd";
import { type TextSymbolizer } from "geostyler-style";
import { type ComponentRef, type KeyboardEvent, useId, useRef, useState } from "react";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";
import { singleLine, type SymbolError, type TableAttributes, unknownAttributes } from "@/modules/Style/symbols";

type LabelFieldProps = {
    label: TextSymbolizer["label"];
    attributes?: TableAttributes;
    /** erreurs de la règle pour ce symbole, montrées après « Appliquer » */
    errors: SymbolError[];
    onChange: (label: string) => void;
};

/** libellé d’un texte : saisie libre, `{{attribut}}` proposé à la frappe de `{{` ou inséré par la liste (chemin accessible, la liste de `Mentions` n’est pas annoncée) */
export default function LabelField({ label, attributes, errors, onChange }: LabelFieldProps) {
    const { t } = useTranslation("ServiceForm");
    const id = useId();
    const errorId = useId();
    const { classes } = useStyles();
    // liste aussi large que le champ, mesurée à l’ouverture : celle d’antd prend la largeur du bouton
    const [menuWidth, setMenuWidth] = useState<number>();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const mentionsRef = useRef<ComponentRef<typeof Mentions>>(null);
    const names = Object.keys(attributes ?? {});
    const optionLabel = (name: string) => t("styles.symbols.attribute_option", { name, kind: t(`styles.symbols.attribute_${attributes?.[name] ?? "other"}`) });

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
    // table pas encore lue : rien à comparer ; table lue sans attribut utilisable : tout `{{…}}` est inconnu
    const unknown = attributes ? unknownAttributes(text, attributes) : [];
    // attribut inconnu montré à la saisie ; texte vide seulement après « Appliquer »
    const error = unknown.length
        ? t("styles.symbols.unknown_attributes", { names: unknown })
        : errors.some((item) => item.field === "label" && item.code === "required") && !text.trim()
          ? t("styles.symbols.label_required")
          : undefined;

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
                validateStatus={error ? "error" : undefined}
                help={error && <span id={errorId}>{error}</span>}
            >
                <div className={classes.field}>
                    <Mentions
                        id={id}
                        ref={mentionsRef}
                        value={text}
                        rows={1}
                        // modèle `{{attribut}}`, pas du texte à corriger
                        spellCheck={false}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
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
