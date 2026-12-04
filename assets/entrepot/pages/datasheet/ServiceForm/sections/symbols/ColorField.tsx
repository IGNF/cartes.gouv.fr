import { fr } from "@codegouvfr/react-dsfr";
import { Button, ColorPicker, Form } from "antd";
import { useId } from "react";
import { tss } from "tss-react";

import { useTranslation } from "@/i18n";
import { DEFAULT_COLOR, fromColorValue, setProperty, toColorValue } from "@/modules/Style/symbols";

type ColorFieldProps<T extends object> = {
    label: string;
    symbolizer: T;
    colorKey: keyof T & string;
    opacityKey: keyof T & string;
    onSymbolizerChange: (symbolizer: T) => void;
    /** bordure absente : montrée en blanc transparent */
    transparentWhenEmpty?: boolean;
};

/** couleur avec opacité d’un symbole : le `ColorField` de geostyler n’a pas d’alpha */
export default function ColorField<T extends object>({
    label,
    symbolizer,
    colorKey,
    opacityKey,
    onSymbolizerChange,
    transparentWhenEmpty,
}: ColorFieldProps<T>) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles();
    const id = useId();
    // une expression geostyler (valeur lue d’un attribut) est montrée comme une valeur absente
    const values = symbolizer as Record<string, unknown>;
    const stored = typeof values[colorKey] === "string" ? (values[colorKey] as string) : undefined;
    const storedOpacity = typeof values[opacityKey] === "number" ? (values[opacityKey] as number) : undefined;
    const color = stored ?? (transparentWhenEmpty ? "#ffffff" : DEFAULT_COLOR);
    const opacity = storedOpacity ?? (!stored && transparentWhenEmpty ? 0 : 1);
    const percent = Math.round(opacity * 100);
    const value = toColorValue(color, opacity);

    return (
        <Form.Item label={label} htmlFor={id}>
            <ColorPicker
                value={value}
                format="hex"
                disabledFormat
                onChange={(next) => {
                    const picked = fromColorValue(next.toHexString());
                    onSymbolizerChange(setProperty({ ...symbolizer, [colorKey]: picked.color }, opacityKey, picked.opacity as T[keyof T & string] | undefined));
                }}
            >
                <Button
                    id={id}
                    aria-label={t("styles.symbols.color_value", { label, color, opacity: percent })}
                    // couleur en ligne : tss créerait une règle CSS par couleur essayée dans le sélecteur
                    icon={<span className={classes.swatch} style={{ background: value }} />}
                >
                    <span className={fr.cx("fr-text--sm", "fr-mb-0")}>
                        {color} · {percent} %
                    </span>
                </Button>
            </ColorPicker>
        </Form.Item>
    );
}

const useStyles = tss.withName({ ColorField }).create({
    swatch: {
        display: "inline-block",
        width: "1rem",
        height: "1rem",
        boxShadow: `inset 0 0 0 1px ${fr.colors.decisions.border.default.grey.default}`,
    },
});
