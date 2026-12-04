// @vitest-environment jsdom
import { type Symbolizer } from "geostyler-style";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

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

const renderTab = async (initial: Symbolizer[]) => {
    let symbolizers = initial;
    function Harness() {
        const [value, setValue] = useState(initial);
        symbolizers = value;
        return <SymbolsTab symbolizers={value} onSymbolizersChange={setValue} />;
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

    it("garde tel quel un symbole texte ou icône, signalé non modifiable", async () => {
        const text: Symbolizer = { kind: "Text", label: "{{nom}}" };
        const { container, symbolizers } = await renderTab([text, { kind: "Line", color: "#e1000f" }]);

        expect(container.textContent).toContain("styles.symbols.not_editable");
        expect(symbolizers()[0]).toBe(text);
    });
});
