import { fr } from "@codegouvfr/react-dsfr";
import { Button } from "antd";
import { type Symbolizer } from "geostyler-style";
import { tss } from "tss-react";

import { moveOnArrowKey } from "@/hooks/useDragReorder";
import { useTranslation } from "@/i18n";
import { changeKind, isEditableSymbolizer, SYMBOL_KINDS, type SymbolContext, type SymbolError } from "@/modules/Style/symbols";
import FillFields from "./FillFields";
import IconFields from "./IconFields";
import { SelectField } from "./FormFields";
import LineFields from "./LineFields";
import MarkFields from "./MarkFields";
import TextFields from "./TextFields";

type SymbolBlockProps = {
    id: string;
    symbolizer: Symbolizer;
    index: number;
    /** table du style : symbole par défaut d’un changement de type, attributs des libellés */
    context: SymbolContext;
    /** erreurs de la règle pour ce symbole, montrées après « Appliquer » */
    errors: SymbolError[];
    /** bloc saisi par la poignée */
    active: boolean;
    offset: number;
    /** pas de suppression du dernier symbole : une règle sans symbole ne s’écrit pas en SLD */
    deletable: boolean;
    onSymbolizerChange: (symbolizer: Symbolizer) => void;
    onMove: (from: number, to: number) => void;
    onDelete: () => void;
};

/** un symbole non pris en charge (raster, icône sans URL) est gardé tel quel : déplaçable et supprimable, pas modifiable */
export default function SymbolBlock({
    id,
    symbolizer,
    index,
    context,
    errors,
    active,
    offset,
    deletable,
    onSymbolizerChange,
    onMove,
    onDelete,
}: SymbolBlockProps) {
    const { t } = useTranslation("ServiceForm");
    const { classes } = useStyles({ active });
    const n = index + 1;

    return (
        // style en ligne : tss créerait une règle CSS par valeur de décalage
        <div data-symbol-id={id} className={classes.block} style={{ translate: `0 ${offset}px` }}>
            <div className={classes.header}>
                <Button
                    type="text"
                    data-drag-handle
                    className={classes.handle}
                    aria-label={t("styles.symbols.move", { n })}
                    title={t("styles.symbols.move", { n })}
                    icon={<span className={fr.cx("ri-draggable")} aria-hidden />}
                    onKeyDown={(event) => moveOnArrowKey(event, index, onMove)}
                />
                <p className={fr.cx("fr-text--bold", "fr-mb-0")}>{t("styles.symbols.title", { n })}</p>
                {deletable && (
                    <Button
                        type="text"
                        className={classes.delete}
                        aria-label={t("styles.symbols.delete", { n })}
                        title={t("styles.symbols.delete", { n })}
                        icon={<span className={fr.cx("fr-icon-close-line", "fr-icon--sm")} aria-hidden />}
                        onClick={() => onDelete()}
                    />
                )}
            </div>
            {isEditableSymbolizer(symbolizer) ? (
                <>
                    <SelectField
                        label={t("styles.symbols.type")}
                        value={symbolizer.kind}
                        options={SYMBOL_KINDS.map((kind) => ({ value: kind, label: t(`styles.symbols.kind_${kind}`) }))}
                        onChange={(kind) => kind !== symbolizer.kind && onSymbolizerChange(changeKind(symbolizer, kind, context))}
                    />
                    {symbolizer.kind === "Mark" && <MarkFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
                    {symbolizer.kind === "Line" && <LineFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
                    {symbolizer.kind === "Fill" && <FillFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
                    {symbolizer.kind === "Icon" && <IconFields symbolizer={symbolizer} errors={errors} onSymbolizerChange={onSymbolizerChange} />}
                    {symbolizer.kind === "Text" && (
                        <TextFields
                            symbolizer={symbolizer}
                            geometryKind={context.geometryKind}
                            attributes={context.attributes}
                            errors={errors}
                            onSymbolizerChange={onSymbolizerChange}
                        />
                    )}
                </>
            ) : (
                <p className={fr.cx("fr-mb-0")}>{t("styles.symbols.not_editable")}</p>
            )}
        </div>
    );
}

const useStyles = tss
    .withName({ SymbolBlock })
    .withParams<{ active: boolean }>()
    .create(({ active }) => ({
        block: {
            padding: fr.spacing("2w"),
            // espacement en bordure transparente et cadre en ombre : le glisser mesure la hauteur sans les marges
            borderBottom: `${fr.spacing("2w")} solid transparent`,
            backgroundClip: "padding-box",
            boxShadow: `inset 0 0 0 1px ${fr.colors.decisions.border.default.grey.default}`,
            backgroundColor: fr.colors.decisions.background.default.grey.default,
            position: "relative",
            zIndex: active ? 1 : 0,
            scale: active ? 1.01 : 1,
        },
        header: {
            display: "flex",
            alignItems: "center",
            gap: fr.spacing("1w"),
            marginBottom: fr.spacing("2w"),
        },
        handle: {
            touchAction: "none",
        },
        delete: {
            marginInlineStart: "auto",
        },
    }));
