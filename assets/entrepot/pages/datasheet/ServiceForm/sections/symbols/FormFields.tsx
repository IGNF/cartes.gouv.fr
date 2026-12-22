import { Form, InputNumber, Select } from "antd";
import { type Expression } from "geostyler-style";
import { useId } from "react";

import { numberValue } from "@/modules/Style/symbols";

type NumberFieldProps = {
    label: string;
    value: Expression<number> | undefined;
    onChange: (value: number | undefined) => void;
    min?: number;
    max?: number;
    id?: string;
    variant?: "filled" | "outlined";
};

/** nombre au pas de 1 aux flèches, décimales acceptées ; vidé, il rend `undefined` */
export function NumberField({ label, value, onChange, min, max, id, variant }: NumberFieldProps) {
    const ownId = useId();
    const inputId = id ?? ownId;
    return (
        <Form.Item label={label} htmlFor={inputId}>
            <InputNumber
                id={inputId}
                value={numberValue(value)}
                min={min}
                max={max}
                step={1}
                variant={variant}
                onChange={(next) => onChange(next ?? undefined)}
                style={{ width: "100%" }}
            />
        </Form.Item>
    );
}

type SelectFieldProps<T extends string> = {
    label: string;
    value: T | undefined;
    options: { value: T; label: string; disabled?: boolean }[];
    onChange: (value: T) => void;
};

export function SelectField<T extends string>({ label, value, options, onChange }: SelectFieldProps<T>) {
    const id = useId();
    return (
        <Form.Item label={label} htmlFor={id}>
            <Select id={id} value={value} options={options} onChange={onChange} />
        </Form.Item>
    );
}
