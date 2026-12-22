import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";
import Button from "@codegouvfr/react-dsfr/Button";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { useIsModalOpen } from "@codegouvfr/react-dsfr/Modal/useIsModalOpen";
import { useMutation } from "@tanstack/react-query";
import { type Style } from "geostyler-style";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { tss } from "tss-react";

import api from "@/entrepot/api";
import { type Language, useLang, useTranslation } from "@/i18n";
import {
    type ConversionRefusal,
    type ConversionReport,
    type ConversionResult,
    convertToSld,
    type StyleLoss,
    writeTableSld,
} from "@/modules/Style/convertToSld";
import { decodeXml } from "@/modules/Style/decodeXml";
import { defaultRule, type RuleItem, toRuleItems } from "@/modules/Style/styleRules";
import { type TableAttributes } from "@/modules/Style/symbols";
import { saveBlob } from "@/utils/browser";
import { type ServiceFormValues } from "../serviceFormSchema";
import { sldVersion } from "../validateSld";

// geostyler et OpenLayers chargés seulement à l’ouverture d’un éditeur
const StyleEditor = lazy(() => import("./StyleEditor"));

const STYLE_MAX_SIZE = 5 * 1024 * 1024;

type StyleFileInfo = { sourceName: string } & (
    | { kind: "intact"; rewritten: boolean }
    | { kind: "converted"; style: Style; report: ConversionReport }
    // le rapport de la conversion ou de la relecture reste : ses pertes sont toujours dans le fichier
    | { kind: "edited"; style: Style; report?: RowReport }
);

// fichier du formulaire → fichier choisi : les valeurs du formulaire restent un simple File, le rapport survit à une table décochée puis recochée
const styleFiles = new WeakMap<File, StyleFileInfo>();

type RowRefusal = ConversionRefusal | { code: "too_large" } | { code: "encoding" } | { code: "download" };

/** rapport affiché sur la ligne : conversion au dépôt, ou relecture d’un SLD 1.0.0 pour l’édition */
type RowReport = { intro: "converted" | "edit_lossy"; report: ConversionReport };

const fileReport = (info: StyleFileInfo | undefined): RowReport | undefined =>
    info?.kind === "converted" ? { intro: "converted", report: info.report } : info?.kind === "edited" ? info.report : undefined;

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
        styleFiles.set(sent, { sourceName: file.name, kind: "intact", rewritten: sent !== file });
        return { file: sent };
    }

    const result = await convertToSld(text, extension, tableName, lang);
    if ("refusal" in result) return { refusal: result.refusal, format: extension === "qml" ? "qml" : undefined };
    const converted = new File([result.sld], `${tableName}.sld`, { type: "application/xml" });
    styleFiles.set(converted, { sourceName: file.name, kind: "converted", style: result.style, report: result.report });
    return { file: converted };
};

const lossConfirmModal = createModal({ id: "style-loss-confirm", isOpenedByDefault: false });

/** perte d’un brouillon modifié : retrait du style ou annulation de l’édition */
type LossKind = "remove" | "cancel";

type StylesSectionProps = {
    /** modification : entrepôt du flux, pour télécharger le style enregistré d’une table */
    datastoreId?: string;
    /** type de la colonne géométrique par table, pour le symbole d’un nouveau style */
    geometries?: Readonly<Record<string, string>>;
    /** attributs proposés dans les libellés, par table */
    attributes?: Readonly<Record<string, TableAttributes>>;
};

/** un fichier de style par table cochée (WMS vecteur) : SLD 1.0.0 envoyé tel quel, SLD 1.1.0 et QML convertis en SLD 1.0.0 */
export default function StylesSection({ datastoreId, geometries, attributes }: StylesSectionProps) {
    const { t } = useTranslation("ServiceForm");
    const { control } = useFormContext<ServiceFormValues>();
    const tables = useWatch({ control, name: "tables" });
    const { classes } = useStyles();
    const pendingLoss = useRef<{ discard: () => void; trigger: HTMLElement }>(undefined);
    const [lossKind, setLossKind] = useState<LossKind>("remove");
    const confirmLoss = (kind: LossKind, discard: () => void, trigger: HTMLElement) => {
        pendingLoss.current = { discard, trigger };
        setLossKind(kind);
        lossConfirmModal.open();
    };
    // la modale est ouverte par code : DSFR ne rend pas le focus au bouton ; après confirmation, il a disparu
    useIsModalOpen(lossConfirmModal, {
        onConceal: () => {
            const trigger = pendingLoss.current?.trigger;
            requestAnimationFrame(() => trigger?.isConnected && trigger.focus());
        },
    });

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
                            geometry={geometries?.[table.native_name]}
                            attributes={attributes?.[table.native_name]}
                            confirmLoss={confirmLoss}
                            savedStyle={datastoreId && table.saved_style_id ? { datastoreId, staticId: table.saved_style_id } : undefined}
                        />
                    ) : null
                )}
            </ul>
            {createPortal(
                <lossConfirmModal.Component
                    title={t(`styles.${lossKind}_confirm.title`)}
                    buttons={[
                        { children: t(`styles.${lossKind}_confirm.no`), doClosesModal: true, priority: "secondary" },
                        { children: t(`styles.${lossKind}_confirm.yes`), onClick: () => pendingLoss.current?.discard(), doClosesModal: true },
                    ]}
                >
                    {t("styles.remove_confirm.body")}
                </lossConfirmModal.Component>,
                document.body
            )}
        </div>
    );
}

type StyleRowProps = {
    index: number;
    tableName: string;
    geometry?: string;
    attributes?: TableAttributes;
    /** demande confirmation avant de perdre un brouillon modifié */
    confirmLoss: (kind: LossKind, discard: () => void, trigger: HTMLElement) => void;
    /** style enregistré, gardé tant qu’aucun nouveau fichier n’est choisi */
    savedStyle?: { datastoreId: string; staticId: string };
};

/** style ouvert dans l’éditeur ; le rapport accompagne un SLD 1.0.0 relu pour l’édition */
type Draft = { items: RuleItem[]; dirty: boolean; sourceName: string; report?: RowReport };

function StyleRow({ index, tableName, geometry, attributes, confirmLoss, savedStyle }: StyleRowProps) {
    const { t } = useTranslation("ServiceForm");
    const { control, formState, getValues, setValue, trigger, unregister } = useFormContext<ServiceFormValues>();
    const { classes } = useStyles();
    const inputRef = useRef<HTMLInputElement>(null);
    const browseRef = useRef<HTMLButtonElement | null>(null);
    const editRef = useRef<HTMLButtonElement | null>(null);
    const id = useId();
    const { lang } = useLang();
    const [refusal, setRefusal] = useState<{ refusal: RowRefusal; format?: "qml" }>();
    const [converting, setConverting] = useState(false);
    const [draft, setDraft] = useState<Draft>();
    // un brouillon modifié bloque l’envoi du formulaire, avec une erreur sur la ligne, et marque le formulaire modifié pour la confirmation avant de quitter
    const updateDraft = (next: Draft | undefined) => {
        setDraft(next);
        const dirty = Boolean(next?.dirty);
        if (dirty === Boolean(getValues(`tables.${index}.style_draft`))) return;
        // retirer la clé plutôt que la passer à false : le formulaire redevient égal à ses valeurs initiales
        if (dirty) setValue(`tables.${index}.style_draft`, true, { shouldDirty: true });
        else unregister(`tables.${index}.style_draft`);
        if (formState.isSubmitted) void trigger(`tables.${index}.style`);
    };
    const [saving, setSaving] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    // un choix plus récent ou un retrait rend caduque une conversion en cours
    const attempt = useRef(0);
    // ligne retirée (table décochée, autre donnée source, autre type) : sa conversion n’écrit plus dans le formulaire et son brouillon perdu ne bloque plus l’envoi
    useEffect(
        () => () => {
            attempt.current++;
            unregister(`tables.${index}.style_draft`);
        },
        [index, unregister]
    );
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
        if ("refusal" in prepared) {
            setRefusal(prepared);
            return;
        }
        setFile(onChange, onBlur, prepared.file);
        const info = styleFiles.get(prepared.file);
        if (info?.kind === "converted") updateDraft({ items: toRuleItems(info.style.rules), dirty: false, sourceName: info.sourceName });
    };
    const closeEditor = () => {
        // un enregistrement en cours ne doit plus écrire dans le formulaire
        attempt.current++;
        setSaving(false);
        updateDraft(undefined);
        setSaveFailed(false);
        // l’éditeur disparaît : le focus revient sur « Modifier »
        requestAnimationFrame(() => editRef.current?.focus());
    };
    const create = () =>
        updateDraft({ items: toRuleItems([defaultRule(t("styles.editor.rule_name", { n: 1 }), geometry)]), dirty: true, sourceName: `${tableName}.sld` });
    // un style converti ou édité s’ouvre tel quel ; un SLD 1.0.0, déposé ou publié, est relu par la conversion
    const edit = async (file: File | undefined) => {
        const info = file && styleFiles.get(file);
        if (info && info.kind !== "intact") {
            updateDraft({ items: toRuleItems(info.style.rules), dirty: false, sourceName: info.sourceName });
            return;
        }
        const current = ++attempt.current;
        setRefusal(undefined);
        setConverting(true);
        let text: string | undefined;
        try {
            text = file ? await file.text() : savedStyle ? await api.statics.download(savedStyle.datastoreId, savedStyle.staticId) : "";
        } catch (error) {
            console.warn("Style download failed", error);
        }
        let result: ConversionResult | { refusal: RowRefusal };
        if (text === undefined) {
            // un fichier local illisible relève du message de conversion
            result = { refusal: { code: file ? "failed" : "download" } };
        } else {
            try {
                result = await convertToSld(text, "sld", tableName, lang);
            } catch (error) {
                console.warn("Style reading failed", error);
                result = { refusal: { code: "failed" } };
            }
        }
        if (current !== attempt.current) return;
        setConverting(false);
        if ("refusal" in result) setRefusal({ refusal: result.refusal });
        else {
            const sourceName = info?.sourceName ?? file?.name ?? t("styles.current_name");
            updateDraft({ items: toRuleItems(result.style.rules), dirty: false, sourceName, report: { intro: "edit_lossy", report: result.report } });
        }
    };
    const save = async (onChange: (file: File | undefined) => void, onBlur: () => void, previous: File | undefined) => {
        if (!draft) return;
        // sans modification, le fichier reste tel quel : un SLD 1.0.0 part octet pour octet, un fichier converti garde son rapport
        if (!draft.dirty) {
            closeEditor();
            return;
        }
        const current = ++attempt.current;
        const style: Style = { name: tableName, rules: draft.items.map((item) => item.rule) };
        setSaving(true);
        setSaveFailed(false);
        let sld: string | undefined;
        try {
            sld = await writeTableSld(style, tableName);
        } catch (error) {
            console.warn("Style writing failed", error);
        }
        if (current !== attempt.current) return;
        setSaving(false);
        if (sld === undefined) {
            setSaveFailed(true);
            return;
        }
        const file = new File([sld], `${tableName}.sld`, { type: "application/xml" });
        styleFiles.set(file, {
            sourceName: draft.sourceName,
            kind: "edited",
            style,
            report: draft.report ?? fileReport(previous && styleFiles.get(previous)),
        });
        setFile(onChange, onBlur, file);
        closeEditor();
    };

    return (
        <Controller
            control={control}
            name={`tables.${index}.style`}
            render={({ field, fieldState: { error } }) => {
                const info = field.value && styleFiles.get(field.value);
                // pendant l’édition d’un SLD 1.0.0, le rapport de sa relecture
                const report = draft?.report ?? fileReport(info);
                return (
                    <li className={classes.row}>
                        <span
                            id={`${id}-table`}
                            // « Parcourir… » est masqué pendant l’édition : une erreur du champ met le focus sur la ligne
                            ref={draft ? field.ref : undefined}
                            tabIndex={draft ? -1 : undefined}
                            aria-describedby={draft && error ? `${id}-error` : undefined}
                        >
                            {tableName}
                        </span>
                        <span id={`${id}-file`} className={fr.cx(field.value && "fr-text--bold")}>
                            {info?.sourceName ?? field.value?.name ?? (savedStyle ? t(draft ? "styles.current_name" : "styles.current") : t("styles.no_file"))}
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
                            {!draft && (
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
                            )}
                            {!draft && (
                                <Button
                                    ref={editRef}
                                    type="button"
                                    size="small"
                                    priority="secondary"
                                    title={
                                        field.value || savedStyle
                                            ? t("styles.edit_title", { table: tableName })
                                            : t("styles.create_title", { table: tableName })
                                    }
                                    nativeButtonProps={{ "aria-disabled": converting }}
                                    onClick={() => {
                                        if (converting) return;
                                        if (field.value || savedStyle) void edit(field.value);
                                        else create();
                                    }}
                                >
                                    {field.value || savedStyle ? t("styles.edit") : t("styles.create")}
                                </Button>
                            )}
                            {field.value && (
                                <Button
                                    type="button"
                                    size="small"
                                    priority="tertiary no outline"
                                    iconId="fr-icon-close-line"
                                    title={t("styles.remove", { table: tableName })}
                                    onClick={(event) => {
                                        const remove = () => {
                                            attempt.current++;
                                            setConverting(false);
                                            setSaving(false);
                                            setRefusal(undefined);
                                            updateDraft(undefined);
                                            setSaveFailed(false);
                                            setFile(field.onChange, field.onBlur, undefined);
                                            // le bouton cliqué disparaît : le focus revient sur « Parcourir… »
                                            requestAnimationFrame(() => browseRef.current?.focus());
                                        };
                                        if (draft?.dirty) confirmLoss("remove", remove, event.currentTarget);
                                        else remove();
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
                                        (field.value || savedStyle) && refusal.refusal.code !== "download"
                                            ? `${refusalMessage(t, refusal.refusal, refusal.format)} ${t("styles.refusal.previous_kept")}`
                                            : refusalMessage(t, refusal.refusal, refusal.format)
                                    }
                                />
                            )}
                            {info?.kind === "intact" && !draft && (
                                <Alert
                                    severity="info"
                                    small
                                    description={info.rewritten ? `${t("styles.intact")} ${t("styles.rewritten")}` : t("styles.intact")}
                                />
                            )}
                            {report && <ReportAlert {...report} />}
                        </div>
                        {draft && (
                            <Suspense fallback={<p className={fr.cx("fr-text--sm")}>{t("styles.editor.loading")}</p>}>
                                <StyleEditor
                                    tableName={tableName}
                                    geometry={geometry}
                                    attributes={attributes}
                                    items={draft.items}
                                    onItemsChange={(items) => updateDraft({ ...draft, items, dirty: true })}
                                    saving={saving}
                                    saveFailed={saveFailed}
                                    onSave={() => void save(field.onChange, field.onBlur, field.value)}
                                    onCancel={(trigger) => (draft.dirty ? confirmLoss("cancel", closeEditor, trigger) : closeEditor())}
                                />
                            </Suspense>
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

function ReportAlert({ intro, report }: RowReport) {
    const { t } = useTranslation("ServiceForm");
    return (
        <Alert
            severity="warning"
            small
            description={
                <>
                    {t(intro === "converted" ? "styles.converted" : "styles.edit_lossy")}
                    {report.keptRules < report.sourceRules && (
                        <> {t("styles.rules_lost", { lost: report.sourceRules - report.keptRules, total: report.sourceRules })}</>
                    )}
                    {report.losses.length > 0 && (
                        <ul className={fr.cx("fr-mb-0")}>
                            {[...new Set(report.losses.map((loss) => lossMessage(t, loss)))].map((message) => (
                                <li key={message}>{message}</li>
                            ))}
                        </ul>
                    )}
                </>
            }
        />
    );
}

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
        case "download":
            return t("styles.download_error");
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
        "& > p, & > div, & > section": { gridColumn: "1 / -1" },
    },
    // les alertes DSFR s’annoncent seules ; vide, la zone n’ajoute pas d’espace à la ligne
    messages: {
        "&:empty": { display: "none" },
    },
    actions: {
        display: "flex",
        gap: fr.spacing("1w"),
        justifyContent: "flex-end",
    },
});
