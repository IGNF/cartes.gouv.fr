import { fr } from "@codegouvfr/react-dsfr";
import Button from "@codegouvfr/react-dsfr/Button";
import { Renderer } from "geostyler";
import { CqlParser } from "geostyler-cql-parser";
import { type Rule } from "geostyler-style";
import { type KeyboardEvent } from "react";
import { tss } from "tss-react";

import { useLang, useTranslation } from "@/i18n";

const cqlParser = new CqlParser();

// le lecteur CQL rend le filtre tel quel quand il ne sait pas l’écrire
const filterText = (filter: Rule["filter"]): string | undefined => {
    try {
        const cql = filter && cqlParser.write(filter);
        return typeof cql === "string" ? cql : undefined;
    } catch {
        return undefined;
    }
};

type RuleCardProps = {
    rule: Rule;
    index: number;
    transitionName: string;
    /** carte saisie par la poignée */
    active: boolean;
    offset: number;
    onMove: (from: number, to: number) => void;
    /** identifiant du bouton « Modifier », pour lui rendre le focus à la fermeture de la modale */
    editButtonId: string;
    onEdit: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
};

export default function RuleCard({ rule, index, transitionName, active, offset, onMove, editButtonId, onEdit, onDuplicate, onDelete }: RuleCardProps) {
    const { t } = useTranslation("ServiceForm");
    const { lang } = useLang();
    const { classes } = useStyles({ active });
    const name = rule.name || t("styles.editor.unnamed");
    const cql = filterText(rule.filter);
    // une échelle peut être une expression geostyler : seule une valeur fixe est affichée
    const scale = (value: unknown) => (typeof value === "number" ? value.toLocaleString(lang) : undefined);
    const min = scale(rule.scaleDenominator?.min);
    const max = scale(rule.scaleDenominator?.max);
    const scaleUnreadable = [rule.scaleDenominator?.min, rule.scaleDenominator?.max].some((value) => value !== undefined && typeof value !== "number");

    return (
        // style en ligne : tss créerait une règle CSS par valeur de décalage
        <div className={classes.card} style={{ translate: `0 ${offset}px`, viewTransitionName: transitionName }}>
            <Button
                type="button"
                size="small"
                priority="tertiary no outline"
                iconId="ri-draggable"
                title={t("styles.editor.move", { rule: name })}
                className={classes.handle}
                nativeButtonProps={{
                    "data-drag-handle": true,
                    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
                        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                        if (!step) return;
                        event.preventDefault();
                        onMove(index, index + step);
                    },
                }}
            />
            <div className={classes.preview} aria-hidden>
                <Renderer symbolizers={rule.symbolizers} />
            </div>
            <div>
                <p className={fr.cx("fr-text--bold", "fr-mb-1v")}>{name}</p>
                <p className={fr.cx("fr-text--sm", "fr-mb-0")}>
                    {!rule.filter ? t("styles.editor.no_filter") : cql ? t("styles.editor.filter", { cql }) : t("styles.editor.filter_unreadable")}
                </p>
                <p className={fr.cx("fr-text--sm", "fr-mb-0")}>
                    {scaleUnreadable
                        ? t("styles.editor.scales_unreadable")
                        : min || max
                          ? t("styles.editor.scales", { min, max })
                          : t("styles.editor.all_scales")}
                </p>
            </div>
            <div className={classes.actions}>
                <Button
                    type="button"
                    size="small"
                    priority="tertiary no outline"
                    iconId="fr-icon-edit-line"
                    title={t("styles.editor.edit", { rule: name })}
                    nativeButtonProps={{ id: editButtonId }}
                    onClick={() => onEdit()}
                />
                <Button
                    type="button"
                    size="small"
                    priority="tertiary no outline"
                    iconId="ri-file-copy-line"
                    title={t("styles.editor.duplicate", { rule: name })}
                    onClick={() => onDuplicate()}
                />
                <Button
                    type="button"
                    size="small"
                    priority="tertiary no outline"
                    iconId="fr-icon-delete-line"
                    title={t("styles.editor.delete", { rule: name })}
                    onClick={() => onDelete()}
                />
            </div>
        </div>
    );
}

const useStyles = tss
    .withName({ RuleCard })
    .withParams<{ active: boolean }>()
    .create(({ active }) => ({
        card: {
            display: "grid",
            gridTemplateColumns: "auto auto minmax(0, 1fr) auto",
            alignItems: "center",
            gap: fr.spacing("2w"),
            padding: fr.spacing("1w"),
            // espacement en bordure transparente et cadre en ombre : le glisser mesure la hauteur sans les marges
            borderBottom: `${fr.spacing("1w")} solid transparent`,
            backgroundClip: "padding-box",
            boxShadow: `inset 0 0 0 1px ${fr.colors.decisions.border.default.grey.default}`,
            backgroundColor: fr.colors.decisions.background.default.grey.default,
            overflowWrap: "anywhere",
            position: "relative",
            zIndex: active ? 1 : 0,
            scale: active ? 1.01 : 1,
        },
        handle: {
            touchAction: "none",
        },
        // fond blanc dans les deux thèmes : le symbole est dessiné comme sur la carte
        preview: {
            "& .gs-symbolizer-olrenderer": { width: "4rem", height: "4rem", backgroundColor: "#fff" },
        },
        actions: {
            display: "flex",
            gap: fr.spacing("1v"),
        },
    }));
