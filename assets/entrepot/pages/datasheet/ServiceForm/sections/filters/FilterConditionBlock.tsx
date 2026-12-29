import { fr } from "@codegouvfr/react-dsfr";
import { Button, Col, Form, Input, Row, Select } from "antd";
import { useId } from "react";
import { tss } from "tss-react";

import { moveOnArrowKey } from "@/hooks/useDragReorder";
import { useTranslation } from "@/i18n";
import { findAttribute, type FilterCondition, type FilterError, isLikeOperator, operatorsFor, setAttribute } from "@/modules/Style/filters";
import { type AttributeKind, type TableAttributes } from "@/modules/Style/symbols";
import { useFilterErrorMessage } from "./useFilterErrorMessage";

type FilterConditionBlockProps = {
    condition: FilterCondition;
    index: number;
    /** position dans l’arbre (« 2.1 ») ; absente pour une condition seule */
    n?: string;
    attributes?: TableAttributes;
    /** erreurs de cette condition, montrées après « Valider » */
    errors: FilterError[];
    /** condition saisie par la poignée */
    active?: boolean;
    offset?: number;
    onChange: (condition: FilterCondition) => void;
    onDelete: () => void;
    /** absents pour une condition seule à la racine */
    onDuplicate?: () => void;
    onMove?: (from: number, to: number) => void;
};

type ValueFieldProps = {
    label: string;
    kind: AttributeKind;
    value: string;
    disabled: boolean;
    error?: string;
    extra?: string;
    /** valeur d’un motif : une espace en bord compte */
    keepSpaces?: boolean;
    onChange: (value: string) => void;
};

function ValueField({ label, kind, value, disabled, error, extra, keepSpaces, onChange }: ValueFieldProps) {
    const { t } = useTranslation("ServiceForm");
    const id = useId();
    const errorId = useId();
    const extraId = useId();
    const describedBy = [error && errorId, extra && extraId].filter(Boolean).join(" ") || undefined;
    const common = { id, disabled, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };

    return (
        <Form.Item
            label={label}
            htmlFor={id}
            validateStatus={error ? "error" : undefined}
            help={error && <span id={errorId}>{error}</span>}
            extra={extra && <span id={extraId}>{extra}</span>}
        >
            {kind === "boolean" ? (
                <Select
                    {...common}
                    value={value || undefined}
                    options={[
                        { value: "true", label: t("styles.filters.true") },
                        { value: "false", label: t("styles.filters.false") },
                    ]}
                    onChange={onChange}
                />
            ) : (
                <Input
                    {...common}
                    // timestamp : date seule, l’heure n’est pas comparée
                    type={kind === "date" || kind === "datetime" ? "date" : "text"}
                    inputMode={kind === "number" ? "decimal" : undefined}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    // espaces retirés en sortie du champ : pendant la frappe, un espace entre deux mots doit rester
                    onBlur={() => !keepSpaces && value !== value.trim() && onChange(value.trim())}
                />
            )}
        </Form.Item>
    );
}

/** condition : attribut et opérateur sur une ligne, valeur dessous ; « entre » en deux champs, listes en étiquettes */
export default function FilterConditionBlock({
    condition,
    index,
    n,
    attributes,
    errors,
    active = false,
    offset = 0,
    onChange,
    onDelete,
    onDuplicate,
    onMove,
}: FilterConditionBlockProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles({ active });
    const message = useFilterErrorMessage();
    const attributeId = useId();
    const attributeErrorId = useId();
    const operatorId = useId();
    const valuesId = useId();
    const valuesErrorId = useId();
    const valuesHintId = useId();
    const { attribute, operator } = condition;
    const known = findAttribute(attributes, attribute);
    const kind = known?.[1] ?? "other";
    const noAttribute = !attribute;
    const errorOf = (field: FilterError["field"]) => {
        const error = errors.find((item) => item.field === field);
        return error && message(error);
    };
    const attributeError = errorOf("attribute");
    const valuesError = errorOf("values");

    // opérateur importé incompatible avec le type : gardé et affiché
    const operators = operatorsFor(kind).includes(operator) ? operatorsFor(kind) : [...operatorsFor(kind), operator];
    const likeHint = isLikeOperator(operator) ? t("styles.filters.like_hint") : undefined;
    const set = (fields: Partial<FilterCondition>) => onChange({ ...condition, ...fields });

    return (
        // style en ligne : tss créerait une règle CSS par valeur de décalage
        <div data-filter-id={condition.id} className={classes.block} style={{ translate: `0 ${offset}px` }}>
            <div className={classes.header}>
                {onMove && (
                    <Button
                        type="text"
                        data-drag-handle
                        className={classes.handle}
                        aria-label={t("styles.filters.move_condition", { n: n ?? String(index + 1) })}
                        title={t("styles.filters.move_condition", { n: n ?? String(index + 1) })}
                        icon={<span className={fr.cx("ri-draggable")} aria-hidden />}
                        onKeyDown={(event) => moveOnArrowKey(event, index, onMove)}
                    />
                )}
                <p className={fr.cx("fr-text--bold", "fr-mb-0")}>{t("styles.filters.condition", { n })}</p>
                <div className={classes.actions}>
                    {onDuplicate && (
                        <Button
                            type="text"
                            aria-label={t("styles.filters.duplicate_condition", { n })}
                            title={t("styles.filters.duplicate_condition", { n })}
                            icon={<span className={fr.cx("ri-file-copy-line")} aria-hidden />}
                            onClick={() => onDuplicate()}
                        />
                    )}
                    <Button
                        type="text"
                        aria-label={t("styles.filters.delete_condition", { n })}
                        title={t("styles.filters.delete_condition", { n })}
                        icon={<span className={fr.cx("fr-icon-delete-line", "fr-icon--sm")} aria-hidden />}
                        onClick={() => onDelete()}
                    />
                </div>
            </div>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <Form.Item
                        label={t("styles.filters.attribute")}
                        htmlFor={attributeId}
                        validateStatus={attributeError ? "error" : undefined}
                        help={attributeError && <span id={attributeErrorId}>{attributeError}</span>}
                    >
                        {attributes ? (
                            <Select
                                id={attributeId}
                                showSearch
                                optionFilterProp="label"
                                placeholder={t("styles.filters.attribute_placeholder")}
                                // nom du fichier gardé tel quel : la casse ne compte pas pour la table
                                value={attribute}
                                options={[
                                    ...Object.entries(attributes).map(([name, attributeKind]) => ({
                                        value: known?.[0] === name ? (attribute as string) : name,
                                        label: t("styles.symbols.attribute_option", { name, kind: t(`styles.symbols.attribute_${attributeKind}`) }),
                                    })),
                                    // attribut absent de la table : affiché pour être remplacé
                                    ...(attribute && !known ? [{ value: attribute, label: attribute }] : []),
                                ]}
                                aria-invalid={attributeError ? true : undefined}
                                aria-describedby={attributeError ? attributeErrorId : undefined}
                                onChange={(name: string) => onChange(setAttribute(condition, name, attributes))}
                            />
                        ) : (
                            // attributs de la table inconnus : saisie libre
                            <Input
                                id={attributeId}
                                value={attribute}
                                aria-invalid={attributeError ? true : undefined}
                                aria-describedby={attributeError ? attributeErrorId : undefined}
                                onChange={(event) => set({ attribute: event.target.value || undefined })}
                                // espaces retirés en sortie du champ, comme les valeurs
                                onBlur={() => attribute !== attribute?.trim() && set({ attribute: attribute?.trim() || undefined })}
                            />
                        )}
                    </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                    <Form.Item label={t("styles.filters.operator")} htmlFor={operatorId}>
                        <Select
                            id={operatorId}
                            disabled={noAttribute}
                            value={operator}
                            options={operators.map((value) => ({ value, label: t(`styles.filters.operator_${value}`) }))}
                            onChange={(next) => set({ operator: next })}
                        />
                    </Form.Item>
                </Col>
            </Row>
            {operator === "in" || operator === "not_in" ? (
                <Form.Item
                    label={t("styles.filters.values")}
                    htmlFor={valuesId}
                    validateStatus={valuesError ? "error" : undefined}
                    help={valuesError && <span id={valuesErrorId}>{valuesError}</span>}
                    extra={<span id={valuesHintId}>{t("styles.filters.values_hint")}</span>}
                >
                    <Select
                        id={valuesId}
                        mode="tags"
                        // pas de liste : Entrée ajoute la valeur saisie
                        open={false}
                        suffixIcon={null}
                        disabled={noAttribute}
                        value={condition.values}
                        aria-invalid={valuesError ? true : undefined}
                        aria-describedby={[valuesError && valuesErrorId, valuesHintId].filter(Boolean).join(" ")}
                        onChange={(values: string[]) => set({ values: [...new Set(values.map((value) => value.trim()).filter(Boolean))] })}
                    />
                </Form.Item>
            ) : operator === "between" ? (
                <Row gutter={16}>
                    <Col xs={24} sm={12}>
                        <ValueField
                            label={t("styles.filters.from")}
                            kind={kind}
                            value={condition.value}
                            disabled={noAttribute}
                            error={errorOf("value")}
                            onChange={(value) => set({ value })}
                        />
                    </Col>
                    <Col xs={24} sm={12}>
                        <ValueField
                            label={t("styles.filters.to")}
                            kind={kind}
                            value={condition.to}
                            disabled={noAttribute}
                            error={errorOf("to")}
                            onChange={(to) => set({ to })}
                        />
                    </Col>
                </Row>
            ) : (
                operator !== "null" &&
                operator !== "not_null" && (
                    <ValueField
                        label={t("styles.filters.value")}
                        kind={kind}
                        value={condition.value}
                        disabled={noAttribute}
                        error={errorOf("value")}
                        extra={likeHint}
                        keepSpaces={isLikeOperator(condition.operator)}
                        onChange={(value) => set({ value })}
                    />
                )
            )}
        </div>
    );
}

const useStyles = tss
    .withName({ FilterConditionBlock })
    .withParams<{ active: boolean }>()
    .create(({ active }) => ({
        block: {
            padding: fr.spacing("2w"),
            // espacement en bordure transparente et cadre en ombre : le glisser mesure la hauteur sans les marges
            borderBottom: `${fr.spacing("2w")} solid transparent`,
            backgroundClip: "padding-box",
            boxShadow: `inset 0 0 0 1px ${fr.colors.decisions.border.default.grey.default}`,
            backgroundColor: fr.colors.decisions.background.default.grey.default,
            position: "relative",
            zIndex: active ? 1 : 0,
            scale: active ? 1.01 : 1,
        },
        header: {
            display: "flex",
            alignItems: "center",
            gap: fr.spacing("1w"),
            marginBottom: fr.spacing("2w"),
        },
        handle: {
            touchAction: "none",
        },
        actions: {
            display: "flex",
            marginInlineStart: "auto",
        },
    }));
