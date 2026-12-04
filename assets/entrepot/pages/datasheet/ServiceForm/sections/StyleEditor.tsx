import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";
import Button from "@codegouvfr/react-dsfr/Button";
import ButtonsGroup from "@codegouvfr/react-dsfr/ButtonsGroup";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { useIsModalOpen } from "@codegouvfr/react-dsfr/Modal/useIsModalOpen";
import { SegmentedControl } from "@codegouvfr/react-dsfr/SegmentedControl";
import { type Rule } from "geostyler-style";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { tss } from "tss-react";

import { useAnimatedMove, useDragReorder } from "@/hooks/useDragReorder";
import { useTranslation } from "@/i18n";
import { writeTableSld } from "@/modules/Style/convertToSld";
import { addRule, defaultRule, duplicateRule, moveRule, nextRuleName, removeRule, type RuleItem } from "@/modules/Style/styleRules";
import RuleCard from "./RuleCard";
import RuleModal from "./RuleModal";

export type StyleEditorProps = {
    tableName: string;
    geometry?: string;
    items: RuleItem[];
    onItemsChange: (items: RuleItem[]) => void;
    saving: boolean;
    saveFailed: boolean;
    onSave: () => void;
    /** reçoit le bouton cliqué, qui reprend le focus si l’utilisateur continue l’édition */
    onCancel: (trigger: HTMLElement) => void;
};

/** éditeur du style d’une table, sous sa ligne : le brouillon appartient à la ligne, rien n’est écrit dans le formulaire avant « Enregistrer » */
export default function StyleEditor({ tableName, geometry, items, onItemsChange, saving, saveFailed, onSave, onCancel }: StyleEditorProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles();
    const sectionRef = useRef<HTMLElement>(null);
    // le bouton qui a ouvert l’éditeur disparaît : le focus passe à l’éditeur
    useEffect(() => sectionRef.current?.focus(), []);
    const [view, setView] = useState<"table" | "code">("table");
    // une modale par éditeur : plusieurs tables peuvent avoir le leur ouvert
    const id = useId();
    const ruleModal = useMemo(() => createModal({ id: `style-rule-modal-${id}`, isOpenedByDefault: false }), [id]);
    const [editing, setEditing] = useState<{ index: number; id: string; rule: Rule }>();
    const editButtonId = (itemId: string) => `${id}-rule-${itemId}-edit`;
    // la modale est ouverte par code : DSFR ne connaît pas le bouton à qui rendre le focus
    useIsModalOpen(ruleModal, {
        onConceal: () => editing && requestAnimationFrame(() => document.getElementById(editButtonId(editing.id))?.focus()),
    });
    const move = (from: number, to: number) => onItemsChange(moveRule(items, from, to));
    const { ref, dragIndex, getOffset } = useDragReorder(items.length, move);
    const { announcement, moveWithTransition } = useAnimatedMove(items.length, move, (position, count) => t("styles.editor.moved", { position, count }));
    // code écrit pour une version des règles ; null si l’écriture échoue
    const [written, setWritten] = useState<{ items: RuleItem[]; sld: string | null }>();
    const code = written?.items === items ? written.sld : undefined;

    useEffect(() => {
        if (view !== "code") return;
        let current = true;
        writeTableSld({ name: tableName, rules: items.map((item) => item.rule) }, tableName).then(
            (sld) => current && setWritten({ items, sld }),
            (error) => {
                console.warn("SLD write failed", error);
                if (current) setWritten({ items, sld: null });
            }
        );
        return () => void (current = false);
    }, [view, items, tableName]);

    return (
        <section ref={sectionRef} tabIndex={-1} className={classes.editor} aria-label={t("styles.editor.title", { table: tableName })}>
            <SegmentedControl
                small
                legend={t("styles.editor.view")}
                hideLegend
                className={fr.cx("fr-mb-2w")}
                segments={[
                    {
                        label: t("styles.editor.table"),
                        iconId: "ri-table-line",
                        nativeInputProps: { checked: view === "table", onChange: () => setView("table") },
                    },
                    {
                        label: t("styles.editor.code"),
                        iconId: "ri-code-line",
                        nativeInputProps: { checked: view === "code", onChange: () => setView("code") },
                    },
                ]}
            />
            {view === "table" ? (
                <>
                    <div ref={ref}>
                        {items.map((item, index) => (
                            <RuleCard
                                key={item.id}
                                rule={item.rule}
                                index={index}
                                transitionName={`style-rule-${item.id}`}
                                active={dragIndex === index}
                                offset={getOffset(index)}
                                onMove={moveWithTransition}
                                editButtonId={editButtonId(item.id)}
                                onEdit={() => {
                                    setEditing({ index, id: item.id, rule: item.rule });
                                    ruleModal.open();
                                }}
                                onDuplicate={() =>
                                    onItemsChange(
                                        duplicateRule(items, index, t("styles.editor.copy_name", { name: item.rule.name || t("styles.editor.unnamed") }))
                                    )
                                }
                                onDelete={() => onItemsChange(removeRule(items, index))}
                            />
                        ))}
                    </div>
                    <p className={fr.cx("fr-sr-only")} aria-live="polite">
                        {announcement}
                    </p>
                    <Button
                        type="button"
                        priority="tertiary"
                        iconId="fr-icon-add-line"
                        onClick={() =>
                            onItemsChange(
                                addRule(
                                    items,
                                    defaultRule(
                                        nextRuleName(items, (n) => t("styles.editor.rule_name", { n })),
                                        geometry
                                    )
                                )
                            )
                        }
                    >
                        {t("styles.editor.add")}
                    </Button>
                </>
            ) : code === null ? (
                <Alert severity="error" small description={t("styles.editor.code_failed")} />
            ) : (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- un bloc défilant doit pouvoir défiler au clavier
                <pre className={classes.code} tabIndex={0} aria-busy={code === undefined}>
                    <code>{code}</code>
                </pre>
            )}
            {items.length === 0 && <p className={fr.cx("fr-info-text")}>{t("styles.editor.no_rule")}</p>}
            {saveFailed && <Alert severity="error" small className={fr.cx("fr-mt-2w")} description={t("styles.editor.save_failed")} />}
            <ButtonsGroup
                inlineLayoutWhen="always"
                alignment="right"
                className={fr.cx("fr-mt-2w")}
                buttons={[
                    { children: t("styles.editor.cancel"), priority: "secondary", type: "button", onClick: (event) => onCancel(event.currentTarget) },
                    {
                        children: t("styles.editor.save"),
                        type: "button",
                        disabled: saving || items.length === 0,
                        onClick: () => onSave(),
                    },
                ]}
            />
            <RuleModal
                modal={ruleModal}
                rule={editing?.rule}
                onChange={(rule) => editing && setEditing({ ...editing, rule })}
                onApply={() => {
                    if (!editing || editing.rule === items[editing.index]?.rule) return;
                    onItemsChange(items.map((item, i) => (i === editing.index ? { ...item, rule: editing.rule } : item)));
                }}
            />
        </section>
    );
}

const useStyles = tss.withName({ StyleEditor }).create({
    editor: {
        padding: fr.spacing("2w"),
        backgroundColor: fr.colors.decisions.background.alt.grey.default,
    },
    code: {
        maxHeight: "20rem",
        overflow: "auto",
        margin: 0,
        padding: fr.spacing("1w"),
        backgroundColor: fr.colors.decisions.background.default.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        fontSize: "0.75rem",
        lineHeight: "1.25rem",
        "& code": { fontSize: "inherit", lineHeight: "inherit" },
    },
});
