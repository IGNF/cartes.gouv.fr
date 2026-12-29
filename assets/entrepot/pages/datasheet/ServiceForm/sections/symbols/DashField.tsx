import { fr } from "@codegouvfr/react-dsfr";
import { Button, Col, Form, Row } from "antd";
import { type Expression } from "geostyler-style";
import { useEffect, useId, useRef } from "react";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";
import { fromDashPairs, toDashPairs } from "@/modules/Style/symbols";
import { NumberField } from "./FormFields";

type DashFieldProps = {
    value: Expression<number>[] | undefined;
    onChange: (dasharray: number[] | undefined) => void;
};

/** tirets saisis par paires tiret / espace, écrits à plat dans `dasharray` */
export default function DashField({ value, onChange }: DashFieldProps) {
    const { t } = useTranslation("ServiceForm");
    const id = useId();
    const pairs = toDashPairs(value);
    const dashId = (i: number) => `${id}-dash-${i}`;
    const addId = `${id}-add`;
    const { classes } = useStyles();
    // champ à focaliser une fois la paire ajoutée ou retirée, après le rendu qui la crée ou l’enlève
    const focusId = useRef<string>(undefined);
    useEffect(() => {
        if (!focusId.current) return;
        document.getElementById(focusId.current)?.focus();
        focusId.current = undefined;
    });

    const update = (index: number, part: 0 | 1, next: number | undefined) =>
        onChange(fromDashPairs(pairs.map((pair, i) => (i === index ? (part ? [pair[0], next ?? 0] : [next ?? 0, pair[1]]) : pair))));

    return (
        <fieldset className={classes.fieldset}>
            <legend className={classes.legend}>{t("styles.symbols.dashes")}</legend>
            {pairs.map(([dash, gap], i) => (
                // oxlint-disable-next-line react/no-array-index-key -- une paire n’a pas d’identité : seule sa position compte
                <Row key={i} gutter={16} align="bottom" wrap={false}>
                    <Col flex={1}>
                        <NumberField
                            id={dashId(i)}
                            label={t("styles.symbols.dash", { n: i + 1 })}
                            value={dash}
                            min={0}
                            onChange={(next) => update(i, 0, next)}
                        />
                    </Col>
                    <Col flex={1}>
                        {/* aspect différent du tiret : les deux valeurs de la paire se distinguent */}
                        <NumberField
                            variant="outlined"
                            label={t("styles.symbols.gap", { n: i + 1 })}
                            value={gap}
                            min={0}
                            onChange={(next) => update(i, 1, next)}
                        />
                    </Col>
                    <Col>
                        <Form.Item>
                            <Button
                                type="text"
                                aria-label={t("styles.symbols.dash_remove", { n: i + 1 })}
                                title={t("styles.symbols.dash_remove", { n: i + 1 })}
                                icon={<span className={fr.cx("fr-icon-delete-line", "fr-icon--sm")} aria-hidden />}
                                onClick={() => {
                                    onChange(fromDashPairs(pairs.filter((_, j) => j !== i)));
                                    focusId.current = i > 0 ? dashId(i - 1) : addId;
                                }}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            ))}
            <Button
                id={addId}
                icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />}
                onClick={() => {
                    onChange(fromDashPairs([...pairs, [4, 4]]));
                    focusId.current = dashId(pairs.length);
                }}
            >
                {t("styles.symbols.dash_add")}
            </Button>
        </fieldset>
    );
}

const useStyles = tss.withName({ DashField }).create({
    fieldset: { border: 0, padding: 0, margin: `0 0 ${fr.spacing("3w")}`, minWidth: 0 },
    legend: { padding: `0 0 ${fr.spacing("1w")}` },
});
