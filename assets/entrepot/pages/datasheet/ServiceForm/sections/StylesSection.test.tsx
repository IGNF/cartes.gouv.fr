// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { serviceFormDefaultValues, type ServiceFormValues } from "../serviceFormSchema";
import StylesSection from "./StylesSection";

import line10Sld from "@/modules/Style/__fixtures__/line-1.0.0.sld?raw";
import line11Sld from "@/modules/Style/__fixtures__/line-1.1.0.sld?raw";
import fontMarkerQml from "@/modules/Style/__fixtures__/plu-font-marker.qml?raw";

vi.mock("@/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }), useLang: () => ({ lang: "fr" }) }));
vi.mock("@/entrepot/api", () => ({ default: {} }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const table = { native_name: "troncon", selected: true, title: "", public_name: "", description: "", keywords: [], featureinfo_attributes: [] };

let unmount: (() => void) | undefined;
afterEach(() => unmount?.());

const renderSection = async () => {
    let form: UseFormReturn<ServiceFormValues> | undefined;
    let hide = () => {};
    const queryClient = new QueryClient();
    function Harness() {
        form = useForm<ServiceFormValues>({ defaultValues: { ...serviceFormDefaultValues, tables: [table] } });
        const [shown, setShown] = useState(true);
        hide = () => setShown(false);
        return (
            <QueryClientProvider client={queryClient}>
                <FormProvider {...form}>{shown && <StylesSection />}</FormProvider>
            </QueryClientProvider>
        );
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => root.render(<Harness />));
    unmount = () => act(() => root.unmount());

    const select = async (file: File) => {
        const input = container.querySelector<HTMLInputElement>('input[type="file"]');
        if (!input) throw new Error("no file input");
        Object.defineProperty(input, "files", { value: [file], configurable: true });
        await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
        // la conversion se termine hors du premier rendu
        await act(async () => vi.waitFor(() => expect(container.textContent).not.toContain("styles.converting")));
    };
    // fichier dont la lecture attend release()
    const selectSlowly = async (text: string, name: string) => {
        const file = new File([text], name);
        let release = () => {};
        const read = file.arrayBuffer.bind(file);
        const ready = new Promise<void>((resolve) => (release = resolve));
        Object.defineProperty(file, "arrayBuffer", { value: () => ready.then(read) });
        const input = container.querySelector<HTMLInputElement>('input[type="file"]');
        if (!input) throw new Error("no file input");
        Object.defineProperty(input, "files", { value: [file], configurable: true });
        await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
        return async () => act(async () => release());
    };
    return {
        container,
        select,
        selectSlowly,
        hide: () => act(async () => hide()),
        style: () => form?.getValues("tables.0.style"),
    };
};

describe("StylesSection", () => {
    it("convertit un SLD 1.1.0 en un fichier <table>.sld et affiche l’avertissement", async () => {
        const { container, select, style } = await renderSection();

        await select(new File([line11Sld], "cours.sld"));

        expect(style()?.name).toBe("troncon.sld");
        expect(await style()?.text()).toContain('version="1.0.0"');
        expect(container.textContent).toContain("cours.sld");
        expect(container.textContent).toContain("styles.converted");
        expect(container.querySelector("pre code")?.textContent).toContain("<Name>troncon</Name>");
    });

    it("laisse le champ vide avec l’erreur pour un QML refusé", async () => {
        const { container, select, style } = await renderSection();

        await select(new File([fontMarkerQml], "pct.qml"));

        expect(style()).toBeUndefined();
        expect(container.textContent).toContain("styles.refusal.qml_symbol");
    });

    it("garde le dernier style valide après un fichier refusé", async () => {
        const { container, select, style } = await renderSection();
        const file = new File([line10Sld], "troncon.sld");

        await select(file);
        await select(new File([fontMarkerQml], "pct.qml"));

        expect(style()).toBe(file);
        expect(container.textContent).toContain("styles.refusal.qml_symbol styles.refusal.previous_kept");
    });

    it("n’annonce pas un SLD illisible comme utilisé directement", async () => {
        const { container, select, style } = await renderSection();

        await select(new File(["pas du XML"], "troncon.sld"));

        expect(style()?.name).toBe("troncon.sld");
        expect(container.textContent).not.toContain("styles.intact");
    });

    it("convertit un SLD 1.1.0 en Latin-1 sans perdre ses accents", async () => {
        const { select, style } = await renderSection();
        const text = line11Sld
            .replace('encoding="UTF-8"', 'encoding="ISO-8859-1"')
            .replace(/<se:Name>[^<]*<\/se:Name>(\s*<se:LineSymbolizer)/, "<se:Name>Forêt</se:Name>$1");

        await select(new File([Uint8Array.from(text, (char) => char.charCodeAt(0))], "cours.sld"));

        expect(await style()?.text()).toContain("<Name>Forêt</Name>");
    });

    it("refuse un SLD dont l’encodage est inconnu", async () => {
        const { container, select, style } = await renderSection();

        await select(new File([line10Sld.replace('encoding="UTF-8"', 'encoding="x-inconnu"')], "troncon.sld"));

        expect(style()).toBeUndefined();
        expect(container.textContent).toContain("styles.refusal.encoding");
    });

    it("n’écrit pas une conversion terminée après le retrait de la ligne", async () => {
        const { selectSlowly, hide, style } = await renderSection();
        const release = await selectSlowly(line11Sld, "cours.sld");

        await hide();
        await release();
        await act(async () => new Promise((resolve) => setTimeout(resolve, 100)));

        expect(style()).toBeUndefined();
    });

    it("réencode en UTF-8 un SLD 1.0.0 dont l’encodage est déclaré", async () => {
        const { container, select, style } = await renderSection();
        const text = line10Sld.replace('encoding="UTF-8"', 'encoding="ISO-8859-1"').replace("<Rule>", "<Rule><Title>Forêt</Title>");

        await select(new File([Uint8Array.from(text, (char) => char.charCodeAt(0))], "troncon.sld"));

        const sent = new Uint8Array((await style()?.arrayBuffer()) ?? new ArrayBuffer(0));
        expect(style()?.name).toBe("troncon.sld");
        expect(new TextDecoder("utf-8", { fatal: true }).decode(sent)).toBe(text.replace('encoding="ISO-8859-1"', 'encoding="UTF-8"'));
        expect(container.textContent).toContain("styles.intact styles.rewritten.encoding");
    });

    it("refuse un SLD 1.0.0 qui n’est pas en UTF-8 et ne déclare pas son encodage", async () => {
        const { container, select, style } = await renderSection();
        const text = line10Sld.replace(/^<\?xml[^>]*\?>\s*/, "").replace("<Rule>", "<Rule><Title>Forêt</Title>");

        await select(new File([Uint8Array.from(text, (char) => char.charCodeAt(0))], "troncon.sld"));

        expect(style()).toBeUndefined();
        expect(container.textContent).toContain("styles.refusal.encoding");
    });

    it.each([
        ["sans déclaration", ""],
        ["qui commence par une instruction xml-stylesheet", '<?xml-stylesheet type="text/xsl" href="s.xsl"?>'],
    ])("ajoute la déclaration XML à un SLD 1.0.0 en UTF-8 %s", async (_, prefix) => {
        const { container, select, style } = await renderSection();
        const text = prefix + line10Sld.replace(/^<\?xml[^>]*\?>\s*/, "");

        await select(new File([text], "troncon.sld"));

        expect(await style()?.text()).toBe(`<?xml version="1.0" encoding="UTF-8"?>\n${text}`);
        expect(container.textContent).toContain("styles.intact styles.rewritten.declaration");
    });

    it("écrit UTF-8 dans une déclaration « utf8 »", async () => {
        const { select, style } = await renderSection();

        await select(new File([line10Sld.replace('encoding="UTF-8"', 'encoding="utf8"')], "troncon.sld"));

        expect(await style()?.text()).toBe(line10Sld);
    });

    it("donne le conseil d’export SLD pour un QML mal formé", async () => {
        const { container, select } = await renderSection();

        await select(new File([fontMarkerQml.slice(0, 200)], "pct.qml"));

        expect(container.textContent).toContain("styles.refusal.malformed styles.refusal.qml_advice");
    });

    it("garde le même fichier pour un SLD 1.0.0", async () => {
        const { container, select, style } = await renderSection();
        const file = new File([line10Sld], "troncon.sld");

        await select(file);

        expect(style()).toBe(file);
        expect(container.textContent).toContain("styles.intact");
        expect(container.querySelector("pre")).toBeNull();
    });
});
