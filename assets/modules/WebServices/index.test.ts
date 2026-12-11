// @vitest-environment jsdom
import WMSCapabilities from "ol/format/WMSCapabilities";
import WMTSCapabilities from "ol/format/WMTSCapabilities";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorTileLayer from "ol/layer/VectorTile";
import { get as getProjection, transformExtent } from "ol/proj";
import TileWMS from "ol/source/TileWMS";
import VectorSource from "ol/source/Vector";
import VectorTileSource from "ol/source/VectorTile";
import WMTS from "ol/source/WMTS";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OfferingTypeEnum, StoredDataTypeEnum, type Service } from "@/@types/app";
import type { Capabilities } from "@/@types/ol";
import type { TMSResponse } from "@/@types/tms";
import { getLayerNames, getServiceLayers, ServiceReadError } from ".";
import { createTmsLayers } from "./tms";
import { createWfsLayers, type WfsFeatureType } from "./wfs";
import { createWmsLayers, type WmsCapabilities } from "./wms";
import { createWmtsLayers } from "./wmts";

const asService = (service: object) => ({ _id: "service-id", configuration: {}, ...service }) as unknown as Service;

const wfsUrl = (table: string) => ({ type: "WFS", url: `https://example.test/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=ns:${table}` });
const wfsService = (tables: string[]) => asService({ type: OfferingTypeEnum.WFS, urls: tables.map(wfsUrl) });
const wmsService = asService({
    type: OfferingTypeEnum.WMSVECTOR,
    urls: [{ type: "WMS", url: "https://example.test/wms?service=WMS&version=1.3.0&layers=couche" }],
});
const wmtsService = asService({
    type: OfferingTypeEnum.WMTSTMS,
    layer_name: "couche",
    configuration: { pyramid: { type: StoredDataTypeEnum.ROK4PYRAMIDRASTER } },
    urls: [{ type: "WMTS", url: "https://example.test/wmts?service=WMTS&version=1.0.0" }],
});
const tmsService = asService({
    type: OfferingTypeEnum.WMTSTMS,
    configuration: { pyramid: { type: StoredDataTypeEnum.ROK4PYRAMIDVECTOR } },
    urls: [{ type: "TMS", url: "https://example.test/tms/1.0.0/couche" }],
    tms_metadata: {
        name: "couche",
        description: "Résumé",
        minzoom: 5,
        maxzoom: 14,
        tiles: ["https://example.test/tms/1.0.0/couche/{z}/{x}/{y}.pbf"],
        vector_layers: [{ id: "table_a" }, { id: "table_b" }],
    },
});

const featureType = (table: string): WfsFeatureType => ({
    Name: `ns:${table}`,
    Title: `Titre ${table}`,
    Abstract: `Résumé ${table}`,
    "ows:WGS84BoundingBox": { "ows:LowerCorner": "4 49", "ows:UpperCorner": "5 50" },
});

const wfsXml = (tables: string[]) =>
    `<?xml version="1.0"?><wfs:WFS_Capabilities xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:ows="http://www.opengis.net/ows/1.1"><FeatureTypeList>${tables
        .map(
            (table) =>
                `<FeatureType><Name>ns:${table}</Name><Title>Titre ${table}</Title><Abstract>Résumé ${table}</Abstract><ows:WGS84BoundingBox><ows:LowerCorner>4 49</ows:LowerCorner><ows:UpperCorner>5 50</ows:UpperCorner></ows:WGS84BoundingBox></FeatureType>`
        )
        .join("")}</FeatureTypeList></wfs:WFS_Capabilities>`;

const wmsXml = `<?xml version="1.0"?><WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms"><Capability><Layer><Title>Racine</Title>
<Layer><Name>couche</Name><Title>Titre</Title><Abstract>Résumé</Abstract><EX_GeographicBoundingBox><westBoundLongitude>4</westBoundLongitude><eastBoundLongitude>5</eastBoundLongitude><southBoundLatitude>49</southBoundLatitude><northBoundLatitude>50</northBoundLatitude></EX_GeographicBoundingBox></Layer>
</Layer></Capability></WMS_Capabilities>`;

const wmtsXml = `<?xml version="1.0"?><Capabilities xmlns="http://www.opengis.net/wmts/1.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.0.0">
<ows:OperationsMetadata><ows:Operation name="GetTile"><ows:DCP><ows:HTTP><ows:Get xlink:href="https://example.test/wmts?"><ows:Constraint name="GetEncoding"><ows:AllowedValues><ows:Value>KVP</ows:Value></ows:AllowedValues></ows:Constraint></ows:Get></ows:HTTP></ows:DCP></ows:Operation></ows:OperationsMetadata>
<Contents><Layer><ows:Title>Titre</ows:Title><ows:Abstract>Résumé</ows:Abstract><ows:Identifier>couche</ows:Identifier><Style isDefault="true"><ows:Identifier>normal</ows:Identifier></Style><Format>image/png</Format><TileMatrixSetLink><TileMatrixSet>PM</TileMatrixSet></TileMatrixSetLink></Layer>
<TileMatrixSet><ows:Identifier>PM</ows:Identifier><ows:SupportedCRS>EPSG:3857</ows:SupportedCRS><TileMatrix><ows:Identifier>0</ows:Identifier><ScaleDenominator>559082264.0287178</ScaleDenominator><TopLeftCorner>-20037508.3427892 20037508.3427892</TopLeftCorner><TileWidth>256</TileWidth><TileHeight>256</TileHeight><MatrixWidth>1</MatrixWidth><MatrixHeight>1</MatrixHeight></TileMatrix></TileMatrixSet>
</Contents></Capabilities>`;

const tmsXml = `<?xml version="1.0"?><TileMap version="1.0.0"><Title>Titre</Title><TileFormat width="512" height="512" mime-type="application/x-protobuf" extension="pbf"/></TileMap>`;

const wmsCapabilities = new WMSCapabilities().read(wmsXml) as WmsCapabilities;
const wmtsCapabilities = new WMTSCapabilities().read(wmtsXml) as Capabilities;
const tileMap: TMSResponse = { TileMap: { Title: "Titre", TileFormat: { width: "512", height: "512" } } } as TMSResponse;

const texts = (layer: { get: (key: string) => unknown }) => [layer.get("name"), layer.get("title"), layer.get("description")];
const extent3857 = transformExtent([4, 49, 5, 50], "EPSG:4326", "EPSG:3857");

const stubFetch = (body: string, ok = true) => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok, status: ok ? 200 : 500, text: () => Promise.resolve(body) }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

describe("couches par type de flux", () => {
    it("WFS : une couche vecteur par table", () => {
        const layers = createWfsLayers(wfsService(["a", "b"]), [featureType("a"), featureType("b"), featureType("c")]);

        expect(layers).toHaveLength(2);
        expect(layers[0]).toBeInstanceOf(VectorLayer);
        expect(layers[0].getSource()).toBeInstanceOf(VectorSource);
        expect(texts(layers[0])).toEqual(["ns:a", "Titre a", "Résumé a"]);
        expect(texts(layers[1])).toEqual(["ns:b", "Titre b", "Résumé b"]);
        expect(layers[0].getExtent()).toEqual(extent3857);
    });

    it("WFS : une table absente des capacités est ignorée", () => {
        const layers = createWfsLayers(wfsService(["a", "absente"]), [featureType("a"), featureType("b")]);

        expect(layers.map((layer) => layer.get("name") as string)).toEqual(["ns:a"]);
    });

    it("WFS : une emprise en échec est redemandée", async () => {
        const fetchMock = stubFetch("erreur", false);
        const source = createWfsLayers(wfsService(["a"]), [featureType("a")])[0].getSource()!;
        const projection = getProjection("EPSG:3857")!;

        source.loadFeatures(extent3857, 100, projection);
        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        await new Promise((resolve) => setTimeout(resolve));
        source.loadFeatures(extent3857, 100, projection);

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("WMS : une couche tuilée", () => {
        const layers = createWmsLayers(wmsService, wmsCapabilities);

        expect(layers).toHaveLength(1);
        expect(layers[0]).toBeInstanceOf(TileLayer);
        expect(layers[0].getSource()).toBeInstanceOf(TileWMS);
        expect(layers[0].getSource()?.getParams()).toMatchObject({ LAYERS: "couche" });
        expect(texts(layers[0])).toEqual(["couche", "Titre", "Résumé"]);
        expect(layers[0].getExtent()).toEqual(extent3857);
    });

    it("WMS : lève si la couche est absente des capacités", () => {
        const service = asService({ type: OfferingTypeEnum.WMSRASTER, urls: [{ url: "https://example.test/wms?service=WMS&version=1.3.0&layers=absente" }] });

        expect(() => createWmsLayers(service, wmsCapabilities)).toThrow("not found in GetCapabilities");
    });

    it("WMTS : une couche tuilée", () => {
        const layers = createWmtsLayers(wmtsService, wmtsCapabilities);

        expect(layers).toHaveLength(1);
        expect(layers[0]).toBeInstanceOf(TileLayer);
        expect(layers[0].getSource()).toBeInstanceOf(WMTS);
        expect(texts(layers[0])).toEqual(["couche", "Titre", "Résumé"]);
    });

    it("WMTS : aucune couche si les capacités ne la décrivent pas", () => {
        expect(createWmtsLayers(asService({ ...wmtsService, layer_name: "absente" }), wmtsCapabilities)).toEqual([]);
    });

    it("TMS : une couche de tuiles vectorielles", () => {
        const layers = createTmsLayers(tmsService, tileMap);

        expect(layers).toHaveLength(1);
        expect(layers[0]).toBeInstanceOf(VectorTileLayer);
        expect(layers[0].getSource()).toBeInstanceOf(VectorTileSource);
        expect(texts(layers[0])).toEqual(["couche", "Titre", "Résumé"]);
        expect([layers[0].getMinZoom(), layers[0].getMaxZoom()]).toEqual([5, 14]);
        // OpenLayers rend le groupe de désencombrement, une chaîne
        expect(layers[0].getDeclutter()).toBe("true");
        expect(layers[0].getSource()?.getTileGrid()?.getTileSize(0)).toEqual([512, 512]);
    });

    it("TMS : lève sans métadonnées", () => {
        expect(() => createTmsLayers(asService({ ...tmsService, tms_metadata: undefined }), tileMap)).toThrow("Metadata");
    });
});

const VERSION = "2026-12-07T14:33:29.854778";
const dated = (service: Service) => asService({ ...service, configuration: { ...service.configuration, last_event: { date: VERSION } } });
// URL réellement demandée pour une tuile : un gabarit encodé (`%7Bz%7D`) passerait par `getUrls()`
const tileUrl = (source: TileWMS | WMTS | VectorTileSource | null | undefined) => source?.getTileUrlFunction()([0, 0, 0], 1, getProjection("EPSG:3857")!) ?? "";

const wmtsRestXml = wmtsXml
    .replace(/<ows:OperationsMetadata>.*<\/ows:OperationsMetadata>/, "")
    .replace(
        "<Format>image/png</Format>",
        '<Format>image/png</Format><ResourceURL format="image/png" resourceType="tile" template="https://example.test/wmts/{TileMatrix}/{TileCol}/{TileRow}.png"/>'
    );

describe("version des données dans les URL (cache de 21 jours de l’Entrepôt)", () => {
    it("WMS : date de la dernière synchronisation dans l’URL des images", () => {
        expect(tileUrl(createWmsLayers(dated(wmsService), wmsCapabilities)[0].getSource())).toContain(`CACHE_VERSION=${encodeURIComponent(VERSION)}`);
        expect(tileUrl(createWmsLayers(wmsService, wmsCapabilities)[0].getSource())).not.toContain("CACHE_VERSION");
    });

    it.each([
        ["KVP", wmtsXml, /^https:\/\/example\.test\/wmts\?CACHE_VERSION=2026-12-07T14%3A33%3A29\.854778&.*TileMatrix=0&TileCol=0&TileRow=0/],
        ["REST", wmtsRestXml, /^https:\/\/example\.test\/wmts\/0\/0\/0\.png\?CACHE_VERSION=2026-12-07T14%3A33%3A29\.854778$/],
    ])("WMTS %s : date dans l’URL des tuiles, gabarit gardé", (_, xml, expected) => {
        const capabilities = new WMTSCapabilities().read(xml) as Capabilities;

        expect(tileUrl(createWmtsLayers(dated(wmtsService), capabilities)[0].getSource())).toMatch(expected);
        expect(tileUrl(createWmtsLayers(wmtsService, capabilities)[0].getSource())).not.toContain("CACHE_VERSION");
    });

    it("TMS : identifiant de la pyramide dans l’URL des tuiles, gabarit gardé", () => {
        const tms = (pyramidId?: string) =>
            asService({
                ...dated(tmsService),
                configuration: { ...dated(tmsService).configuration, pyramid: { type: StoredDataTypeEnum.ROK4PYRAMIDVECTOR, _id: pyramidId } },
            });

        // la pyramide, pas la date : un changement de style synchronise le flux sans changer ses tuiles
        expect(tileUrl(createTmsLayers(tms("pyramide-1"), tileMap)[0].getSource())).toBe(
            "https://example.test/tms/1.0.0/couche/0/0/0.pbf?CACHE_VERSION=pyramide-1"
        );
        expect(tileUrl(createTmsLayers(tms(), tileMap)[0].getSource())).toBe("https://example.test/tms/1.0.0/couche/0/0/0.pbf");
        expect(tileUrl(createTmsLayers(tmsService, tileMap)[0].getSource())).toBe("https://example.test/tms/1.0.0/couche/0/0/0.pbf");
    });

    it("WFS : objets lus sans le cache du navigateur", async () => {
        const fetchMock = stubFetch("{}");
        createWfsLayers(wfsService(["a"]), [featureType("a")])[0]
            .getSource()!
            .loadFeatures(extent3857, 100, getProjection("EPSG:3857")!);

        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("REQUEST=GetFeature"), { cache: "no-store" }));
    });
});

describe("getServiceLayers", () => {
    it("lit le document du flux avec le signal, puis construit les couches", async () => {
        const fetchMock = stubFetch(wfsXml(["a", "b"]));
        const { signal } = new AbortController();

        const layers = await getServiceLayers(wfsService(["a", "b"]), signal);

        expect(layers).toHaveLength(2);
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith("https://example.test/wfs?service=WFS&request=GetCapabilities&version=2.0.0", { signal });
    });

    it.each([
        ["WMS", wmsService, wmsXml],
        ["WMTS", wmtsService, wmtsXml],
        ["TMS", tmsService, tmsXml],
    ])("%s : une couche", async (_, service, body) => {
        stubFetch(body);

        await expect(getServiceLayers(service)).resolves.toHaveLength(1);
    });

    it("WFS : des capacités à une seule table donnent une couche", async () => {
        stubFetch(wfsXml(["a"]));

        await expect(getServiceLayers(wfsService(["a"]))).resolves.toHaveLength(1);
    });

    it("TMS sans métadonnées : rejet sans lecture", async () => {
        const fetchMock = stubFetch(tmsXml);

        await expect(getServiceLayers(asService({ ...tmsService, tms_metadata: undefined }))).rejects.toThrow("Metadata");
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
        ["WFS sans URL", wfsService([]), "", 0],
        ["capacités WFS sans table", wfsService(["a"]), wfsXml([]), 1],
        ["table absente des capacités WFS", wfsService(["a"]), wfsXml(["b"]), 1],
        ["couche absente des capacités WMTS", asService({ ...wmtsService, layer_name: "absente" }), wmtsXml, 1],
    ])("rejette faute de couche : %s", async (_, service, body, reads) => {
        const fetchMock = stubFetch(body);

        await expect(getServiceLayers(service)).rejects.toThrow("ne décrit aucune de ses couches");
        expect(fetchMock).toHaveBeenCalledTimes(reads);
    });

    it.each([
        ["type de flux inconnu", asService({ type: "INCONNU" }), wmsXml, true],
        ["type de pyramide inconnu", asService({ type: OfferingTypeEnum.WMTSTMS, configuration: { pyramid: { type: "INCONNU" } } }), wmsXml, true],
        ["WMS sans URL", asService({ type: OfferingTypeEnum.WMSRASTER, urls: [] }), wmsXml, true],
        ["URL mal formée", asService({ type: OfferingTypeEnum.WFS, urls: [{ url: "pas une url" }] }), wfsXml(["a"]), true],
        ["GetCapabilities WFS en erreur", wfsService(["a"]), wfsXml(["a", "b"]), false],
        ["GetCapabilities WMTS en erreur", wmtsService, wmtsXml, false],
        ["GetCapabilities WMS en erreur", wmsService, "erreur", false],
        ["couche absente des capacités WMS", asService({ ...wmsService, urls: [{ url: "https://example.test/wms?layers=absente" }] }), wmsXml, true],
        ["URL WMTS absente", asService({ ...wmtsService, urls: [] }), wmtsXml, true],
        ["URL TMS absente", asService({ ...tmsService, urls: [] }), tmsXml, true],
        ["métadonnées TMS absentes", asService({ ...tmsService, tms_metadata: undefined }), tmsXml, true],
        ["TileMap TMS en erreur", tmsService, "erreur", false],
    ])("rejette : %s", async (_, service, body, ok) => {
        stubFetch(body, ok);

        await expect(getServiceLayers(service)).rejects.toThrow();
    });
});

describe("raison d’un échec de lecture", () => {
    it("réponse en erreur : le code HTTP", async () => {
        stubFetch("erreur", false);

        await expect(getServiceLayers(wmsService)).rejects.toMatchObject({ reason: "http", status: 500 });
    });

    it("service injoignable", async () => {
        vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));

        const error: unknown = await getServiceLayers(wmtsService).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ServiceReadError);
        expect(error).toMatchObject({ reason: "network" });
    });

    it("lecture annulée : l’erreur d’origine", async () => {
        const controller = new AbortController();
        controller.abort();
        const abortError = new DOMException("Aborted", "AbortError");
        vi.stubGlobal("fetch", () => Promise.reject(abortError));

        await expect(getServiceLayers(tmsService, controller.signal)).rejects.toBe(abortError);
    });
});

describe("getLayerNames", () => {
    it.each([
        ["WFS", wfsService(["a", "b"]), ["ns:a", "ns:b"]],
        ["WMS", wmsService, ["couche"]],
        ["WMTS", wmtsService, ["couche"]],
        ["TMS", tmsService, ["table_a", "table_b"]],
    ])("%s", (_, service, names) => {
        expect(getLayerNames(service)).toEqual(names);
    });

    it("lève pour un type de flux inconnu", () => {
        expect(() => getLayerNames(asService({ type: "INCONNU" }))).toThrow("n’est pas encore implémenté");
    });
});
