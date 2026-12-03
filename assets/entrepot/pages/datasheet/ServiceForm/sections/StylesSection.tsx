import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";
import Button from "@codegouvfr/react-dsfr/Button";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { tss } from "tss-react";

import api from "@/entrepot/api";
import { type Language, useLang, useTranslation } from "@/i18n";
import { type ConversionRefusal, type ConversionReport, convertToSld, type StyleLoss } from "@/modules/Style/convertToSld";
import { decodeXml } from "@/modules/Style/decodeXml";
import { saveBlob } from "@/utils/browser";
import { type ServiceFormValues } from "../serviceFormSchema";
import { sldVersion } from "../validateSld";

const STYLE_MAX_SIZE = 5 * 1024 * 1024;

type StyleFileInfo = { sourceName: string } & (
    { kind: "intact"; rewritten?: "encoding" | "declaration" } | { kind: "converted"; sld: string; report: ConversionReport }
);

// fichier du formulaire → fichier choisi : les valeurs du formulaire restent un simple File, le rapport survit à une table décochée puis recochée
const styleFiles = new WeakMap<File, StyleFileInfo>();

type RowRefusal = ConversionRefusal | { code: "too_large" } | { code: "encoding" };

// déclaration XML en UTF-8, ajoutée si absente : sans elle, le serveur prend le fichier pour du HTML
const withUtf8Declaration = (text: string) => {
    if (!/^\s*<\?xml\s/.test(text)) return `<?xml version="1.0" encoding="UTF-8"?>\n${text}`;
    return text.replace(/^(\s*<\?xml\s[^>]*\sencoding\s*=\s*["'])([^"']*)(["'])/, (match, open: string, encoding: string, close: string) =>
        /^utf-8$/i.test(encoding) ? match : `${open}UTF-8${close}`
    );
};

// .qml et SLD 1.1.0 convertis ; un SLD 1.0.0 part intact, réécrit en UTF-8 avec sa déclaration si besoin ; un autre fichier ou un SLD illisible est laissé au schéma
const prepareStyleFile = async (file: File, tableName: string, lang: Language): Promise<{ file: File } | { refusal: RowRefusal; format?: "qml" }> => {
    if (file.size > STYLE_MAX_SIZE) return { refusal: { code: "too_large" } };
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "sld" && extension !== "qml") return { file };

    let bytes: ArrayBuffer;
    try {
        bytes = await file.arrayBuffer();
    } catch {
        // fichier déplacé depuis son choix : le schéma signale un SLD illisible, un QML est refusé ici
        if (extension === "sld") return { file };
        return { refusal: { code: "failed" }, format: "qml" };
    }
    let decoded: ReturnType<typeof decodeXml>;
    try {
        decoded = decodeXml(bytes);
    } catch {
        // encodage inconnu du navigateur ou octets qui ne sont pas dans l’encodage déclaré
        return { refusal: { code: "encoding" } };
    }
    const { text, utf8 } = decoded;
    const version = extension === "sld" ? sldVersion(text) : undefined;
    if (extension === "sld" && version !== "1.1.0") {
        if (version !== "1.0.0") return { file };
        // l’Entrepôt ne publie que l’UTF-8 sans marque
        const rewritten = withUtf8Declaration(text);
        const sent = utf8 && rewritten === text ? file : new File([rewritten], file.name, { type: "application/xml" });
        styleFiles.set(sent, { sourceName: file.name, kind: "intact", rewritten: sent === file ? undefined : utf8 ? "declaration" : "encoding" });
        return { file: sent };
    }

    const result = await convertToSld(text, extension, tableName, lang);
    if ("refusal" in result) return { refusal: result.refusal, format: extension === "qml" ? "qml" : undefined };
    const converted = new File([result.sld], `${tableName}.sld`, { type: "application/xml" });
    styleFiles.set(converted, { sourceName: file.name, kind: "converted", sld: result.sld, report: result.report });
    return { file: converted };
};

type StylesSectionProps = {
    /** modification : entrepôt du flux, pour télécharger le style enregistré d’une table */
    datastoreId?: string;
};

/** un fichier de style par table cochée (WMS vecteur) : SLD 1.0.0 envoyé tel quel, SLD 1.1.0 et QML convertis en SLD 1.0.0 */
export default function StylesSection({ datastoreId }: StylesSectionProps) {
    const { t } = useTranslation("ServiceForm");
    const { control } = useFormContext<ServiceFormValues>();
    const tables = useWatch({ control, name: "tables" });
    const { classes } = useStyles();

    if (!tables.some((table) => table.selected)) {
        return <p className={fr.cx("fr-text--sm")}>{t("styles.no_table")}</p>;
    }

    return (
        <div>
            <p className={fr.cx("fr-label", "fr-mb-1w")}>
                {t("styles.label")}
                <span className={fr.cx("fr-hint-text")}>{t("styles.hint")}</span>
            </p>
            <ul className={classes.rows}>
                {tables.map((table, index) =>
                    table.selected ? (
                        <StyleRow
                            key={table.native_name}
                            index={index}
                            tableName={table.native_name}
                            savedStyle={datastoreId && table.saved_style_id ? { datastoreId, staticId: table.saved_style_id } : undefined}
                        />
                    ) : null
                )}
            </ul>
        </div>
    );
}

type StyleRowProps = {
    index: number;
    tableName: string;
    /** style enregistré, gardé tant qu’aucun nouveau fichier n’est choisi */
    savedStyle?: { datastoreId: string; staticId: string };
};

function StyleRow({ index, tableName, savedStyle }: StyleRowProps) {
    const { t } = useTranslation("ServiceForm");
    const { control } = useFormContext<ServiceFormValues>();
    const { classes } = useStyles();
    const inputRef = useRef<HTMLInputElement>(null);
    const browseRef = useRef<HTMLButtonElement | null>(null);
    const id = useId();
    const { lang } = useLang();
    const [refusal, setRefusal] = useState<{ refusal: RowRefusal; format?: "qml" }>();
    const [converting, setConverting] = useState(false);
    // un choix plus récent ou un retrait rend caduque une conversion en cours
    const attempt = useRef(0);
    // ligne retirée (table décochée, autre donnée source) : sa conversion ne doit plus écrire dans le formulaire
    useEffect(() => () => void attempt.current++, []);
    const download = useMutation({
        mutationFn: async ({ datastoreId, staticId }: { datastoreId: string; staticId: string }) => {
            const sld = await api.statics.download(datastoreId, staticId);
            await saveBlob(new Blob([sld], { type: "application/xml" }), { fileName: `${tableName}.sld`, mimeType: "application/xml", extension: ".sld" });
        },
    });
    // le formulaire revalide au blur après un premier envoi : un choix de fichier vaut un blur
    const setFile = (onChange: (file: File | undefined) => void, onBlur: () => void, file: File | undefined) => {
        onChange(file);
        onBlur();
    };
    const chooseFile = async (onChange: (file: File | undefined) => void, onBlur: () => void, file: File) => {
        const current = ++attempt.current;
        setRefusal(undefined);
        setConverting(true);
        let prepared: Awaited<ReturnType<typeof prepareStyleFile>>;
        try {
            prepared = await prepareStyleFile(file, tableName, lang);
        } catch (error) {
            console.warn("Style file preparation failed", error);
            prepared = { refusal: { code: "failed" } };
        }
        if (current !== attempt.current) return;
        setConverting(false);
        // un fichier refusé laisse en place le dernier style valide
        if ("refusal" in prepared) setRefusal(prepared);
        else setFile(onChange, onBlur, prepared.file);
    };

    return (
        <Controller
            control={control}
            name={`tables.${index}.style`}
            render={({ field, fieldState: { error } }) => {
                const info = field.value && styleFiles.get(field.value);
                return (
                    <li className={classes.row}>
                        <span id={`${id}-table`}>{tableName}</span>
                        <span id={`${id}-file`} className={fr.cx(field.value && "fr-text--bold")}>
                            {info?.sourceName ?? field.value?.name ?? (savedStyle ? t("styles.current") : t("styles.no_file"))}
                            {!field.value && savedStyle && (
                                <Button
                                    type="button"
                                    size="small"
                                    priority="tertiary no outline"
                                    iconId="fr-icon-download-line"
                                    className={fr.cx("fr-ml-1w")}
                                    title={t("styles.download", { table: tableName })}
                                    disabled={download.isPending}
                                    onClick={() => download.mutate(savedStyle)}
                                />
                            )}
                        </span>
                        <span className={classes.actions}>
                            <Button
                                ref={(button: HTMLButtonElement | null) => {
                                    field.ref(button);
                                    browseRef.current = button;
                                }}
                                type="button"
                                size="small"
                                priority={field.value ? "tertiary" : "secondary"}
                                // désactivé, le bouton qui a ouvert le sélecteur perdrait le focus
                                nativeButtonProps={{
                                    "aria-disabled": converting,
                                    "aria-describedby": `${id}-table ${id}-file ${id}-messages${error ? ` ${id}-error` : ""}`,
                                }}
                                onClick={() => !converting && inputRef.current?.click()}
                            >
                                {field.value ? t("styles.change") : t("styles.browse")}
                            </Button>
                            {field.value && (
                                <Button
                                    type="button"
                                    size="small"
                                    priority="tertiary no outline"
                                    iconId="fr-icon-close-line"
                                    title={t("styles.remove", { table: tableName })}
                                    onClick={() => {
                                        attempt.current++;
                                        setConverting(false);
                                        setRefusal(undefined);
                                        setFile(field.onChange, field.onBlur, undefined);
                                        // le bouton cliqué disparaît : le focus revient sur « Parcourir… »
                                        browseRef.current?.focus();
                                    }}
                                />
                            )}
                        </span>
                        <input
                            ref={inputRef}
                            type="file"
                            accept=".sld,.qml"
                            hidden
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                // vidé pour qu’un même fichier choisi à nouveau déclenche encore onChange
                                e.target.value = "";
                                if (file) void chooseFile(field.onChange, field.onBlur, file);
                            }}
                        />
                        <div id={`${id}-messages`} className={classes.messages}>
                            {converting && <output className={fr.cx("fr-text--sm")}>{t("styles.converting")}</output>}
                            {refusal && (
                                <Alert
                                    severity="error"
                                    small
                                    description={
                                        field.value || savedStyle
                                            ? `${refusalMessage(t, refusal.refusal, refusal.format)} ${t("styles.refusal.previous_kept")}`
                                            : refusalMessage(t, refusal.refusal, refusal.format)
                                    }
                                />
                            )}
                            {info?.kind === "intact" && (
                                <Alert
                                    severity="info"
                                    small
                                    description={info.rewritten ? `${t("styles.intact")} ${t(`styles.rewritten.${info.rewritten}`)}` : t("styles.intact")}
                                />
                            )}
                            {info?.kind === "converted" && (
                                <Alert
                                    severity="warning"
                                    small
                                    description={
                                        <>
                                            {t("styles.converted")}
                                            {info.report.keptRules < info.report.sourceRules && (
                                                <>
                                                    {" "}
                                                    {t("styles.rules_lost", {
                                                        lost: info.report.sourceRules - info.report.keptRules,
                                                        total: info.report.sourceRules,
                                                    })}
                                                </>
                                            )}
                                            {info.report.losses.length > 0 && (
                                                <ul className={fr.cx("fr-mb-0")}>
                                                    {[...new Set(info.report.losses.map((loss) => lossMessage(t, loss)))].map((message) => (
                                                        <li key={message}>{message}</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </>
                                    }
                                />
                            )}
                        </div>
                        {info?.kind === "converted" && (
                            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- un bloc défilant doit pouvoir défiler au clavier
                            <pre className={classes.code} tabIndex={0}>
                                <code>{info.sld}</code>
                            </pre>
                        )}
                        {error && (
                            <p id={`${id}-error`} className={fr.cx("fr-error-text", "fr-mt-0")}>
                                {error.message}
                            </p>
                        )}
                        {download.isError && <p className={fr.cx("fr-error-text", "fr-mt-0")}>{t("styles.download_error")}</p>}
                    </li>
                );
            }}
        />
    );
}

type T = ReturnType<typeof useTranslation<"ServiceForm">>["t"];

const refusalMessage = (t: T, refusal: RowRefusal, format?: "qml"): string => {
    switch (refusal.code) {
        case "too_large":
            return t("styles.refusal.too_large");
        case "sld_error":
            return t("styles.refusal.sld_error", { message: refusal.message });
        case "qml_symbol":
            return t("styles.refusal.qml_symbol", { symbol: refusal.symbol });
        case "malformed":
            return format === "qml" ? `${t("styles.refusal.malformed")} ${t("styles.refusal.qml_advice")}` : t("styles.refusal.malformed");
        case "sld_layers":
            return t("styles.refusal.sld_layers");
        case "qml_empty":
            return t("styles.refusal.qml_empty");
        case "nothing_left":
            return [
                t("styles.refusal.nothing_left"),
                ...new Set(refusal.losses.map((loss) => lossMessage(t, loss)).map((message) => (/[.!?]$/.test(message) ? message : `${message}.`))),
                ...(format === "qml" ? [t("styles.refusal.qml_advice")] : []),
            ].join(" ");
        case "encoding":
            return t("styles.refusal.encoding");
        case "failed":
            return t(format === "qml" ? "styles.refusal.qml_failed" : "styles.refusal.failed");
    }
};

const lossMessage = (t: T, loss: StyleLoss): string => {
    const text = "raw" in loss ? loss.raw : t(`styles.loss.${loss.key}`);
    return loss.rule ? t("styles.loss.in_rule", { rule: loss.rule, text }) : text.charAt(0).toUpperCase() + text.slice(1);
};

const useStyles = tss.withName({ StylesSection }).create({
    rows: {
        listStyle: "none",
        margin: 0,
        padding: 0,
    },
    row: {
        display: "grid",
        gridTemplateColumns: "minmax(0, 2fr) minmax(0, 2fr) auto",
        alignItems: "center",
        gap: fr.spacing("2w"),
        padding: `${fr.spacing("1w")} ${fr.spacing("1w")}`,
        borderBottom: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        overflowWrap: "anywhere",
        "& > p, & > div, & > pre": { gridColumn: "1 / -1" },
    },
    // les alertes DSFR s’annoncent seules ; vide, la zone n’ajoute pas d’espace à la ligne
    messages: {
        "&:empty": { display: "none" },
    },
    code: {
        maxHeight: "20rem",
        overflow: "auto",
        margin: 0,
        padding: fr.spacing("1w"),
        backgroundColor: fr.colors.decisions.background.alt.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        fontSize: "0.75rem",
        lineHeight: "1.25rem",
        "& code": { fontSize: "inherit", lineHeight: "inherit" },
    },
    actions: {
        display: "flex",
        gap: fr.spacing("1w"),
        justifyContent: "flex-end",
    },
});
