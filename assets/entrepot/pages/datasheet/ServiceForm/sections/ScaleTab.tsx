import { fr } from "@codegouvfr/react-dsfr";
import { Col, Form, InputNumber, Row } from "antd";
import { type ScaleDenominator } from "geostyler-style";
import { useId } from "react";

import { useLang, useTranslation } from "@/i18n";
import { type ScaleError, zoomLevelOf } from "@/modules/Style/styleRules";
import { numberValue, setProperty } from "@/modules/Style/symbols";

type ScaleTabProps = {
    scale?: ScaleDenominator;
    /** erreurs de la règle, montrées après « Valider » */
    errors?: ScaleError[];
    onScaleChange: (scale: ScaleDenominator | undefined) => void;
};

type ScaleFieldProps = {
    label: string;
    hint: string;
    value: number | undefined;
    error?: string;
    onChange: (value: number | undefined) => void;
};

function ScaleField({ label, hint, value, error, onChange }: ScaleFieldProps) {
    const { t } = useTranslation("ServiceForm");
    const { lang } = useLang();
    const id = useId();
    const zoomId = useId();
    const errorId = useId();
    const decimal = (1.5).toLocaleString(lang).charAt(1);

    return (
        <Form.Item
            // aide entre le libellé et le champ, comme le DSFR
            label={
                <span>
                    {label}
                    <span className={fr.cx("fr-hint-text")}>{hint}</span>
                </span>
            }
            htmlFor={id}
            validateStatus={error ? "error" : undefined}
            help={error && <span id={errorId}>{error}</span>}
            extra={value !== undefined && <span id={zoomId}>{t("styles.scale.zoom", { level: zoomLevelOf(value) })}</span>}
        >
            <InputNumber
                id={id}
                value={value}
                min={1}
                step={1}
                prefix={<span aria-hidden>1 :</span>}
                // pendant la saisie, le texte tapé est gardé tel quel : le curseur ne saute pas ; antd passe la valeur en texte malgré son type
                formatter={(next, { userTyping, input }) =>
                    userTyping ? input : String(next ?? "") && Number(next).toLocaleString(lang, { maximumFractionDigits: 20 })
                }
                // l’analyseur d’antd retire les séparateurs de milliers, saisis ou collés
                decimalSeparator={decimal}
                aria-invalid={error ? true : undefined}
                aria-describedby={[value !== undefined && zoomId, error && errorId].filter(Boolean).join(" ") || undefined}
                onChange={(next) => onChange(next ?? undefined)}
                style={{ width: "100%" }}
            />
        </Form.Item>
    );
}

export default function ScaleTab({ scale, errors, onScaleChange }: ScaleTabProps) {
    const { t } = useTranslation("ServiceForm");
    const set = (key: keyof ScaleDenominator, value: number | undefined) => {
        const next = setProperty(scale ?? {}, key, value);
        onScaleChange(Object.keys(next).length > 0 ? next : undefined);
    };

    return (
        <Form layout="vertical" component={false}>
            <p className={fr.cx("fr-hint-text")}>{t("styles.scale.intro")}</p>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ScaleField
                        label={t("styles.scale.min")}
                        hint={t("styles.scale.min_hint")}
                        value={numberValue(scale?.min)}
                        onChange={(next) => set("min", next)}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <ScaleField
                        label={t("styles.scale.max")}
                        hint={t("styles.scale.max_hint")}
                        value={numberValue(scale?.max)}
                        error={errors?.some((error) => error.field === "max") ? t("styles.scale.order") : undefined}
                        onChange={(next) => set("max", next)}
                    />
                </Col>
            </Row>
        </Form>
    );
}
