import { Col, Row } from "antd";
import { type MarkSymbolizer } from "geostyler-style";

import { useTranslation } from "@/i18n";
import { MARK_SHAPES, numberValue, radiusToSize, setProperty, sizeToRadius, stringValue, toOffset } from "@/modules/Style/symbols";
import ColorField from "./ColorField";
import { NumberField, SelectField } from "./FormFields";

type MarkFieldsProps = {
    symbolizer: MarkSymbolizer;
    onSymbolizerChange: (symbolizer: MarkSymbolizer) => void;
};

export default function MarkFields({ symbolizer, onSymbolizerChange }: MarkFieldsProps) {
    const { t } = useTranslation("ServiceForm");
    const set = <K extends keyof MarkSymbolizer>(key: K, value: MarkSymbolizer[K] | undefined) => onSymbolizerChange(setProperty(symbolizer, key, value));
    const [x, y] = (symbolizer.offset ?? []).map(numberValue);

    return (
        <>
            <SelectField
                label={t("styles.symbols.shape")}
                value={stringValue(symbolizer.wellKnownName)}
                options={MARK_SHAPES.map((shape) => ({ value: shape, label: t(`styles.symbols.shape_${shape}`) }))}
                onChange={(shape) => set("wellKnownName", shape)}
            />
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.mark_color")}
                        symbolizer={symbolizer}
                        colorKey="color"
                        opacityKey="fillOpacity"
                        onSymbolizerChange={onSymbolizerChange}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField
                        label={t("styles.symbols.size")}
                        value={radiusToSize(symbolizer.radius)}
                        min={0}
                        onChange={(size) => set("radius", sizeToRadius(size))}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.offset_x")} value={x} onChange={(next) => set("offset", toOffset(next, y))} />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.offset_y")} value={y} onChange={(next) => set("offset", toOffset(x, next))} />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.rotation")} value={symbolizer.rotate} min={-360} max={360} onChange={(next) => set("rotate", next)} />
                </Col>
            </Row>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.mark_stroke")}
                        symbolizer={symbolizer}
                        colorKey="strokeColor"
                        opacityKey="strokeOpacity"
                        onSymbolizerChange={onSymbolizerChange}
                        transparentWhenEmpty
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField
                        label={t("styles.symbols.stroke_width")}
                        value={symbolizer.strokeWidth}
                        min={0}
                        onChange={(next) => set("strokeWidth", next)}
                    />
                </Col>
            </Row>
        </>
    );
}
