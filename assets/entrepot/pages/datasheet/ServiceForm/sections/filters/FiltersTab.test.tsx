// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

import FiltersTab from "./FiltersTab";
import { newCondition, newGroup } from "@/modules/Style/filters";

// le numéro passé à la traduction reste visible dans le nom
vi.mock("@/i18n", () => ({ useTranslation: () => ({ t: (key: string, params?: { n?: string }) => (params?.n ? `${key} ${params.n}` : key) }) }));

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

it("donne un nom distinct à chaque bouton et choix ET/OU d’un groupe imbriqué, sans interrupteur « NON »", async () => {
    const tree = newGroup("||", [newCondition(), newGroup("&&", [newCondition(), newCondition()])]);
    const container = document.body.appendChild(document.createElement("div"));
    const root = createRoot(container);
    unmount = () => act(() => root.unmount());
    await act(async () => root.render(<FiltersTab tree={tree} attributes={{ nature: "text" }} onTreeChange={() => {}} />));

    const names = Array.from(container.querySelectorAll("button, .ant-segmented")).map(
        (element) => element.getAttribute("aria-label") ?? element.textContent?.trim()
    );

    expect(names).toContain("styles.filters.delete_condition 2.2");
    expect(container.querySelector("[role=switch]")).toBeNull();
    expect(new Set(names).size).toBe(names.length);
});
