import { fr } from "@codegouvfr/react-dsfr";
import Button from "@codegouvfr/react-dsfr/Button";
import Input from "@codegouvfr/react-dsfr/Input";
import { tss } from "tss-react";
import { useFormContext } from "react-hook-form";
import { InputHTMLAttributes, KeyboardEvent } from "react";
import { get } from "@/utils";
import Select, { SelectProps } from "@codegouvfr/react-dsfr/SelectNext";

export interface KeyValue {
    key?: string;
    value: string | null;
}

export type KeyValues = KeyValue[];

interface KeyValueListProps {
    index: number;
    transitionName: string;
    active: boolean;
    offset: number;
    name: string;
    onMove: (from: number, to: number) => void;
    onRemove: (index: number) => void;
    valueInputProps?: InputHTMLAttributes<HTMLInputElement>;
    valueOptions?: SelectProps.Option[];
    valueType?: "textInput" | "select";
}

function KeyValueItem(props: KeyValueListProps) {
    const { index, transitionName, active, offset, name, onMove, onRemove, valueInputProps, valueOptions = [], valueType = "textInput" } = props;
    const { classes, cx } = useStyles({ active });
    const {
        formState: { errors },
        register,
        watch,
    } = useFormContext();
    const useKeys = Boolean(watch(`${name}.useKeys`));
    const errorMessage = (field: "key" | "value") => {
        const message = get(errors, `${name}.values.${index}.${field}.message`);
        return typeof message === "string" ? message : undefined;
    };
    const keyError = errorMessage("key");
    const valueError = errorMessage("value");

    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (step) {
            event.preventDefault();
            onMove(index, index + step);
        }
    }

    function handleRemove(index: number) {
        return () => onRemove(index);
    }

    return (
        // style en ligne : tss créerait une règle CSS par valeur de décalage
        <div className={cx(fr.cx("fr-pb-1w"), classes.row, classes.drag)} style={{ translate: `0 ${offset}px`, viewTransitionName: transitionName }}>
            <div>
                <Button
                    title="Ordonner"
                    priority={"tertiary no outline"}
                    iconId={"ri-draggable"}
                    className={classes.handle}
                    nativeButtonProps={{ "data-drag-handle": true, onKeyDown: handleKeyDown }}
                    type="button"
                />
            </div>
            {useKeys && (
                <div className={classes.cell}>
                    <Input
                        label="Clé"
                        nativeInputProps={register(`${name}.values.${index}.key`)}
                        state={keyError ? "error" : "default"}
                        stateRelatedMessage={keyError}
                    />
                </div>
            )}
            <div className={classes.cell}>
                {valueType === "textInput" && (
                    <Input
                        label="Valeur"
                        nativeInputProps={{
                            ...valueInputProps,
                            ...register(`${name}.values.${index}.value`),
                        }}
                        state={valueError ? "error" : "default"}
                        stateRelatedMessage={valueError}
                    />
                )}
                {valueType === "select" && (
                    <Select
                        label="Valeur"
                        placeholder="Select an option"
                        nativeSelectProps={register(`${name}.values.${index}.value`)}
                        options={valueOptions}
                        state={valueError ? "error" : "default"}
                        stateRelatedMessage={valueError}
                    />
                )}
            </div>
            <div>
                <Button title="Supprimer" priority={"tertiary no outline"} iconId={"fr-icon-delete-line"} onClick={handleRemove(index)} />
            </div>
        </div>
    );
}

export default KeyValueItem;

const useStyles = tss.withParams<{ active: boolean }>().create(({ active }) => ({
    drag: {
        position: "relative",
        zIndex: active ? 1 : 0,
        scale: active ? 1.01 : 1,
    },
    handle: {
        touchAction: "none",
    },
    row: {
        display: "flex",
        gap: "1.5rem",
        alignItems: "center",
    },
    cell: {
        display: "flex",
        flexDirection: "column",
        flex: 1,
        height: "104px",
    },
}));
