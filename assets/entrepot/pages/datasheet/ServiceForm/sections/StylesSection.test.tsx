// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type PropsWithChildren, useState } from "react";
import { createRoot } from "react-dom/client";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { serviceFormDefaultValues, type ServiceFormValues } from "../serviceFormSchema";
import StylesSection from "./StylesSection";
import { type TableAttributes } from "@/modules/Style/symbols";

import line10Sld from "@/modules/Style/__fixtures__/line-1.0.0.sld?raw";
import line11Sld from "@/modules/Style/__fixtures__/line-1.1.0.sld?raw";
import fontMarkerQml from "@/modules/Style/__fixtures__/plu-font-marker.qml?raw";

vi.mock("@/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }), useLang: () => ({ lang: "fr" }) }));
vi.mock("@/entrepot/api", () => ({ default: {} }));
vi.mock("@codegouvfr/react-dsfr/useIsDark", () => ({ useIsDark: () => ({ isDark: false }) }));
// type d’objet d’exemple passé à chaque prévisualisation
const previewKinds = vi.hoisted(() => [] as (string | undefined)[]);
// OpenLayers ne dessine pas dans jsdom
vi.mock("geostyler", () => ({
    Renderer: ({ symbolizerKind }: { symbolizerKind?: string }) => {
        previewKinds.push(symbolizerKind);
        return null;
    },
    GeoStylerContext: ({ children }: PropsWithChildren) => children,
    locale: {},
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// colonnes antd selon la largeur d’écran (onglet « Symboles ») : jsdom n’a pas matchMedia
window.matchMedia ??= (query: string) =>
    ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
    }) as unknown as MediaQueryList;

const table = { native_name: "troncon", selected: true, title: "", public_name: "", description: "", keywords: [], featureinfo_attributes: [] };

// le premier chargement de l’éditeur (antd compris) dépasse l’attente de waitFor sur une machine chargée
beforeAll(() => import("./StyleEditor"), 30000);

let unmount: (() => void) | undefined;
afterEach(() => unmount?.());

const renderSection = async (geometries?: Record<string, string>, attributes?: Record<string, TableAttributes>) => {
    let form: UseFormReturn<ServiceFormValues> | undefined;
    let hide = () => {};
    const queryClient = new QueryClient();
    function Harness() {
        form = useForm<ServiceFormValues>({ defaultValues: { ...serviceFormDefaultValues, tables: [table] } });
        const [shown, setShown] = useState(true);
        hide = () => setShown(false);
        return (
            <QueryClientProvider client={queryClient}>
                <FormProvider {...form}>{shown && <StylesSection geometries={geometries} attributes={attributes} />}</FormProvider>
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
    const click = async (label: string, selector = "button") => {
        const element = Array.from(container.querySelectorAll<HTMLElement>(selector)).find(
            (item) => item.title === label || item.textContent?.trim() === label
        );
        if (!element) throw new Error(`no ${selector} ${label}`);
        await act(async () => element.click());
    };
    // l’éditeur est chargé à la demande : React ne l’affiche qu’à la sortie d’un act
    const editorOpened = () =>
        vi.waitFor(async () => {
            await act(async () => {});
            expect(container.querySelector("section")).not.toBeNull();
        });
    return {
        container,
        click,
        editorOpened,
        select,
        selectSlowly,
        hide: () => act(async () => hide()),
        style: () => form?.getValues("tables.0.style"),
        form: () => form,
    };
};

describe("StylesSection", () => {
    it("convertit un SLD 1.1.0 en un fichier <table>.sld, affiche l’avertissement et ouvre l’éditeur", async () => {
        const { container, click, editorOpened, select, style } = await renderSection();

        await select(new File([line11Sld], "cours.sld"));

        expect(style()?.name).toBe("troncon.sld");
        expect(await style()?.text()).toContain('version="1.0.0"');
        expect(container.textContent).toContain("cours.sld");
        expect(container.textContent).toContain("styles.converted");
        await editorOpened();
        await click("styles.editor.code", "label");
        await act(async () => vi.waitFor(() => expect(container.querySelector("pre code")?.textContent).toContain("<Name>troncon</Name>")));

        await click("styles.editor.cancel");
        expect(container.querySelector("section")).toBeNull();
        expect(style()?.name).toBe("troncon.sld");
    });

    it("rend intact un SLD 1.0.0 ouvert puis annulé, avec l’avertissement d’édition", async () => {
        const { container, click, editorOpened, form, select, style } = await renderSection();
        const file = new File([line10Sld], "troncon.sld");
        await select(file);

        await click("styles.edit");
        await editorOpened();
        expect(container.textContent).toContain("styles.edit_lossy");
        expect(container.textContent).not.toContain("styles.intact");

        // sans modification, « Annuler » ferme sans confirmation
        await click("styles.editor.cancel");
        expect(form()?.getValues("tables.0")).not.toHaveProperty("style_draft");
        expect(style()).toBe(file);
        expect(container.textContent).toContain("styles.intact");
        expect(container.textContent).not.toContain("styles.edit_lossy");
    });

    it("garde le fichier converti et son rapport après « Enregistrer » sans modification", async () => {
        const { container, click, editorOpened, select, style } = await renderSection();
        await select(new File([line11Sld], "cours.sld"));
        const converted = style();
        await editorOpened();

        await click("styles.editor.save");
        expect(container.querySelector("section")).toBeNull();
        expect(style()).toBe(converted);
        expect(container.textContent).toContain("styles.converted");
    });

    it("garde le rapport de conversion après « Enregistrer » avec modification", async () => {
        const { container, click, editorOpened, select, style } = await renderSection();
        await select(new File([line11Sld], "cours.sld"));
        const converted = style();
        await editorOpened();

        await click("styles.editor.add");
        await click("styles.editor.save");
        await act(async () => vi.waitFor(() => expect(style()).not.toBe(converted)));
        expect(container.textContent).toContain("styles.converted");
    });

    it("crée un style d’une règle, en ajoute une et l’enregistre en <table>.sld", async () => {
        const { container, click, editorOpened, form, style } = await renderSection();

        await click("styles.create");
        await editorOpened();
        expect(style()).toBeUndefined();
        expect(form()?.getValues("tables.0.style_draft")).toBe(true);
        await click("styles.editor.add");
        await click("styles.editor.save");
        await act(async () => vi.waitFor(() => expect(style()).toBeDefined()));

        const sld = await style()!.text();
        expect(style()?.name).toBe("troncon.sld");
        expect(sld.match(/<(?:\w+:)?Rule>/g)).toHaveLength(2);
        expect(sld).toContain("circle");
        expect(container.querySelector("section")).toBeNull();
        expect(container.textContent).toContain("troncon.sld");
        expect(form()?.getValues("tables.0")).not.toHaveProperty("style_draft");
    });

    it("ferme la modale de règle par Échap sans appliquer la modification", async () => {
        const { click, editorOpened, style } = await renderSection();
        await click("styles.create");
        await editorOpened();

        await click("styles.editor.edit");
        const name = await vi.waitFor(() => {
            const input = document.body.querySelector<HTMLInputElement>(".ant-modal input");
            if (!input) throw new Error("no modal");
            return input;
        });
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(name, "renommée");
            name.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(name.value).toBe("renommée");
        await act(async () => name.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
        // jsdom ne termine pas l’animation : la fermeture est lancée quand elle commence
        expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).not.toBeNull();

        await click("styles.editor.save");
        await act(async () => vi.waitFor(() => expect(style()).toBeDefined()));
        expect(await style()!.text()).not.toContain("renommée");
    });

    describe("modale de règle", () => {
        const openRule = async (attributes?: Record<string, TableAttributes>) => {
            const section = await renderSection(undefined, attributes);
            await section.click("styles.create");
            await section.editorOpened();
            await section.click("styles.editor.edit");
            await vi.waitFor(() => expect(document.body.querySelector(".ant-modal [data-symbol-id]")).not.toBeNull());
            return section;
        };
        const chooseKind = async (kind: string) => {
            const select = document.body.querySelector(".ant-modal [data-symbol-id] .ant-select")!;
            await act(async () => select.querySelector(".ant-select-selector")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
            const option = await vi.waitFor(() => {
                const found = document.body.querySelector<HTMLElement>(`.ant-select-item-option[title="${kind}"]`);
                if (!found) throw new Error("liste fermée");
                return found;
            });
            await act(async () => option.click());
        };
        const modalButton = (label: string) =>
            Array.from(document.body.querySelectorAll<HTMLButtonElement>(".ant-modal button")).find((item) => item.textContent?.trim() === label)!;

        const showTab = async (label: string) => {
            const tab = Array.from(document.body.querySelectorAll<HTMLElement>(".ant-modal .ant-tabs-tab-btn")).find((item) => item.textContent === label)!;
            await act(async () => tab.click());
        };
        const activeTab = () => document.body.querySelector(".ant-modal .ant-tabs-tab-active")?.textContent;
        const scaleInput = (label: string) => {
            const found = Array.from(document.body.querySelectorAll("label")).find((item) => item.textContent?.startsWith(label));
            return document.getElementById(found!.htmlFor) as HTMLInputElement;
        };
        const typeScale = async (label: string, value: string) => {
            const input = scaleInput(label);
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
        };

        it("applique les deux bornes d’échelle à la carte et au SLD", async () => {
            const { container, click, style } = await openRule();
            await showTab("styles.rule_modal.scale");
            await typeScale("styles.scale.min", "25 000");
            await typeScale("styles.scale.max", "100000");
            expect(document.body.querySelector(".ant-modal")?.textContent).toContain("styles.scale.zoom");
            await act(async () => scaleInput("styles.scale.min").dispatchEvent(new FocusEvent("blur")));
            expect(scaleInput("styles.scale.min").value).toBe((25000).toLocaleString("fr"));

            await act(async () => modalButton("styles.rule_modal.apply").click());

            expect(container.textContent).toContain("styles.editor.scales");
            await click("styles.editor.save");
            await act(async () => vi.waitFor(() => expect(style()).toBeDefined()));
            const sld = await style()!.text();
            expect(sld).toContain("<MinScaleDenominator>25000</MinScaleDenominator>");
            expect(sld).toContain("<MaxScaleDenominator>100000</MaxScaleDenominator>");
        });

        it("retire la borne d’un champ vidé", async () => {
            const { container } = await openRule();
            await showTab("styles.rule_modal.scale");
            await typeScale("styles.scale.min", "25000");
            await typeScale("styles.scale.min", "");

            await act(async () => modalButton("styles.rule_modal.apply").click());

            expect(container.textContent).toContain("styles.editor.all_scales");
        });

        it("garde la modale ouverte sur l’onglet « Échelle » avec min ≥ max et met le focus sur « Échelle max. »", async () => {
            await openRule();
            await showTab("styles.rule_modal.symbols");
            await showTab("styles.rule_modal.scale");
            await typeScale("styles.scale.min", "50000");
            await typeScale("styles.scale.max", "50000");
            await showTab("styles.rule_modal.symbols");

            await act(async () => modalButton("styles.rule_modal.apply").click());

            expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).toBeNull();
            expect(activeTab()).toBe("styles.rule_modal.scale");
            expect(document.body.querySelector(".ant-modal")?.textContent).toContain("styles.scale.order");
            const max = scaleInput("styles.scale.max");
            expect(max.getAttribute("aria-invalid")).toBe("true");
            await vi.waitFor(() => expect(document.activeElement).toBe(max));
        });

        it("montre l’onglet « Symboles » d’abord quand les symboles et l’échelle sont en erreur", async () => {
            await openRule();
            await chooseKind("styles.symbols.kind_Icon");
            await showTab("styles.rule_modal.scale");
            await typeScale("styles.scale.min", "50000");
            await typeScale("styles.scale.max", "25000");

            await act(async () => modalButton("styles.rule_modal.apply").click());

            expect(activeTab()).toBe("styles.rule_modal.symbols");
            const source = document.body.querySelector<HTMLInputElement>('.ant-modal input[type="url"]');
            await vi.waitFor(() => expect(document.activeElement).toBe(source));
        });

        it("défait les échelles sur « Annuler »", async () => {
            const { container } = await openRule();
            await showTab("styles.rule_modal.scale");
            await typeScale("styles.scale.max", "25000");

            await act(async () => modalButton("styles.rule_modal.cancel").click());

            expect(container.textContent).toContain("styles.editor.all_scales");
        });

        it("garde la modale ouverte sur « Appliquer » avec une icône sans source et met le focus sur le champ", async () => {
            await openRule();
            await chooseKind("styles.symbols.kind_Icon");

            await act(async () => modalButton("styles.rule_modal.apply").click());

            expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).toBeNull();
            expect(document.body.querySelector(".ant-modal")?.textContent).toContain("styles.symbols.icon_source_required");
            const source = document.body.querySelector<HTMLInputElement>('.ant-modal input[type="url"]');
            await vi.waitFor(() => expect(document.activeElement).toBe(source));
        });

        it("ferme la liste des attributs par Échap sans fermer la modale", async () => {
            await openRule();
            await chooseKind("styles.symbols.kind_Text");
            const textarea = document.body.querySelector<HTMLTextAreaElement>(".ant-modal textarea")!;
            act(() => textarea.focus());

            // rc-mentions ouvre sa liste au relâchement de Maj ou d’AltGr (touches qui tapent `{`), pas à celui de `{`
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(textarea, "{{");
                textarea.setSelectionRange(2, 2);
                textarea.dispatchEvent(new Event("input", { bubbles: true }));
                textarea.dispatchEvent(new KeyboardEvent("keyup", { key: "Shift", bubbles: true }));
            });
            await vi.waitFor(() => expect(document.body.querySelector(".ant-mentions-dropdown:not(.ant-mentions-dropdown-hidden)")).not.toBeNull());

            await act(async () => textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
            expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).toBeNull();
        });

        describe("onglet « Filtres »", () => {
            const modal = () => document.body.querySelector<HTMLElement>(".ant-modal")!;
            const blocks = () => Array.from(modal().querySelectorAll<HTMLElement>(".ant-tabs-tabpane-active [data-filter-id]"));
            const conditions = () => blocks().filter((block) => block.querySelector(":scope > div > p")?.textContent === "styles.filters.condition");
            const fieldIn = (block: HTMLElement, label: string) => {
                const found = Array.from(block.querySelectorAll("label")).find((item) => item.textContent === label);
                return document.getElementById(found!.htmlFor) as HTMLInputElement;
            };
            const type = async (input: HTMLInputElement, value: string) => {
                await act(async () => {
                    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
                    input.dispatchEvent(new Event("input", { bubbles: true }));
                });
            };
            // table sans attributs connus : attribut saisi librement
            const fillCondition = async (block: HTMLElement, attribute: string, value: string) => {
                await type(fieldIn(block, "styles.filters.attribute"), attribute);
                await type(fieldIn(block, "styles.filters.value"), value);
            };
            const savedSld = async (section: Awaited<ReturnType<typeof renderSection>>) => {
                await section.click("styles.editor.save");
                await act(async () => vi.waitFor(() => expect(section.style()).toBeDefined()));
                return section.style()!.text();
            };

            it("enregistre une condition puis un groupe saisis", async () => {
                const section = await openRule();
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_condition").click());
                await fillCondition(conditions()[0], "nature", "Canal");
                // la condition seule passe dans le nouveau groupe
                await act(async () => modalButton("styles.filters.add_or_group").click());
                await act(async () => modalButton("styles.filters.add_condition").click());
                expect(conditions()).toHaveLength(2);
                await fillCondition(conditions()[1], "nature", "Ru");

                await act(async () => modalButton("styles.rule_modal.apply").click());

                expect(section.container.textContent).toContain("styles.editor.filter");
                const sld = await savedSld(section);
                expect(sld).toMatch(/<ogc:Or>[\s\S]*<ogc:Literal>Canal<\/ogc:Literal>[\s\S]*<ogc:Literal>Ru<\/ogc:Literal>[\s\S]*<\/ogc:Or>/);
            });

            it("garde la modale ouverte sur un groupe vide, onglet « Filtres », focus sur « Ajouter une condition »", async () => {
                await openRule();
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_and_group").click());
                await showTab("styles.rule_modal.symbols");

                await act(async () => modalButton("styles.rule_modal.apply").click());

                expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).toBeNull();
                expect(activeTab()).toBe("styles.rule_modal.filters");
                expect(modal().textContent).toContain("styles.filters.group_empty");
                await vi.waitFor(() => expect(document.activeElement).toBe(modalButton("styles.filters.add_condition")));
            });

            it("montre l’onglet « Symboles » d’abord quand les symboles et le filtre sont en erreur", async () => {
                await openRule();
                await chooseKind("styles.symbols.kind_Icon");
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_condition").click());

                await act(async () => modalButton("styles.rule_modal.apply").click());

                expect(activeTab()).toBe("styles.rule_modal.symbols");
                await showTab("styles.rule_modal.filters");
                expect(modal().textContent).toContain("styles.filters.attribute_required");
            });

            it("met le focus sur la liste des attributs d’une condition sans attribut", async () => {
                await openRule({ troncon: { nature: "text" } });
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_condition").click());
                await showTab("styles.rule_modal.symbols");

                await act(async () => modalButton("styles.rule_modal.apply").click());

                expect(activeTab()).toBe("styles.rule_modal.filters");
                const input = fieldIn(conditions()[0], "styles.filters.attribute");
                expect(input.getAttribute("aria-invalid")).toBe("true");
                await vi.waitFor(() => expect(document.activeElement).toBe(input));
            });

            it("défait le filtre sur « Annuler »", async () => {
                const { container } = await openRule();
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_condition").click());
                await fillCondition(conditions()[0], "nature", "Canal");

                await act(async () => modalButton("styles.rule_modal.cancel").click());

                expect(container.textContent).toContain("styles.editor.no_filter");
            });

            it("déplace une condition au clavier dans son groupe", async () => {
                const section = await openRule();
                await showTab("styles.rule_modal.filters");
                await act(async () => modalButton("styles.filters.add_and_group").click());
                await act(async () => modalButton("styles.filters.add_condition").click());
                await act(async () => modalButton("styles.filters.add_condition").click());
                await fillCondition(conditions()[0], "a", "1");
                await fillCondition(conditions()[1], "b", "2");

                const handle = conditions()[0].querySelector<HTMLElement>("[data-drag-handle]")!;
                await act(async () => handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
                expect(fieldIn(conditions()[0], "styles.filters.attribute").value).toBe("b");

                await act(async () => modalButton("styles.rule_modal.apply").click());
                const sld = await savedSld(section);
                expect(sld.indexOf("<ogc:PropertyName>b</ogc:PropertyName>")).toBeLessThan(sld.indexOf("<ogc:PropertyName>a</ogc:PropertyName>"));
            });

            it("applique la règle dont le filtre importé, non modifié, ne passerait pas le contrôle", async () => {
                const section = await renderSection(undefined, { troncon: { actif: "boolean" } });
                const filter =
                    "<ogc:Filter><ogc:PropertyIsEqualTo><ogc:PropertyName>actif</ogc:PropertyName><ogc:Literal>1</ogc:Literal></ogc:PropertyIsEqualTo></ogc:Filter>";
                await section.select(new File([line11Sld.replace("<se:LineSymbolizer>", `${filter}<se:LineSymbolizer>`)], "troncon.sld"));
                await section.editorOpened();
                await section.click("styles.editor.edit");
                await vi.waitFor(() => expect(document.body.querySelector(".ant-modal [data-symbol-id]")).not.toBeNull());

                await act(async () => modalButton("styles.rule_modal.apply").click());

                expect(document.body.querySelector(".ant-modal.ant-zoom-leave")).not.toBeNull();
            });

            it("garde un filtre importé non affichable et le vide par « Remplacer »", async () => {
                const section = await renderSection();
                const filter =
                    '<ogc:Filter><ogc:PropertyIsEqualTo><ogc:Function name="strToLowerCase"><ogc:PropertyName>nature</ogc:PropertyName></ogc:Function><ogc:Literal>canal</ogc:Literal></ogc:PropertyIsEqualTo></ogc:Filter>';
                await section.select(new File([line11Sld.replace("<se:LineSymbolizer>", `${filter}<se:LineSymbolizer>`)], "troncon.sld"));
                await section.editorOpened();
                await section.click("styles.editor.edit");
                await vi.waitFor(() => expect(document.body.querySelector(".ant-modal [data-symbol-id]")).not.toBeNull());
                await showTab("styles.rule_modal.filters");

                expect(modal().textContent).toContain("styles.filters.readonly");
                await act(async () => modalButton("styles.filters.replace").click());
                expect(modalButton("styles.filters.add_condition")).toBeDefined();

                await act(async () => modalButton("styles.rule_modal.apply").click());
                expect(section.container.textContent).toContain("styles.editor.no_filter");
            });
        });
    });

    it("dessine la prévisualisation de la règle sur un objet de la géométrie de la table", async () => {
        const { click, editorOpened } = await renderSection({ troncon: "geometry(MultiLineString)" });
        await click("styles.create");
        await editorOpened();
        previewKinds.length = 0;

        await click("styles.editor.edit");
        await vi.waitFor(() => expect(document.body.querySelector(".ant-modal")).not.toBeNull());
        expect(previewKinds).toContain("Line");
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

    it("ne laisse pas un brouillon modifié bloquer l’envoi après le retrait de la ligne", async () => {
        const { click, editorOpened, form, hide } = await renderSection();
        await click("styles.create");
        await editorOpened();
        expect(form()?.getValues("tables.0.style_draft")).toBe(true);

        await hide();

        expect(form()?.getValues("tables.0")).not.toHaveProperty("style_draft");
    });

    it("réencode en UTF-8 un SLD 1.0.0 dont l’encodage est déclaré", async () => {
        const { container, select, style } = await renderSection();
        const text = line10Sld.replace('encoding="UTF-8"', 'encoding="ISO-8859-1"').replace("<Rule>", "<Rule><Title>Forêt</Title>");

        await select(new File([Uint8Array.from(text, (char) => char.charCodeAt(0))], "troncon.sld"));

        const sent = new Uint8Array((await style()?.arrayBuffer()) ?? new ArrayBuffer(0));
        expect(style()?.name).toBe("troncon.sld");
        expect(new TextDecoder("utf-8", { fatal: true }).decode(sent)).toBe(text.replace('encoding="ISO-8859-1"', 'encoding="UTF-8"'));
        expect(container.textContent).toContain("styles.intact styles.rewritten");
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
        expect(container.textContent).toContain("styles.intact styles.rewritten");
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
