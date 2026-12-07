// @vitest-environment jsdom
import { type Symbolizer } from "geostyler-style";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type TableAttributes } from "@/modules/Style/symbols";
import SymbolsTab from "./SymbolsTab";

vi.mock("@/i18n", () => ({
    useTranslation: () => ({ t: (key: string, params?: object) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// colonnes antd selon la largeur d’écran : jsdom n’a pas matchMedia
window.matchMedia ??= (query: string) =>
    ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
    }) as unknown as MediaQueryList;

let unmount: (() => void) | undefined;
afterEach(() => unmount?.());

const renderTab = async (
    initial: Symbolizer[],
    { geometry = "geometry(MultiPolygon)", attributes }: { geometry?: string; attributes?: TableAttributes } = {}
) => {
    let symbolizers = initial;
    function Harness() {
        const [value, setValue] = useState(initial);
        symbolizers = value;
        return <SymbolsTab symbolizers={value} onSymbolizersChange={setValue} geometry={geometry} attributes={attributes} />;
    }
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(<Harness />));
    unmount = () => {
        act(() => root.unmount());
        container.remove();
    };
    return { container, symbolizers: () => symbolizers };
};

const button = (container: HTMLElement, name: string) => {
    const found = Array.from(container.querySelectorAll("button")).find(
        (item) => item.getAttribute("aria-label") === name || item.textContent?.trim() === name
    );
    if (!found) throw new Error(`no button ${name}`);
    return found;
};
const translated = (key: string, params: object) => `${key} ${JSON.stringify(params)}`;
const blockOf = (element: Element | null) => element?.closest("[data-symbol-id]");
const kinds = (symbolizers: Symbolizer[]) => symbolizers.map((symbolizer) => symbolizer.kind);

const labels = (container: HTMLElement) => Array.from(container.querySelectorAll("label")).map((label) => label.textContent);

describe("SymbolsTab", () => {
    it("affiche un bloc par symbole dans l’ordre de la règle, avec les champs de son type", async () => {
        const { container } = await renderTab([
            { kind: "Fill", color: "#18753c" },
            { kind: "Line", color: "#e1000f", width: 2 },
            { kind: "Mark", wellKnownName: "circle", color: "#000091", radius: 5 },
        ]);

        const shown = labels(container);
        const index = (label: string) => shown.indexOf(label);
        expect(index("styles.symbols.fill_color")).toBeLessThan(index("styles.symbols.line_color"));
        expect(index("styles.symbols.line_color")).toBeLessThan(index("styles.symbols.mark_color"));
    });

    it("relie chaque libellé visible à son champ", async () => {
        const { container } = await renderTab([{ kind: "Mark", wellKnownName: "circle", color: "#000091", radius: 5 }]);

        for (const label of container.querySelectorAll("label")) {
            expect(label.htmlFor, label.textContent ?? "").not.toBe("");
            expect(document.getElementById(label.htmlFor), label.textContent ?? "").not.toBeNull();
        }
    });

    it("nomme le bouton couleur par son libellé, sa valeur et son opacité", async () => {
        const { container } = await renderTab([{ kind: "Line", color: "#e1000f", opacity: 0.5, width: 2 }]);

        const names = Array.from(container.querySelectorAll("button[aria-label]")).map((button) => button.getAttribute("aria-label"));
        expect(names).toContain(`styles.symbols.color_value ${JSON.stringify({ label: "styles.symbols.line_color", color: "#e1000f", opacity: 50 })}`);
    });

    it("affiche la taille d’un point en diamètre et l’écrit en rayon", async () => {
        const { container, symbolizers } = await renderTab([{ kind: "Mark", wellKnownName: "circle", color: "#000091", radius: 5 }]);
        const size = Array.from(container.querySelectorAll("label")).find((label) => label.textContent === "styles.symbols.size");
        const input = document.getElementById(size!.htmlFor) as HTMLInputElement;
        expect(input.value).toBe("10");

        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "7");
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(symbolizers()[0]).toMatchObject({ radius: 3.5 });
    });

    it("garde tel quel un symbole non pris en charge, signalé, mais déplaçable et supprimable", async () => {
        const text: Symbolizer = { kind: "Raster", opacity: 0.5 };
        const { container, symbolizers } = await renderTab([text, { kind: "Line", color: "#e1000f" }, { kind: "Fill", color: "#18753c" }]);

        expect(container.textContent).toContain("styles.symbols.not_editable");
        expect(symbolizers()[0]).toBe(text);

        const handle = button(container, translated("styles.symbols.move", { n: 1 }));
        await act(async () => handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
        expect(symbolizers()[1]).toBe(text);

        await act(async () => button(container, translated("styles.symbols.delete", { n: 2 })).click());
        expect(kinds(symbolizers())).toEqual(["Line", "Fill"]);
    });

    it("n’offre pas de suppression du dernier symbole restant", async () => {
        const { container } = await renderTab([{ kind: "Fill", color: "#18753c" }]);

        expect(container.querySelector('button[aria-label^="styles.symbols.delete"]')).toBeNull();
    });

    it("ajoute à la fin un symbole selon la géométrie de la table et met le focus sur son premier champ", async () => {
        const { container, symbolizers } = await renderTab([{ kind: "Line", color: "#e1000f" }]);

        await act(async () => button(container, "styles.symbols.add").click());

        expect(kinds(symbolizers())).toEqual(["Line", "Fill"]);
        const blocks = container.querySelectorAll("[data-symbol-id]");
        expect(blockOf(document.activeElement)).toBe(blocks[1]);
        const focused = document.activeElement as HTMLInputElement;
        expect(document.querySelector(`label[for="${focused.id}"]`)?.textContent).toBe("styles.symbols.type");
    });

    it("supprime un symbole et met le focus sur la poignée du précédent, sinon du suivant", async () => {
        const { container, symbolizers } = await renderTab([
            { kind: "Fill", color: "#18753c" },
            { kind: "Line", color: "#e1000f" },
            { kind: "Mark", wellKnownName: "circle", color: "#000091" },
        ]);

        await act(async () => button(container, translated("styles.symbols.delete", { n: 2 })).click());
        expect(kinds(symbolizers())).toEqual(["Fill", "Mark"]);
        expect(document.activeElement?.getAttribute("aria-label")).toBe(translated("styles.symbols.move", { n: 1 }));

        await act(async () => button(container, translated("styles.symbols.delete", { n: 1 })).click());
        expect(kinds(symbolizers())).toEqual(["Mark"]);
        expect(document.activeElement?.getAttribute("aria-label")).toBe(translated("styles.symbols.move", { n: 1 }));
    });

    it("déplace un symbole aux flèches sur sa poignée et annonce sa position", async () => {
        const { container, symbolizers } = await renderTab([
            { kind: "Fill", color: "#18753c" },
            { kind: "Line", color: "#e1000f" },
        ]);
        const handle = button(container, translated("styles.symbols.move", { n: 1 }));
        handle.focus();
        // le glissement sortirait de la zone qui défile : jamais lancé dans l’onglet
        const startViewTransition = vi.fn();
        Object.assign(document, { startViewTransition });

        await act(async () => handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));

        expect(kinds(symbolizers())).toEqual(["Line", "Fill"]);
        await vi.waitFor(() =>
            expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(translated("styles.symbols.moved", { position: 2, count: 2 }))
        );
        expect(startViewTransition).not.toHaveBeenCalled();
        delete (document as { startViewTransition?: unknown }).startViewTransition;
        // le bloc déplacé garde son élément, donc le focus sur sa poignée
        expect(blockOf(document.activeElement)).toBe(container.querySelectorAll("[data-symbol-id]")[1]);
    });

    describe("texte", () => {
        const attributes: TableAttributes = { nom: "text", population: "number" };
        const textarea = (container: HTMLElement) => container.querySelector("textarea")!;
        const typeIn = async (field: HTMLTextAreaElement, value: string) =>
            act(async () => {
                Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(field, value);
                field.dispatchEvent(new Event("input", { bubbles: true }));
            });

        // retour du focus au libellé vérifié dans Chromium : jsdom ne termine pas la fermeture animée du menu
        it("insère l’attribut choisi à l’endroit du curseur", async () => {
            const { container, symbolizers } = await renderTab([{ kind: "Text", label: "Ville : " }], { attributes });
            textarea(container).setSelectionRange(8, 8);

            await act(async () => button(container, "styles.symbols.insert_attribute").click());
            const option = await vi.waitFor(() => {
                const label = translated("styles.symbols.attribute_option", { name: "nom", kind: "styles.symbols.attribute_text" });
                const found = Array.from(document.querySelectorAll<HTMLElement>(".ant-dropdown-menu-item")).find((item) => item.textContent === label);
                if (!found) throw new Error("liste fermée");
                return found;
            });
            await act(async () => option.click());

            expect(symbolizers()[0]).toMatchObject({ label: "Ville : {{nom}}" });
        });

        it("retire les retours à la ligne et signale un attribut absent de la table, sans tenir compte de la casse", async () => {
            const { container, symbolizers } = await renderTab([{ kind: "Text", label: "" }], { attributes });

            await typeIn(textarea(container), "{{Nom}}\n{{nmo}}");

            expect(symbolizers()[0]).toMatchObject({ label: "{{Nom}} {{nmo}}" });
            expect(container.textContent).toContain(translated("styles.symbols.unknown_attributes", { names: ["nmo"] }));
        });

        it("signale un attribut quand la table n’en a aucun d’utilisable, pas quand elle n’est pas lue", async () => {
            const missing = translated("styles.symbols.unknown_attributes", { names: ["gid"] });
            const { container } = await renderTab([{ kind: "Text", label: "{{gid}}" }], { attributes: {} });
            expect(container.textContent).toContain(missing);
            unmount?.();

            const unread = await renderTab([{ kind: "Text", label: "{{gid}}" }]);
            expect(unread.container.textContent).not.toContain(missing);
        });

        it("garde un libellé calculé importé jusqu’à « Remplacer »", async () => {
            const label = { name: "strToUpperCase", args: [{ name: "property", args: ["nom"] }] } as unknown as string;
            const { container, symbolizers } = await renderTab([{ kind: "Text", label }], { attributes });

            expect(container.textContent).toContain("styles.symbols.label_expression");
            expect(container.querySelector("textarea")).toBeNull();
            expect(symbolizers()[0]).toMatchObject({ label });

            await act(async () => button(container, "styles.symbols.label_replace").click());
            expect(symbolizers()[0]).toMatchObject({ label: "" });
        });

        it("montre une police importée hors liste", async () => {
            const { container } = await renderTab([{ kind: "Text", label: "a", font: ["Comic Sans MS"] }]);

            expect(container.textContent).toContain(translated("styles.symbols.font_imported", { font: "Comic Sans MS" }));
        });

        it("propose le placement pour une table de lignes et masque décalages et rotation le long de la ligne", async () => {
            const { container } = await renderTab([{ kind: "Text", label: "a", placement: "line", rotate: 30 }], { geometry: "geometry(MultiLineString)" });

            expect(labels(container)).toContain("styles.symbols.placement");
            expect(labels(container)).not.toContain("styles.symbols.offset_x");
            expect(labels(container)).not.toContain("styles.symbols.rotation");
        });

        it("ne propose pas le placement pour une table de surfaces", async () => {
            const { container } = await renderTab([{ kind: "Text", label: "a" }]);

            expect(labels(container)).not.toContain("styles.symbols.placement");
            expect(labels(container)).toContain("styles.symbols.offset_x");
        });
    });

    describe("icône", () => {
        const field = (container: HTMLElement, label: string) => {
            const found = Array.from(container.querySelectorAll("label")).find((item) => item.textContent === label);
            return document.getElementById(found!.htmlFor) as HTMLInputElement;
        };
        const typeIn = async (input: HTMLInputElement, value: string) =>
            act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });

        it("garde l’URL sans espaces, avertit hors de data.geopf.fr et signale un format inconnu une fois le champ quitté", async () => {
            const { container, symbolizers } = await renderTab([{ kind: "Icon", image: "", size: 24 }]);
            const source = field(container, "styles.symbols.icon_source");

            await typeIn(source, " https://cdn.example.org/pin.svg ");
            expect(symbolizers()[0]).toMatchObject({ image: "https://cdn.example.org/pin.svg" });
            expect(container.textContent).toContain("styles.symbols.icon_source_host");

            await typeIn(source, "https://data.geopf.fr/annexes/a/pin");
            expect(container.textContent).not.toContain("styles.symbols.icon_source_format");
            await act(async () => source.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
            expect(container.textContent).toContain("styles.symbols.icon_source_format");
            expect(source.getAttribute("aria-invalid")).toBe("true");
        });

        it("écrit l’opacité saisie en pourcentage", async () => {
            const { container, symbolizers } = await renderTab([{ kind: "Icon", image: "https://data.geopf.fr/a.svg" }]);

            await typeIn(field(container, "styles.symbols.opacity"), "50");
            expect(symbolizers()[0]).toMatchObject({ opacity: 0.5 });
        });

        it("garde tel quel une icône en sprite", async () => {
            const sprite: Symbolizer = { kind: "Icon", image: { source: "https://example.org/s.png", position: [0, 0], size: [16, 16] } };
            const { container, symbolizers } = await renderTab([sprite]);

            expect(container.textContent).toContain("styles.symbols.not_editable");
            expect(symbolizers()[0]).toBe(sprite);
        });
    });
});
