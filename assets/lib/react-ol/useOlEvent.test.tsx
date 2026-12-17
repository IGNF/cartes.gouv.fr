// @vitest-environment jsdom
import Observable from "ol/Observable";
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useOlEvent } from "./useOlEvent";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Probe({ target, onEvent }: { target: Observable; onEvent: () => void }) {
    useOlEvent(target, "change", onEvent);
    return null;
}

describe.each([
    ["sans StrictMode", false],
    ["avec StrictMode", true],
])("useOlEvent %s", (_label, strict) => {
    let root: Root;
    let target: Observable;
    const calls: string[] = [];

    const render = (tag: string) =>
        act(() => {
            const probe = <Probe target={target} onEvent={() => calls.push(tag)} />;
            root.render(strict ? <StrictMode>{probe}</StrictMode> : probe);
        });

    beforeEach(() => {
        calls.length = 0;
        target = new Observable();
        root = createRoot(document.createElement("div"));
    });

    afterEach(() => act(() => root.unmount()));

    it("s’abonne une seule fois au montage", () => {
        render("first");

        expect(target.getListeners("change")).toHaveLength(1);
        target.changed();
        expect(calls).toEqual(["first"]);
    });

    it("appelle le dernier écouteur sans se réabonner", () => {
        render("first");
        const listener = target.getListeners("change")?.[0];
        render("second");

        expect(target.getListeners("change")).toEqual([listener]);
        target.changed();
        expect(calls).toEqual(["second"]);
    });

    it("se désabonne au démontage", () => {
        render("first");
        act(() => root.unmount());

        expect(target.getListeners("change")).toBeUndefined();
        target.changed();
        expect(calls).toEqual([]);

        // le afterEach démonte une racine : en recréer une vide
        root = createRoot(document.createElement("div"));
    });
});
