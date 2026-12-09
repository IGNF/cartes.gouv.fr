import { fr } from "@codegouvfr/react-dsfr";
import { Button, Popconfirm, Segmented, Switch } from "antd";
import { useEffect, useId, useRef } from "react";
import { tss } from "tss-react";

import { moveOnArrowKey, useAnimatedMove, useDragReorder } from "@/hooks/useDragReorder";
import { useTranslation } from "@/i18n";
import { duplicateNode, type FilterError, type FilterGroup, type FilterNode, newCondition, newGroup } from "@/modules/Style/filters";
import { moveItem, removeItem } from "@/modules/Style/styleRules";
import { type TableAttributes } from "@/modules/Style/symbols";
import FilterConditionBlock from "./FilterConditionBlock";
import { useFilterErrorMessage } from "./useFilterErrorMessage";

/** profondeur au-delà de laquelle on n’ajoute plus de groupe ; un filtre importé plus profond reste affiché */
const MAX_DEPTH = 2;

type FilterGroupBlockProps = {
    group: FilterGroup;
    /** 1 pour le groupe racine */
    depth: number;
    index: number;
    /** position dans l’arbre (« 2 ») ; absente pour le groupe racine */
    n?: string;
    attributes?: TableAttributes;
    /** erreurs de tout le filtre, montrées après « Valider » */
    errors: FilterError[];
    active?: boolean;
    offset?: number;
    onChange: (group: FilterGroup) => void;
    onDelete: () => void;
    /** absents pour le groupe racine */
    onDuplicate?: () => void;
    onMove?: (from: number, to: number) => void;
};

/** groupe ET/OU : en-tête (ET/OU, « NON », dupliquer, supprimer), éléments réordonnables, boutons d’ajout */
export default function FilterGroupBlock({
    group,
    depth,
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
}: FilterGroupBlockProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles({ active });
    const message = useFilterErrorMessage();
    const errorId = useId();
    const { children } = group;
    const groupError = errors.find((error) => error.id === group.id && error.field === "group");

    const setChildren = (next: FilterNode[]) => onChange({ ...group, children: next });
    const move = (from: number, to: number) => setChildren(moveItem(children, from, to));
    const { ref, dragIndex, getOffset } = useDragReorder(children.length, move);
    // pas de glissement : la zone qui défile ne le contiendrait pas
    const { announcement, moveWithTransition } = useAnimatedMove(children.length, move, (position, count) => t("styles.filters.moved", { position, count }), {
        transition: false,
    });

    // élément à focaliser après le rendu qui ajoute ou retire un élément
    const focusSelector = useRef<string>(undefined);
    useEffect(() => {
        if (!focusSelector.current) return;
        document.querySelector<HTMLElement>(focusSelector.current)?.focus();
        focusSelector.current = undefined;
    });

    // premier champ du nouvel élément : l’attribut d’une condition, ET/OU d’un groupe
    const focusNode = (node: FilterNode) =>
        node.kind === "condition" ? `[data-filter-id="${node.id}"] input` : `[data-filter-id="${node.id}"] .ant-segmented-item-selected input`;

    const add = (node: FilterNode) => {
        setChildren([...children, node]);
        focusSelector.current = focusNode(node);
    };

    const duplicate = (i: number) => {
        const copy = duplicateNode(children[i]);
        setChildren([...children.slice(0, i + 1), copy, ...children.slice(i + 1)]);
        focusSelector.current = focusNode(copy);
    };

    const remove = (i: number) => {
        // premier bouton de l’élément précédent, sinon du suivant, sinon « Ajouter une condition »
        const neighbour = children[i > 0 ? i - 1 : i + 1];
        setChildren(removeItem(children, i));
        focusSelector.current = neighbour ? `[data-filter-id="${neighbour.id}"] button` : `[data-add-condition="${group.id}"]`;
    };

    const deleteButton = (
        <Button
            type="text"
            aria-label={t("styles.filters.delete_group", { n })}
            title={t("styles.filters.delete_group", { n })}
            icon={<span className={fr.cx("fr-icon-delete-line", "fr-icon--sm")} aria-hidden />}
            onClick={children.length === 0 ? () => onDelete() : undefined}
        />
    );

    return (
        // style en ligne : tss créerait une règle CSS par valeur de décalage
        <div data-filter-id={group.id} className={classes.group} style={{ translate: `0 ${offset}px` }}>
            <div className={classes.header}>
                {onMove && (
                    <Button
                        type="text"
                        data-drag-handle
                        className={classes.handle}
                        aria-label={t("styles.filters.move_group", { n: n ?? String(index + 1) })}
                        title={t("styles.filters.move_group", { n: n ?? String(index + 1) })}
                        icon={<span className={fr.cx("ri-draggable")} aria-hidden />}
                        onKeyDown={(event) => moveOnArrowKey(event, index, onMove)}
                    />
                )}
                {depth > 1 && <p className={fr.cx("fr-text--bold", "fr-mb-0")}>{t("styles.filters.group", { n })}</p>}
                <Segmented<FilterGroup["combinator"]>
                    className={classes.combinator}
                    aria-label={t("styles.filters.combinator", { n })}
                    value={group.combinator}
                    options={[
                        { value: "&&", label: t("styles.filters.and") },
                        { value: "||", label: t("styles.filters.or") },
                    ]}
                    onChange={(combinator) => onChange({ ...group, combinator })}
                />
                <label className={classes.not}>
                    {/* numéro lu seulement : le titre « Groupe n » est déjà affiché */}
                    <Switch size="small" aria-label={t("styles.filters.not", { n })} checked={group.not} onChange={(not) => onChange({ ...group, not })} />
                    {t("styles.filters.not", {})}
                </label>
                <div className={classes.actions}>
                    {onDuplicate && (
                        <Button
                            type="text"
                            aria-label={t("styles.filters.duplicate_group", { n })}
                            title={t("styles.filters.duplicate_group", { n })}
                            icon={<span className={fr.cx("ri-file-copy-line")} aria-hidden />}
                            onClick={() => onDuplicate()}
                        />
                    )}
                    {children.length === 0 ? (
                        deleteButton
                    ) : (
                        <Popconfirm
                            title={t("styles.filters.delete_group_confirm")}
                            okText={t("styles.filters.delete_confirm")}
                            cancelText={t("styles.filters.cancel")}
                            onConfirm={() => onDelete()}
                        >
                            {deleteButton}
                        </Popconfirm>
                    )}
                </div>
            </div>
            {/* les boutons d’ajout restent hors de la liste : le glisser prend chaque enfant direct pour un élément */}
            <div ref={ref} data-drag-list>
                {children.map((child, i) => {
                    const common = {
                        index: i,
                        n: n ? `${n}.${i + 1}` : String(i + 1),
                        attributes,
                        active: dragIndex === i,
                        offset: getOffset(i),
                        onDelete: () => remove(i),
                        onDuplicate: () => duplicate(i),
                        onMove: moveWithTransition,
                    };
                    return child.kind === "condition" ? (
                        <FilterConditionBlock
                            key={child.id}
                            {...common}
                            condition={child}
                            errors={errors.filter((error) => error.id === child.id)}
                            onChange={(next) => setChildren(children.map((item, j) => (j === i ? next : item)))}
                        />
                    ) : (
                        <FilterGroupBlock
                            key={child.id}
                            {...common}
                            group={child}
                            depth={depth + 1}
                            errors={errors}
                            onChange={(next) => setChildren(children.map((item, j) => (j === i ? next : item)))}
                        />
                    );
                })}
            </div>
            <p className={fr.cx("fr-sr-only")} aria-live="polite">
                {announcement}
            </p>
            {groupError && (
                <p id={errorId} className={fr.cx("fr-error-text", "fr-mt-0", "fr-mb-1w")}>
                    {message(groupError)}
                </p>
            )}
            <div className={classes.add}>
                <Button
                    data-add-condition={group.id}
                    aria-label={n ? t("styles.filters.add_condition_to", { n }) : undefined}
                    // le bouton porte l’erreur du groupe vide : la modale y met le focus
                    data-invalid={groupError ? true : undefined}
                    aria-describedby={groupError ? errorId : undefined}
                    icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />}
                    onClick={() => add(newCondition())}
                >
                    {t("styles.filters.add_condition")}
                </Button>
                {depth < MAX_DEPTH && (
                    <>
                        <Button icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />} onClick={() => add(newGroup("&&"))}>
                            {t("styles.filters.add_and_group")}
                        </Button>
                        <Button icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />} onClick={() => add(newGroup("||"))}>
                            {t("styles.filters.add_or_group")}
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}

const useStyles = tss
    .withName({ FilterGroupBlock })
    .withParams<{ active: boolean }>()
    .create(({ active }) => ({
        group: {
            // trait et marges des encarts de licence ; trait en ombre intérieure, une bordure se terminerait en biais contre la bordure du bas
            paddingLeft: fr.spacing("4v"),
            paddingTop: fr.spacing("3v"),
            paddingBottom: fr.spacing("3v"),
            boxShadow: `inset 4px 0 0 ${fr.colors.decisions.border.open.blueFrance.default}`,
            // espacement en bordure transparente : le glisser mesure la hauteur sans les marges
            borderBottom: `${fr.spacing("2w")} solid transparent`,
            backgroundColor: fr.colors.decisions.background.default.grey.default,
            backgroundClip: "padding-box",
            position: "relative",
            zIndex: active ? 1 : 0,
            scale: active ? 1.01 : 1,
        },
        header: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: fr.spacing("1w"),
            marginBottom: fr.spacing("2w"),
        },
        handle: {
            touchAction: "none",
        },
        // option choisie en bleu : le fond gris clair d’antd se distingue mal en thème clair
        combinator: {
            "& .ant-segmented-item-selected, & .ant-segmented-thumb": {
                backgroundColor: fr.colors.decisions.background.actionHigh.blueFrance.default,
                color: fr.colors.decisions.text.inverted.blueFrance.default,
            },
        },
        not: {
            display: "inline-flex",
            alignItems: "center",
            gap: fr.spacing("1v"),
        },
        actions: {
            display: "flex",
            marginInlineStart: "auto",
        },
        add: {
            display: "flex",
            flexWrap: "wrap",
            gap: fr.spacing("1w"),
        },
    }));
