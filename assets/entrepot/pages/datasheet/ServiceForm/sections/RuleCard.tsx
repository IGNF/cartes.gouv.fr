import { fr } from "@codegouvfr/react-dsfr";
import Button from "@codegouvfr/react-dsfr/Button";
import { Renderer } from "geostyler";
import { CqlParser } from "geostyler-cql-parser";
import { type Rule } from "geostyler-style";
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
    onDuplicate: () => void;
    onDelete: () => void;
};

export default function RuleCard({ rule, onDuplicate, onDelete }: RuleCardProps) {
    const { t } = useTranslation("ServiceForm");
    const { lang } = useLang();
    const { classes } = useStyles();
    const name = rule.name || t("styles.editor.unnamed");
    const cql = filterText(rule.filter);
    // une échelle peut être une expression geostyler : seule une valeur fixe est affichée
    const scale = (value: unknown) => (typeof value === "number" ? value.toLocaleString(lang) : undefined);
    const min = scale(rule.scaleDenominator?.min);
    const max = scale(rule.scaleDenominator?.max);

    return (
        <div className={classes.card}>
            <div className={classes.preview} aria-hidden>
                <Renderer symbolizers={rule.symbolizers} />
            </div>
            <div>
                <p className={fr.cx("fr-text--bold", "fr-mb-1v")}>{name}</p>
                <p className={fr.cx("fr-text--sm", "fr-mb-0")}>
                    {!rule.filter ? t("styles.editor.no_filter") : cql ? t("styles.editor.filter", { cql }) : t("styles.editor.filter_unreadable")}
                </p>
                <p className={fr.cx("fr-text--sm", "fr-mb-0")}>{min || max ? t("styles.editor.scales", { min, max }) : t("styles.editor.all_scales")}</p>
            </div>
            <div className={classes.actions}>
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

const useStyles = tss.withName({ RuleCard }).create({
    card: {
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto",
        alignItems: "center",
        gap: fr.spacing("2w"),
        padding: fr.spacing("1w"),
        marginBottom: fr.spacing("1w"),
        backgroundColor: fr.colors.decisions.background.default.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        overflowWrap: "anywhere",
    },
    // fond blanc dans les deux thèmes : le symbole est dessiné comme sur la carte
    preview: {
        "& .gs-symbolizer-olrenderer": { width: "4rem", height: "4rem", backgroundColor: "#fff" },
    },
    actions: {
        display: "flex",
        gap: fr.spacing("1v"),
    },
});
