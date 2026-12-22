import { Col, Form, Input, InputNumber, Row, Slider } from "antd";
import { type IconSymbolizer } from "geostyler-style";
import { useId, useState } from "react";

import { useTranslation } from "@/i18n";
import { fromPercent, hasIconFormat, isGeopfUrl, setProperty, type SymbolError, toPercent } from "@/modules/Style/symbols";
import { NumberField } from "./FormFields";

type IconFieldsProps = {
    symbolizer: IconSymbolizer;
    /** erreurs de la règle pour ce symbole, montrées après « Appliquer » */
    errors: SymbolError[];
    onSymbolizerChange: (symbolizer: IconSymbolizer) => void;
};

export default function IconFields({ symbolizer, errors, onSymbolizerChange }: IconFieldsProps) {
    const { t } = useTranslation("ServiceForm");
    const sourceId = useId();
    const opacityId = useId();
    const messageId = useId();
    // erreur de saisie montrée une fois le champ quitté
    const [touched, setTouched] = useState(false);
    const set = <K extends keyof IconSymbolizer>(key: K, value: IconSymbolizer[K] | undefined) => onSymbolizerChange(setProperty(symbolizer, key, value));

    // une icône sans URL (sprite, expression) n’arrive pas ici : `isEditableSymbolizer`
    const url = typeof symbolizer.image === "string" ? symbolizer.image : "";
    const shown = touched || errors.some((error) => error.field === "image");
    const error = !shown
        ? undefined
        : !url
          ? t("styles.symbols.icon_source_required")
          : !hasIconFormat(url)
            ? t("styles.symbols.icon_source_format")
            : undefined;
    const warning = url && !error && !isGeopfUrl(url) ? t("styles.symbols.icon_source_host") : undefined;
    const percent = toPercent(symbolizer.opacity);

    return (
        <>
            <Form.Item
                label={t("styles.symbols.icon_source")}
                htmlFor={sourceId}
                validateStatus={error ? "error" : warning ? "warning" : undefined}
                help={(error ?? warning) && <span id={messageId}>{error ?? warning}</span>}
            >
                <Input
                    id={sourceId}
                    type="url"
                    value={url}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error || warning ? messageId : undefined}
                    // sans espaces : le parseur déduit le format de la fin de l’URL
                    onChange={(event) => set("image", event.target.value.trim())}
                    onBlur={() => setTouched(true)}
                />
            </Form.Item>
            <Form.Item label={t("styles.symbols.opacity")} htmlFor={opacityId}>
                <Row gutter={16} align="middle">
                    <Col flex="auto">
                        <Slider
                            min={0}
                            max={100}
                            step={1}
                            value={percent}
                            ariaLabelForHandle={t("styles.symbols.opacity")}
                            onChange={(next) => set("opacity", fromPercent(next))}
                        />
                    </Col>
                    <Col flex="6rem">
                        <InputNumber
                            id={opacityId}
                            min={0}
                            max={100}
                            step={1}
                            precision={0}
                            value={percent}
                            onChange={(next) => set("opacity", fromPercent(next ?? undefined))}
                            style={{ width: "100%" }}
                        />
                    </Col>
                </Row>
            </Form.Item>
            <Row gutter={16}>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.size")} value={symbolizer.size} min={0} onChange={(next) => set("size", next)} />
                </Col>
                <Col xs={24} sm={12}>
                    <NumberField label={t("styles.symbols.rotation")} value={symbolizer.rotate} min={-360} max={360} onChange={(next) => set("rotate", next)} />
                </Col>
            </Row>
        </>
    );
}
