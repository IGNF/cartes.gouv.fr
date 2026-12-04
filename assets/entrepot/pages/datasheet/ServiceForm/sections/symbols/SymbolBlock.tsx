import { fr } from "@codegouvfr/react-dsfr";
import { type Symbolizer } from "geostyler-style";

import { useTranslation } from "@/i18n";
import { changeKind, isEditableSymbolizer, SYMBOL_KINDS } from "@/modules/Style/symbols";
import { SelectField } from "./FormFields";
import FillFields from "./FillFields";
import LineFields from "./LineFields";
import MarkFields from "./MarkFields";

type SymbolBlockProps = {
    symbolizer: Symbolizer;
    onSymbolizerChange: (symbolizer: Symbolizer) => void;
};

/** champs d’un symbole ; un texte ou une icône est gardé tel quel */
export default function SymbolBlock({ symbolizer, onSymbolizerChange }: SymbolBlockProps) {
    const { t } = useTranslation("ServiceForm");
    if (!isEditableSymbolizer(symbolizer)) return <p className={fr.cx("fr-mb-0")}>{t("styles.symbols.not_editable")}</p>;

    return (
        <>
            <SelectField
                label={t("styles.symbols.type")}
                value={symbolizer.kind}
                options={SYMBOL_KINDS.map((kind) => ({ value: kind, label: t(`styles.symbols.kind_${kind}`) }))}
                onChange={(kind) => kind !== symbolizer.kind && onSymbolizerChange(changeKind(symbolizer, kind))}
            />
            {symbolizer.kind === "Mark" && <MarkFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
            {symbolizer.kind === "Line" && <LineFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
            {symbolizer.kind === "Fill" && <FillFields symbolizer={symbolizer} onSymbolizerChange={onSymbolizerChange} />}
        </>
    );
}
