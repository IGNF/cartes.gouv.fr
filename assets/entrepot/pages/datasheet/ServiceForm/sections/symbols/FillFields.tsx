import { fr } from "@codegouvfr/react-dsfr";
import { Col, Row } from "antd";
import { type FillSymbolizer, type MarkSymbolizer } from "geostyler-style";

import { useTranslation } from "@/i18n";
import { getPattern, PATTERNS, radiusToSize, setPattern, setProperty, sizeToRadius } from "@/modules/Style/symbols";
import ColorField from "./ColorField";
import DashField from "./DashField";
import { NumberField, SelectField } from "./FormFields";

type FillFieldsProps = {
    symbolizer: FillSymbolizer;
    onSymbolizerChange: (symbolizer: FillSymbolizer) => void;
};

export default function FillFields({ symbolizer, onSymbolizerChange }: FillFieldsProps) {
    const { t } = useTranslation("ServiceForm");
    const set = <K extends keyof FillSymbolizer>(key: K, value: FillSymbolizer[K] | undefined) => onSymbolizerChange(setProperty(symbolizer, key, value));
    const pattern = getPattern(symbolizer);
    // un motif de la liste est toujours un Mark
    const mark = pattern !== "none" && pattern !== "custom" ? (symbolizer.graphicFill as MarkSymbolizer) : undefined;
    const setMark = (next: MarkSymbolizer) => onSymbolizerChange({ ...symbolizer, graphicFill: next });

    return (
        <>
            {pattern === "none" && (
                <ColorField
                    label={t("styles.symbols.fill_color")}
                    symbolizer={symbolizer}
                    colorKey="color"
                    opacityKey="fillOpacity"
                    onSymbolizerChange={onSymbolizerChange}
                />
            )}
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.outline_color")}
                        symbolizer={symbolizer}
                        colorKey="outlineColor"
                        opacityKey="outlineOpacity"
                        onSymbolizerChange={onSymbolizerChange}
                        transparentWhenEmpty
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField
                        label={t("styles.symbols.stroke_width")}
                        value={symbolizer.outlineWidth}
                        min={0}
                        onChange={(next) => set("outlineWidth", next)}
                    />
                </Col>
            </Row>
            <DashField value={symbolizer.outlineDasharray} onChange={(dasharray) => set("outlineDasharray", dasharray)} />
            <SelectField
                label={t("styles.symbols.pattern")}
                value={pattern}
                options={[
                    ...(["none", ...PATTERNS] as const).map((value) => ({ value, label: t(`styles.symbols.pattern_${value}`) })),
                    // motif importé hors liste : gardé tel quel, jamais choisi dans la liste
                    ...(pattern === "custom" ? [{ value: "custom" as const, label: t("styles.symbols.pattern_custom"), disabled: true }] : []),
                ]}
                onChange={(next) => next !== "custom" && onSymbolizerChange(setPattern(symbolizer, next))}
            />
            {mark && (
                <Row gutter={16}>
                    <Col xs={24} sm={12}>
                        <ColorField
                            label={t("styles.symbols.pattern_color")}
                            symbolizer={mark}
                            colorKey="strokeColor"
                            opacityKey="strokeOpacity"
                            onSymbolizerChange={setMark}
                        />
                    </Col>
                    <Col xs={24} sm={12}>
                        <NumberField
                            label={t("styles.symbols.pattern_size")}
                            value={radiusToSize(mark.radius)}
                            min={0}
                            onChange={(size) => setMark(setProperty(mark, "radius", sizeToRadius(size)))}
                        />
                    </Col>
                </Row>
            )}
            {pattern !== "none" && <p className={fr.cx("fr-hint-text")}>{t("styles.symbols.pattern_background_hint")}</p>}
            <p className={fr.cx("fr-hint-text")}>{t("styles.symbols.fill_offset_hint")}</p>
        </>
    );
}
