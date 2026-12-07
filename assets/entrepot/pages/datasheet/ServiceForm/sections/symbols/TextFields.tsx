import { Col, Row } from "antd";
import { type TextSymbolizer } from "geostyler-style";

import { useTranslation } from "@/i18n";
import {
    type GeometryKind,
    setHaloWidth,
    setProperty,
    setTextOffset,
    type SymbolError,
    type TableAttributes,
    TEXT_FONTS,
    TEXT_PLACEMENTS,
    textOffset,
    textPlacement,
} from "@/modules/Style/symbols";
import ColorField from "./ColorField";
import { NumberField, SelectField } from "./FormFields";
import LabelField from "./LabelField";

type TextFieldsProps = {
    symbolizer: TextSymbolizer;
    geometryKind?: GeometryKind;
    attributes?: TableAttributes;
    errors: SymbolError[];
    onSymbolizerChange: (symbolizer: TextSymbolizer) => void;
};

export default function TextFields({ symbolizer, geometryKind, attributes, errors, onSymbolizerChange }: TextFieldsProps) {
    const { t } = useTranslation("ServiceForm");
    const set = <K extends keyof TextSymbolizer>(key: K, value: TextSymbolizer[K] | undefined) => onSymbolizerChange(setProperty(symbolizer, key, value));
    const placement = textPlacement(symbolizer);
    // police importée hors liste : gardée et montrée telle quelle
    const font = Array.isArray(symbolizer.font) && typeof symbolizer.font[0] === "string" ? symbolizer.font[0] : undefined;
    const fonts: string[] = font === undefined || (TEXT_FONTS as readonly string[]).includes(font) ? [...TEXT_FONTS] : [...TEXT_FONTS, font];

    return (
        <>
            <LabelField label={symbolizer.label} attributes={attributes} errors={errors} onChange={(label) => set("label", label)} />
            <SelectField
                label={t("styles.symbols.font")}
                value={font}
                options={fonts.map((name) => ({
                    value: name,
                    label: (TEXT_FONTS as readonly string[]).includes(name) ? name : t("styles.symbols.font_imported", { font: name }),
                }))}
                onChange={(next) => set("font", [next])}
            />
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.text_color")}
                        symbolizer={symbolizer}
                        colorKey="color"
                        opacityKey="opacity"
                        onSymbolizerChange={onSymbolizerChange}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.size")} value={symbolizer.size} min={0} onChange={(next) => set("size", next)} />
                </Col>
            </Row>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <ColorField
                        label={t("styles.symbols.outline_color")}
                        symbolizer={symbolizer}
                        colorKey="haloColor"
                        opacityKey="haloOpacity"
                        onSymbolizerChange={onSymbolizerChange}
                        transparentWhenEmpty
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField
                        label={t("styles.symbols.stroke_width")}
                        value={symbolizer.haloWidth}
                        min={0}
                        onChange={(next) => onSymbolizerChange(setHaloWidth(symbolizer, next))}
                    />
                </Col>
            </Row>
            {geometryKind === "Line" && (
                <SelectField
                    label={t("styles.symbols.placement")}
                    value={placement}
                    options={TEXT_PLACEMENTS.map((value) => ({ value, label: t(`styles.symbols.placement_${value}`) }))}
                    onChange={(next) => set("placement", next)}
                />
            )}
            {/* le parseur n’écrit ni décalage ni rotation le long d’une ligne : valeurs gardées jusqu’à l’enregistrement */}
            {placement === "point" && (
                <Row gutter={16}>
                    <Col xs={24} sm={12}>
                        <NumberField
                            label={t("styles.symbols.offset_x")}
                            value={textOffset(symbolizer, "x")}
                            onChange={(next) => onSymbolizerChange(setTextOffset(symbolizer, "x", next))}
                        />
                    </Col>
                    <Col xs={24} sm={12}>
                        <NumberField
                            label={t("styles.symbols.offset_y")}
                            value={textOffset(symbolizer, "y")}
                            onChange={(next) => onSymbolizerChange(setTextOffset(symbolizer, "y", next))}
                        />
                    </Col>
                    <Col xs={24} sm={12}>
                        <NumberField
                            label={t("styles.symbols.rotation")}
                            value={symbolizer.rotate}
                            min={-360}
                            max={360}
                            onChange={(next) => set("rotate", next)}
                        />
                    </Col>
                </Row>
            )}
        </>
    );
}
