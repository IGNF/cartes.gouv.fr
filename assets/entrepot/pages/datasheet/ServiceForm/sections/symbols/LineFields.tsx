import { Col, Row } from "antd";
import { type LineSymbolizer } from "geostyler-style";

import { useTranslation } from "@/i18n";
import { LINE_CAPS, setProperty } from "@/modules/Style/symbols";
import ColorField from "./ColorField";
import DashField from "./DashField";
import { NumberField, SelectField } from "./FormFields";

type LineFieldsProps = {
    symbolizer: LineSymbolizer;
    onSymbolizerChange: (symbolizer: LineSymbolizer) => void;
};

export default function LineFields({ symbolizer, onSymbolizerChange }: LineFieldsProps) {
    const { t } = useTranslation("ServiceForm");
    const set = <K extends keyof LineSymbolizer>(key: K, value: LineSymbolizer[K] | undefined) => onSymbolizerChange(setProperty(symbolizer, key, value));

    return (
        <>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.line_color")}
                        symbolizer={symbolizer}
                        colorKey="color"
                        opacityKey="opacity"
                        onSymbolizerChange={onSymbolizerChange}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.stroke_width")} value={symbolizer.width} min={0} onChange={(next) => set("width", next)} />
                </Col>
            </Row>
            <DashField value={symbolizer.dasharray} onChange={(dasharray) => set("dasharray", dasharray)} />
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    {/* SLD n’a qu’une terminaison pour les deux bouts de la ligne */}
                    <SelectField
                        label={t("styles.symbols.cap")}
                        value={LINE_CAPS.find((cap) => cap === symbolizer.cap)}
                        options={LINE_CAPS.map((cap) => ({ value: cap, label: t(`styles.symbols.cap_${cap}`) }))}
                        onChange={(cap) => set("cap", cap)}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField
                        label={t("styles.symbols.offset_y")}
                        value={symbolizer.perpendicularOffset}
                        onChange={(next) => set("perpendicularOffset", next)}
                    />
                </Col>
            </Row>
        </>
    );
}
