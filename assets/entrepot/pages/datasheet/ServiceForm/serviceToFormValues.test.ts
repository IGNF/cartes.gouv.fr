import { describe, expect, it } from "vitest";

import { OfferingStatusEnum, OfferingTypeEnum, type Service, StoredDataTypeEnum, type VectorDb } from "@/@types/app";
import { featureInfoColumns, markdownToText, serviceToFormValues, tableAttributes, tableGeometries } from "./serviceToFormValues";

type Fixture = {
    type?: OfferingTypeEnum;
    status?: OfferingStatusEnum;
    open?: boolean;
    typeInfos?: Record<string, unknown>;
    tags?: Record<string, string>;
    attribution?: { title: string; url: string };
    pyramidType?: StoredDataTypeEnum;
    access?: Service["access"];
    featureinfo?: Service["configuration"]["featureinfo"];
};

function service({
    type = OfferingTypeEnum.WMSVECTOR,
    status = OfferingStatusEnum.PUBLISHED,
    open = true,
    typeInfos = {},
    tags = { datasheet_name: "fiche", theme: "farming, environment" },
    attribution,
    pyramidType,
    access = "public",
    featureinfo,
}: Fixture = {}): Service {
    return {
        _id: "offering-1",
        type,
        status,
        open,
        access,
        layer_name: "couche_wmsv",
        configuration: {
            _id: "configuration-1",
            name: "Ma couche",
            layer_name: "couche_wmsv",
            tags,
            attribution,
            pyramid: pyramidType ? { type: pyramidType } : undefined,
            featureinfo,
            type_infos: { used_data: [{ stored_data: "stored-data-1" }], ...typeInfos },
        },
    } as unknown as Service;
}

describe("serviceToFormValues", () => {
    it("lit un WMS vecteur publié depuis le nouveau formulaire", () => {
        const values = serviceToFormValues(service({ typeInfos: { abstract: "Description du flux" }, attribution: { title: "IGN", url: "https://ign.fr" } }));
        expect(values).toEqual({
            stored_data_id: "stored-data-1",
            title: "Ma couche",
            technical_name: "couche_wmsv",
            description: "Description du flux",
            thumbnail: undefined,
            themes: ["farming", "environment"],
            tables: [],
            access: "public",
            attribution: { enabled: true, title: "IGN", url: "https://ign.fr", logo: undefined },
            featureinfo: { enabled: false, format: "list" },
        });
    });

    it("lit un WFS : pas de description du flux, chaque table a la sienne", () => {
        const values = serviceToFormValues(service({ type: OfferingTypeEnum.WFS, typeInfos: {} }));
        expect(values.description).toBe("");
        expect(values.tables).toEqual([]);
        expect(values.attribution.enabled).toBe(false);
    });

    it.each([
        ["TMS", StoredDataTypeEnum.ROK4PYRAMIDVECTOR],
        ["WMTS", StoredDataTypeEnum.ROK4PYRAMIDRASTER],
    ])("lit un %s", (_label, pyramidType) => {
        const values = serviceToFormValues(service({ type: OfferingTypeEnum.WMTSTMS, pyramidType, typeInfos: { abstract: "Pyramide" } }));
        expect(values.description).toBe("Pyramide");
        expect(values.stored_data_id).toBe("stored-data-1");
    });

    it("lit un flux des anciens formulaires : description encodée, thématiques en libellés", () => {
        const values = serviceToFormValues(
            service({
                type: OfferingTypeEnum.WMTSTMS,
                typeInfos: { abstract: JSON.stringify('Description "citée"') },
                tags: { datasheet_name: "fiche", theme: "Agriculture, Environnement" },
            })
        );
        expect(values.description).toBe('Description "citée"');
        expect(values.themes).toEqual(["farming", "environment"]);
        expect(values.thumbnail).toBeUndefined();
    });

    it("garde telle quelle une description entre guillemets qui n’est pas du JSON", () => {
        const values = serviceToFormValues(service({ typeInfos: { abstract: '"a\\q"' } }));
        expect(values.description).toBe('"a\\q"');
    });

    it("convertit en texte simple la description markdown des anciens formulaires seulement", () => {
        const markdown = "**Gras** et [lien](https://ign.fr)\nsuite\n\nSecond paragraphe";
        expect(serviceToFormValues(service({ typeInfos: { abstract: JSON.stringify(markdown) } })).description).toBe(
            "Gras et lien\nsuite\n\nSecond paragraphe"
        );
        expect(serviceToFormValues(service({ typeInfos: { abstract: markdown } })).description).toBe(markdown);
    });

    it("lit les libellés de thématiques qui contiennent « , » et garde un libellé inconnu", () => {
        const values = serviceToFormValues(service({ tags: { theme: "Biologie, faune et flore, Agriculture, Thème perdu" } }));
        expect(values.themes).toEqual(["biota", "farming", "Thème perdu"]);
    });

    it("lit un flux sans thématique", () => {
        expect(serviceToFormValues(service({ tags: {} })).themes).toEqual([]);
    });

    describe("accès", () => {
        it("lit l’accès calculé par le serveur", () => {
            expect(serviceToFormValues(service({ open: false, access: "restricted_visible" })).access).toBe("restricted_visible");
        });

        it("restreint quand l’accès est inconnu", () => {
            expect(serviceToFormValues(service({ open: false, access: null })).access).toBe("restricted");
        });
    });
});

describe("markdownToText", () => {
    it("garde le texte des listes et des blocs de code", () => {
        expect(markdownToText("- un\n- deux\n\n```\ncode\n```")).toBe("un\n\ndeux\n\ncode");
    });
});

describe("serviceToFormValues, tables WFS", () => {
    const geometric = (name: string) => ({ name, attributes: { geom: "geometry(Point)", nom: "text" }, type: "TABLE", primary_key: [] });
    const vectorDb = { type_infos: { relations: [geometric("communes"), geometric("routes")] } } as unknown as VectorDb;
    const wfs = service({
        type: OfferingTypeEnum.WFS,
        typeInfos: {
            used_data: [
                {
                    stored_data: "vectordb-1",
                    relations: [
                        { native_name: "communes", title: "Communes", abstract: "Les communes", keywords: ["admin"] },
                        { native_name: "disparue", public_name: "disparue", title: "Disparue", abstract: "Table supprimée" },
                    ],
                },
            ],
        },
    });

    it("propose toutes les tables de la base, coche les enregistrées et garde une table disparue non cochable", () => {
        expect(serviceToFormValues(wfs, vectorDb).tables).toEqual([
            {
                native_name: "communes",
                selected: true,
                title: "Communes",
                public_name: "",
                description: "Les communes",
                keywords: ["admin"],
                style: undefined,
                featureinfo_attributes: [],
            },
            {
                native_name: "routes",
                selected: false,
                title: "routes",
                public_name: "routes",
                description: "",
                keywords: [],
                style: undefined,
                featureinfo_attributes: [],
            },
            {
                native_name: "disparue",
                selected: false,
                missing: true,
                title: "Disparue",
                public_name: "disparue",
                description: "Table supprimée",
                keywords: [],
                style: undefined,
                featureinfo_attributes: [],
            },
        ]);
    });

    it("ne propose aucune table sans la base", () => {
        expect(serviceToFormValues(wfs).tables).toEqual([]);
    });
});

describe("serviceToFormValues, tables WMS vecteur", () => {
    const geometric = (name: string) => ({ name, attributes: { geom: "geometry(Point)", nom: "text" }, type: "TABLE", primary_key: [] });
    const vectorDb = { type_infos: { relations: [geometric("communes"), geometric("routes")] } } as unknown as VectorDb;
    const wmsv = service({
        typeInfos: {
            used_data: [
                {
                    stored_data: "vectordb-1",
                    relations: [
                        { name: "communes", style: "static-communes" },
                        { name: "disparue", style: "static-disparue" },
                    ],
                },
            ],
        },
    });
    const row = (native_name: string) => ({
        native_name,
        title: native_name,
        public_name: native_name,
        description: "",
        keywords: [],
        style: undefined,
        featureinfo_attributes: [],
    });

    it("lit les tables par leur nom avec leur style enregistré, garde une table disparue non cochable", () => {
        expect(serviceToFormValues(wmsv, vectorDb).tables).toEqual([
            { ...row("communes"), selected: true, saved_style_id: "static-communes" },
            { ...row("routes"), selected: false },
            { ...row("disparue"), selected: false, missing: true, saved_style_id: "static-disparue" },
        ]);
    });

    it("lit les infobulles générées et retire les attributs absents de la table", () => {
        const db = {
            type_infos: {
                relations: [{ name: "communes", attributes: { geom: "geometry(Point)", nom: "text", code: "text" }, type: "TABLE", primary_key: [] }],
            },
        } as unknown as VectorDb;
        const values = serviceToFormValues(
            { ...wmsv, configuration: { ...wmsv.configuration, featureinfo: { format: "table", attributes: { communes: ["nom", "supprime"] } } } },
            db
        );
        expect(values.featureinfo).toEqual({ enabled: true, format: "table" });
        expect(values.tables[0].featureinfo_attributes).toEqual(["nom"]);
    });

    it("lit une table nommée comme une propriété d’objet sans modèle généré", () => {
        const db = {
            type_infos: { relations: [{ name: "constructor", attributes: { geom: "geometry(Point)", nom: "text" }, type: "TABLE", primary_key: [] }] },
        } as unknown as VectorDb;
        const constructorService = service({
            typeInfos: { used_data: [{ stored_data: "vectordb-1", relations: [{ name: "constructor", style: "static-1" }] }] },
        });
        const values = serviceToFormValues(
            { ...constructorService, configuration: { ...constructorService.configuration, featureinfo: { format: null, attributes: {} } } },
            db
        );
        expect(values.tables[0].featureinfo_attributes).toEqual([]);
    });

    it("désactive les infobulles sans modèle généré", () => {
        expect(serviceToFormValues(service({ featureinfo: { format: null, attributes: {} } })).featureinfo).toEqual({ enabled: false, format: "list" });
    });
});

describe("featureInfoColumns", () => {
    it("propose les colonnes non géométriques des tables géométriques, par ordre alphabétique", () => {
        const vectorDb = {
            type_infos: {
                relations: [
                    { name: "communes", attributes: { nom: "text", geom: "geometry(Point)", code: "integer" }, type: "TABLE", primary_key: [] },
                    { name: "sans_geometrie", attributes: { nom: "text" }, type: "TABLE", primary_key: [] },
                ],
            },
        } as unknown as VectorDb;
        expect(featureInfoColumns(vectorDb)).toEqual({ communes: ["code", "nom"] });
        expect(featureInfoColumns(undefined)).toEqual({});
    });

    it("marque sans infobulle une table qui n’a que sa géométrie", () => {
        const vectorDb = {
            type_infos: { relations: [{ name: "points", attributes: { geom: "geometry(Point)" }, type: "TABLE", primary_key: [] }] },
        } as unknown as VectorDb;
        expect(serviceToFormValues(service(), vectorDb).tables[0].featureinfo_unavailable).toBe(true);
    });
});

describe("tableGeometries", () => {
    it("donne le type de la colonne géométrique des tables géométriques", () => {
        const vectorDb = {
            type_infos: {
                relations: [
                    { name: "parcelles", attributes: { nom: "text", geom: "geometry(MultiPolygon,2154)" }, type: "TABLE", primary_key: [] },
                    { name: "sans_geometrie", attributes: { nom: "text" }, type: "TABLE", primary_key: [] },
                ],
            },
        } as unknown as VectorDb;
        expect(tableGeometries(vectorDb)).toEqual({ parcelles: "geometry(MultiPolygon,2154)" });
        expect(tableGeometries(undefined)).toEqual({});
    });
});

describe("tableAttributes", () => {
    it("propose les colonnes hors géométrie et hors clé primaire, quel que soit son nom, triées, avec leur type", () => {
        const vectorDb = {
            type_infos: {
                relations: [
                    {
                        name: "parcelles",
                        attributes: {
                            surface: "double precision",
                            gid: "integer",
                            nom: "character varying(254)",
                            geom: "geometry(MultiPolygon,2154)",
                            maj: "timestamp without time zone",
                            creation: "date",
                            heure: "time without time zone",
                            actif: "boolean",
                            forme: "bytea",
                        },
                        type: "TABLE",
                        primary_key: ["gid"],
                    },
                    { name: "sans_cle", attributes: { id: "integer", geom: "geometry(Point)" }, type: "TABLE" },
                    { name: "sans_geometrie", attributes: { nom: "text" }, type: "TABLE", primary_key: [] },
                ],
            },
        } as unknown as VectorDb;
        const attributes = tableAttributes(vectorDb);
        expect(attributes).toEqual({
            parcelles: { actif: "boolean", creation: "date", forme: "other", heure: "other", maj: "datetime", nom: "text", surface: "number" },
            sans_cle: { id: "number" },
        });
        expect(Object.keys(attributes.parcelles)).toEqual(["actif", "creation", "forme", "heure", "maj", "nom", "surface"]);
        expect(tableAttributes(undefined)).toEqual({});
    });

    it.each([
        ["smallint", "number"],
        ["bigint", "number"],
        ["int4", "number"],
        ["numeric(10,2)", "number"],
        ["interval", "other"],
        ["point", "other"],
        ["geography(Point,4326)", "other"],
        ["int4range", "other"],
        ["daterange", "other"],
        ["integer[]", "other"],
        ["text[]", "other"],
    ])("range une colonne %s en « %s »", (type, kind) => {
        const vectorDb = {
            type_infos: { relations: [{ name: "t", attributes: { a: type, geom: "geometry(Point)" }, type: "TABLE" }] },
        } as unknown as VectorDb;

        expect(tableAttributes(vectorDb)).toEqual({ t: { a: kind } });
    });
});
