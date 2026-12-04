import { fr } from "@codegouvfr/react-dsfr";
import { Form } from "antd";
import { type Symbolizer } from "geostyler-style";
import { tss } from "tss-react";

import SymbolBlock from "./SymbolBlock";

type SymbolsTabProps = {
    symbolizers: Symbolizer[];
    onSymbolizersChange: (symbolizers: Symbolizer[]) => void;
};

/** onglet « Symboles » : un bloc par symbole, dans l’ordre de la règle */
export default function SymbolsTab({ symbolizers, onSymbolizersChange }: SymbolsTabProps) {
    const { classes } = useStyles();

    return (
        // libellés au-dessus des champs, sans élément form imbriqué
        <Form layout="vertical" component={false}>
            {symbolizers.map((symbolizer, index) => (
                // oxlint-disable-next-line react/no-array-index-key -- blocs ni ajoutés, ni retirés, ni déplacés pour l’instant
                <div key={index} className={classes.block}>
                    <SymbolBlock
                        symbolizer={symbolizer}
                        onSymbolizerChange={(next) => onSymbolizersChange(symbolizers.map((item, i) => (i === index ? next : item)))}
                    />
                </div>
            ))}
        </Form>
    );
}

const useStyles = tss.withName({ SymbolsTab }).create({
    block: {
        padding: fr.spacing("2w"),
        marginBottom: fr.spacing("2w"),
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
    },
});
