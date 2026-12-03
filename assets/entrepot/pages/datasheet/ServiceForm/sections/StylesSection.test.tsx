// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { serviceFormDefaultValues, type ServiceFormValues } from "../serviceFormSchema";
import StylesSection, { useSubmitAfterStyleFiles } from "./StylesSection";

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
    const sent = vi.fn(() => Promise.resolve());
    const queryClient = new QueryClient();
    function Harness() {
        form = useForm<ServiceFormValues>({ defaultValues: { ...serviceFormDefaultValues, tables: [table] } });
        const [shown, setShown] = useState(true);
        hide = () => setShown(false);
        const onSubmit = useSubmitAfterStyleFiles(sent);
        return (
            <QueryClientProvider client={queryClient}>
                <FormProvider {...form}>
                    <form onSubmit={onSubmit}>{shown && <StylesSection />}</form>
                </FormProvider>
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
    const submit = () => act(async () => container.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    return {
        container,
        select,
        selectSlowly,
        submit,
        sent,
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

    it("envoie une seule fois le formulaire, après la conversion en cours", async () => {
        const { selectSlowly, submit, sent, style } = await renderSection();
        const release = await selectSlowly(line11Sld, "cours.sld");

        await submit();
        await submit();
        expect(sent).not.toHaveBeenCalled();
        await release();

        await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
        expect(style()?.name).toBe("troncon.sld");
    });

    it("n’envoie pas le formulaire si le fichier en cours de conversion est refusé", async () => {
        const { container, selectSlowly, submit, sent } = await renderSection();
        const release = await selectSlowly(fontMarkerQml, "pct.qml");

        await submit();
        await release();

        await vi.waitFor(() => expect(container.textContent).toContain("styles.refusal.qml_symbol"));
        expect(sent).not.toHaveBeenCalled();
    });

    it("n’écrit pas une conversion terminée après le retrait de la ligne", async () => {
        const { selectSlowly, hide, style } = await renderSection();
        const release = await selectSlowly(line11Sld, "cours.sld");

        await hide();
        await release();
        await act(async () => new Promise((resolve) => setTimeout(resolve, 100)));

        expect(style()).toBeUndefined();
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
