import { fr } from "@codegouvfr/react-dsfr";
import { Button, Form } from "antd";
import { useEffect, useRef } from "react";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";
import { type FilterError, type FilterNode, filterText, type FilterTree, newCondition, newGroup } from "@/modules/Style/filters";
import { type TableAttributes } from "@/modules/Style/symbols";
import FilterConditionBlock from "./FilterConditionBlock";
import FilterGroupBlock from "./FilterGroupBlock";

type FiltersTabProps = {
    tree: FilterTree;
    attributes?: TableAttributes;
    /** erreurs du filtre, montrées après « Valider » */
    errors?: FilterError[];
    onTreeChange: (tree: FilterTree) => void;
};

const NO_ERRORS: FilterError[] = [];

/** onglet « Filtres » : aucun filtre, une condition seule, un groupe, ou un filtre importé non modifiable */
export default function FiltersTab({ tree, attributes, errors = NO_ERRORS, onTreeChange }: FiltersTabProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles();

    // élément à focaliser après le rendu qui change la racine
    const focusSelector = useRef<string>(undefined);
    useEffect(() => {
        if (!focusSelector.current) return;
        document.querySelector<HTMLElement>(focusSelector.current)?.focus();
        focusSelector.current = undefined;
    });

    const setRoot = (next: FilterTree, focus: string) => {
        onTreeChange(next);
        focusSelector.current = focus;
    };
    const clear = () => setRoot(undefined, "[data-filter-root] button");
    const startWith = (node: FilterNode) =>
        setRoot(node, node.kind === "condition" ? `[data-filter-id="${node.id}"] input` : `[data-filter-id="${node.id}"] .ant-segmented-item-selected input`);

    if (tree?.kind === "readonly") {
        return (
            <div data-filter-root>
                <p className={fr.cx("fr-mb-1w")}>{t("styles.filters.readonly")}</p>
                <p>
                    <code>{filterText(tree.filter) ?? t("styles.editor.filter_unreadable")}</code>
                </p>
                <Button onClick={() => clear()}>{t("styles.filters.replace")}</Button>
            </div>
        );
    }

    return (
        // libellés au-dessus des champs, sans élément form imbriqué
        <Form layout="vertical" component={false}>
            <div data-filter-root>
                {!tree && <p className={fr.cx("fr-hint-text")}>{t("styles.filters.intro")}</p>}
                {tree?.kind === "condition" && (
                    <FilterConditionBlock
                        condition={tree}
                        index={0}
                        attributes={attributes}
                        errors={errors.filter((error) => error.id === tree.id)}
                        onChange={onTreeChange}
                        onDelete={clear}
                    />
                )}
                {tree?.kind === "group" && (
                    <FilterGroupBlock group={tree} depth={1} index={0} attributes={attributes} errors={errors} onChange={onTreeChange} onDelete={clear} />
                )}
                {tree?.kind !== "group" && (
                    <div className={classes.add}>
                        {/* une condition seule passe dans le nouveau groupe : un groupe à un élément s’enregistre comme cet élément */}
                        <Button
                            icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />}
                            onClick={() => startWith(newGroup("&&", tree ? [tree] : []))}
                        >
                            {t("styles.filters.add_and_group")}
                        </Button>
                        <Button
                            icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />}
                            onClick={() => startWith(newGroup("||", tree ? [tree] : []))}
                        >
                            {t("styles.filters.add_or_group")}
                        </Button>
                        {!tree && (
                            <Button icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />} onClick={() => startWith(newCondition())}>
                                {t("styles.filters.add_condition")}
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </Form>
    );
}

const useStyles = tss.withName({ FiltersTab }).create({
    add: {
        display: "flex",
        flexWrap: "wrap",
        gap: fr.spacing("1w"),
    },
});
