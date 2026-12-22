// @vitest-environment jsdom
import type BaseLayer from "ol/layer/Base";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorTileLayer from "ol/layer/VectorTile";
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { StyleFormatEnum, type CartesStyle, type GeostylerStyles } from "@/@types/app";
import { useLayerStyle } from "./useLayerStyle";

import sld from "./__fixtures__/line-1.0.0.sld?raw";
import mapbox from "./__fixtures__/lines.mapbox.json?raw";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Style = CartesStyle | GeostylerStyles | undefined;

function Probe({ layers, style }: { layers: BaseLayer[]; style: Style }) {
    useLayerStyle(layers, style);
    return null;
}

const defaultStyle = new VectorLayer().getStyle();
const cartesStyle = (url: string, name = "ns:a"): CartesStyle => ({ name: "Style", technical_name: "style", layers: [{ name, annexe_id: "annexe", url }] });
const typed: GeostylerStyles = [{ name: "ns:a", style: sld, format: StyleFormatEnum.SLD }];

describe("useLayerStyle", () => {
    let root: Root;
    let layer: VectorLayer;
    let pending: Record<string, (ok?: boolean) => void>;
    let fetchMock: ReturnType<typeof vi.fn>;
    let warn: MockInstance<typeof console.warn>;

    const render = (style: Style, layers: BaseLayer[] = [layer]) =>
        act(() =>
            root.render(
                <StrictMode>
                    <Probe layers={layers} style={style} />
                </StrictMode>
            )
        );
    // laisse aboutir les lectures et les conversions en cours
    const settle = async (respond?: () => void) => {
        await act(async () => {
            respond?.();
            await new Promise((resolve) => setTimeout(resolve, 20));
        });
    };

    beforeEach(() => {
        pending = {};
        fetchMock = vi.fn(
            (url: string) =>
                new Promise((resolve) => {
                    pending[url] = (ok = true) => resolve({ ok, status: ok ? 200 : 404, text: () => Promise.resolve(url.endsWith(".json") ? mapbox : sld) });
                })
        );
        vi.stubGlobal("fetch", fetchMock);
        warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        layer = new VectorLayer({ properties: { name: "ns:a" } });
        root = createRoot(document.createElement("div"));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
        warn.mockRestore();
    });

    it("applique un style saisi, sans lecture", async () => {
        render(typed);
        await settle();

        expect(layer.getStyle()).not.toBe(defaultStyle);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("lit le fichier d’un style enregistré, sans cache, puis l’applique", async () => {
        render(cartesStyle("https://example.test/a.sld"));
        await settle(() => pending["https://example.test/a.sld"]());

        expect(fetchMock).toHaveBeenCalledWith("https://example.test/a.sld", { cache: "no-store", signal: expect.any(AbortSignal) as AbortSignal });
        expect(layer.getStyle()).not.toBe(defaultStyle);
    });

    it("TMS : applique la première entrée, au format Mapbox", async () => {
        const tmsLayer = new VectorTileLayer({ properties: { name: "tuiles" } });
        render(cartesStyle("https://example.test/style.json", "autre"), [tmsLayer]);
        await settle(() => pending["https://example.test/style.json"]());

        expect(tmsLayer.getStyle()).not.toBe(defaultStyle);
    });

    it("ne lit rien pour une entrée sans URL", async () => {
        render(cartesStyle(undefined as unknown as string));
        await settle();

        expect(fetchMock).not.toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();
        expect(layer.getStyle()).toBe(defaultStyle);
    });

    it("ignore une couche non stylable", async () => {
        render(typed, [new TileLayer({ properties: { name: "ns:a" } })]);
        await settle();

        expect(warn).not.toHaveBeenCalled();
    });

    it.each([
        ["retiré", undefined],
        ["sans entrée pour la couche", [{ name: "ns:b", style: sld, format: StyleFormatEnum.SLD }] as GeostylerStyles],
        ["au texte vidé", [{ name: "ns:a", style: "", format: StyleFormatEnum.SLD }] as GeostylerStyles],
    ])("style %s : la couche revient au style par défaut", async (_, next) => {
        render(typed);
        await settle();
        render(next);
        await settle();

        expect(layer.getStyle()).toBe(defaultStyle);
        expect(warn).not.toHaveBeenCalled();
    });

    it.each([
        ["fichier en erreur", () => cartesStyle("https://example.test/a.sld"), () => pending["https://example.test/a.sld"](false)],
        ["texte illisible", (): GeostylerStyles => [{ name: "ns:a", style: "<StyledLayerDescriptor>", format: StyleFormatEnum.SLD }], undefined],
    ])("%s : avertissement en console et style par défaut", async (_, failing, respond) => {
        render(typed);
        await settle();
        render(failing());
        await settle(respond);

        expect(warn).toHaveBeenCalledOnce();
        expect(layer.getStyle()).toBe(defaultStyle);
    });

    it("ignore un fichier arrivé après un changement de style", async () => {
        render(cartesStyle("https://example.test/lent.sld"));
        const respondToFirst = pending["https://example.test/lent.sld"];
        render(typed);
        await settle();
        const applied = layer.getStyle();

        await settle(respondToFirst);

        expect(layer.getStyle()).toBe(applied);
        expect(applied).not.toBe(defaultStyle);
    });

    it("annule les lectures en cours au démontage", () => {
        render(cartesStyle("https://example.test/a.sld"));
        const { signal } = fetchMock.mock.calls[0][1] as { signal: AbortSignal };

        act(() => root.unmount());
        root = createRoot(document.createElement("div"));

        expect(signal.aborted).toBe(true);
    });
});
