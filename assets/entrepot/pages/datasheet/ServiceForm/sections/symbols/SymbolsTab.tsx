import { fr } from "@codegouvfr/react-dsfr";
import { Button, Form } from "antd";
import { type Symbolizer } from "geostyler-style";
import { useEffect, useRef, useState } from "react";

import { useAnimatedMove, useDragReorder } from "@/hooks/useDragReorder";
import { useTranslation } from "@/i18n";
import { defaultSymbolizer, moveItem, removeItem, symbolKindOf } from "@/modules/Style/styleRules";
import { type SymbolError, type TableAttributes } from "@/modules/Style/symbols";
import SymbolBlock from "./SymbolBlock";

type SymbolsTabProps = {
    symbolizers: Symbolizer[];
    onSymbolizersChange: (symbolizers: Symbolizer[]) => void;
    /** colonne géométrique de la table : type du symbole ajouté */
    geometry?: string;
    /** attributs de la table, proposés dans les libellés */
    attributes?: TableAttributes;
    /** erreurs de la règle, montrées après « Appliquer » */
    errors?: SymbolError[];
};

const NO_ERRORS: SymbolError[] = [];

/** onglet « Symboles » : un bloc par symbole, dans l’ordre de la règle ; le dernier est dessiné par-dessus les autres */
export default function SymbolsTab({ symbolizers, onSymbolizersChange, geometry, attributes, errors = NO_ERRORS }: SymbolsTabProps) {
    const { t } = useTranslation("ServiceForm");
    // un symbole n’a pas d’identifiant : clés tenues à côté, dans le même ordre ; la modale est recréée à chaque ouverture
    const [ids, setIds] = useState<string[]>(() => symbolizers.map(() => crypto.randomUUID()));
    const update = (next: Symbolizer[], nextIds: string[]) => {
        onSymbolizersChange(next);
        setIds(nextIds);
    };
    const move = (from: number, to: number) => update(moveItem(symbolizers, from, to), moveItem(ids, from, to));
    const { ref, dragIndex, getOffset } = useDragReorder(symbolizers.length, move);
    // pas de glissement : la zone qui défile ne le contiendrait pas
    const { announcement, moveWithTransition } = useAnimatedMove(
        symbolizers.length,
        move,
        (position, count) => t("styles.symbols.moved", { position, count }),
        { transition: false }
    );

    // élément à focaliser après le rendu qui ajoute ou retire un bloc
    const focusSelector = useRef<string>(undefined);
    useEffect(() => {
        if (!focusSelector.current) return;
        document.querySelector<HTMLElement>(focusSelector.current)?.focus();
        focusSelector.current = undefined;
    });

    const add = () => {
        const id = crypto.randomUUID();
        update([...symbolizers, defaultSymbolizer(geometry)], [...ids, id]);
        focusSelector.current = `[data-symbol-id="${id}"] input`;
    };

    const remove = (index: number) => {
        // poignée du bloc précédent, sinon du suivant
        const neighbour = ids[index > 0 ? index - 1 : index + 1];
        update(removeItem(symbolizers, index), removeItem(ids, index));
        focusSelector.current = `[data-symbol-id="${neighbour}"] [data-drag-handle]`;
    };

    return (
        // libellés au-dessus des champs, sans élément form imbriqué
        <Form layout="vertical" component={false}>
            <p className={fr.cx("fr-hint-text")}>{t("styles.symbols.order_hint")}</p>
            <div ref={ref}>
                {symbolizers.map((symbolizer, index) => (
                    <SymbolBlock
                        key={ids[index]}
                        id={ids[index]}
                        symbolizer={symbolizer}
                        index={index}
                        context={{ geometryKind: symbolKindOf(geometry), attributes }}
                        errors={errors.filter((error) => error.index === index)}
                        active={dragIndex === index}
                        offset={getOffset(index)}
                        deletable={symbolizers.length > 1}
                        onSymbolizerChange={(next) => onSymbolizersChange(symbolizers.map((item, i) => (i === index ? next : item)))}
                        onMove={moveWithTransition}
                        onDelete={() => remove(index)}
                    />
                ))}
            </div>
            <p className={fr.cx("fr-sr-only")} aria-live="polite">
                {announcement}
            </p>
            <Button icon={<span className={fr.cx("fr-icon-add-line", "fr-icon--sm")} aria-hidden />} onClick={() => add()}>
                {t("styles.symbols.add")}
            </Button>
        </Form>
    );
}
