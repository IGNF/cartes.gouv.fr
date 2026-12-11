// @vitest-environment jsdom
import type Layer from "ol/layer/Layer";
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OfferingTypeEnum, type Service, StoredDataTypeEnum } from "@/@types/app";
import { useServiceLayers } from ".";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const wfsService = (id: string) =>
    ({
        _id: id,
        type: OfferingTypeEnum.WFS,
        configuration: {},
        urls: [{ type: "WFS", url: `https://example.test/${id}?service=WFS&version=2.0.0&typeNames=ns:${id}` }],
    }) as unknown as Service;

const withEvent = (service: Service, date: string) => ({ ...service, configuration: { ...service.configuration, last_event: { date } } }) as unknown as Service;

// capacités à deux tables : celle du flux et une autre
const featureTypeXml = (table: string) =>
    `<FeatureType><Name>ns:${table}</Name><Title>${table}</Title><Abstract>${table}</Abstract><ows:WGS84BoundingBox><ows:LowerCorner>4 49</ows:LowerCorner><ows:UpperCorner>5 50</ows:UpperCorner></ows:WGS84BoundingBox></FeatureType>`;

// capacités à deux tables : celle du flux et une autre
const tmsXml = `<TileMap version="1.0.0"><Title>tms</Title><TileFormat width="256" height="256" extension="pbf"/></TileMap>`;

const wfsXml = (id: string) =>
    `<wfs:WFS_Capabilities><FeatureTypeList>${featureTypeXml(id)}${featureTypeXml("autre")}</FeatureTypeList></wfs:WFS_Capabilities>`;

type Result = { layers: Layer[]; error: unknown };

function Probe({ service, enabled, onResult }: { service: Service; enabled?: boolean; onResult: (result: Result) => void }) {
    onResult(useServiceLayers(service, { enabled }));
    return null;
}

describe.each([
    ["sans StrictMode", false],
    ["avec StrictMode", true],
])("useServiceLayers %s", (_label, strict) => {
    let root: Root;
    let result: Result;
    // une réponse par URL de base, résolue à la demande
    let pending: Record<string, (ok: boolean) => void>;
    let fetchMock: ReturnType<typeof vi.fn>;

    const render = (service: Service, enabled?: boolean) =>
        act(() => {
            const probe = <Probe service={service} enabled={enabled} onResult={(r) => (result = r)} />;
            root.render(strict ? <StrictMode>{probe}</StrictMode> : probe);
        });
    // act asynchrone : laisse la promesse de lecture aboutir avant de rendre la main
    const settle = (resolveRead: (ok: boolean) => void, ok = true) =>
        act(async () => {
            resolveRead(ok);
            await Promise.resolve();
        });
    const respond = (id: string, ok = true) => settle(pending[id], ok);
    const names = () => result.layers.map((layer) => layer.get("name") as string);

    beforeEach(() => {
        pending = {};
        fetchMock = vi.fn(
            (url: string) =>
                new Promise((resolve) => {
                    const id = new URL(url).pathname.slice(1);
                    pending[id] = (ok) => resolve({ ok, status: ok ? 200 : 500, text: () => Promise.resolve(id === "tms" ? tmsXml : wfsXml(id)) });
                })
        );
        vi.stubGlobal("fetch", fetchMock);
        root = createRoot(document.createElement("div"));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    });

    it("rend les couches une fois le flux lu", async () => {
        render(wfsService("a"));
        expect(result).toEqual({ layers: [], error: undefined });

        await respond("a");

        expect(names()).toEqual(["ns:a"]);
        expect(result.error).toBeUndefined();
    });

    it("rend une erreur et aucune couche si la lecture échoue", async () => {
        render(wfsService("a"));
        await respond("a", false);

        expect(result.layers).toEqual([]);
        expect(result.error).toBeInstanceOf(Error);
    });

    it("ne lit rien quand il est désactivé", async () => {
        render(wfsService("a"), false);

        expect(fetchMock).not.toHaveBeenCalled();
        expect(result).toEqual({ layers: [], error: undefined });
    });

    it("ignore la lecture d’un flux remplacé", async () => {
        render(wfsService("a"));
        const respondToFirst = pending.a;
        render(wfsService("b"));
        await respond("b");
        await settle(respondToFirst);

        expect(names()).toEqual(["ns:b"]);
    });

    it("garde ses couches, sans relecture, quand seuls les styles du flux changent (sans synchronisation)", async () => {
        render(wfsService("a"));
        await respond("a");
        const first = result.layers;
        const reads = fetchMock.mock.calls.length;

        const restyled = wfsService("a");
        restyled.configuration = { styles: [{ name: "Style", technical_name: "style", layers: [] }] } as unknown as Service["configuration"];
        render(restyled);

        expect(result.layers).toBe(first);
        expect(fetchMock).toHaveBeenCalledTimes(reads);
    });

    it("relit le flux et reconstruit ses couches après une synchronisation (date du dernier événement)", async () => {
        render(withEvent(wfsService("a"), "2026-12-07T14:33:29"));
        await respond("a");
        const first = result.layers;
        const reads = fetchMock.mock.calls.length;

        render(withEvent(wfsService("a"), "2026-12-07T14:38:56"));
        await respond("a");

        expect(fetchMock).toHaveBeenCalledTimes(reads + 1);
        expect(result.layers).not.toBe(first);
    });

    it("TMS : garde ses couches après une synchronisation (changement de style), les reconstruit pour une nouvelle pyramide", async () => {
        const tms = (date: string, pyramidId: string) =>
            withEvent(
                {
                    ...wfsService("tms"),
                    type: OfferingTypeEnum.WMTSTMS,
                    urls: [{ type: "TMS", url: "https://example.test/tms" }],
                    configuration: { pyramid: { type: StoredDataTypeEnum.ROK4PYRAMIDVECTOR, _id: pyramidId } },
                    tms_metadata: { tiles: ["https://example.test/tms/{z}/{x}/{y}.pbf"] },
                } as unknown as Service,
                date
            );
        render(tms("2026-12-07T14:33:29", "pyramide-1"));
        await respond("tms");
        const first = result.layers;
        const reads = fetchMock.mock.calls.length;
        expect(first).toHaveLength(1);

        render(tms("2026-12-07T14:38:56", "pyramide-1"));
        expect(result.layers).toBe(first);
        expect(fetchMock).toHaveBeenCalledTimes(reads);

        render(tms("2026-12-07T14:38:56", "pyramide-2"));
        await respond("tms");
        expect(fetchMock).toHaveBeenCalledTimes(reads + 1);
        expect(result.layers).not.toBe(first);
    });

    it("garde les couches pendant la relecture du même flux, modifié", async () => {
        render(wfsService("a"));
        await respond("a");
        const first = result.layers;

        render({ ...wfsService("a"), urls: wfsService("b").urls });
        expect(result.layers).toBe(first);

        await respond("b");
        expect(names()).toEqual(["ns:b"]);
    });
});
