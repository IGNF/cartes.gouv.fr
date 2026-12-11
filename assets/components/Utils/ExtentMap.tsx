import Alert from "@codegouvfr/react-dsfr/Alert";
import LayerSwitcher from "geopf-extensions-openlayers/src/packages/Controls/LayerSwitcher/LayerSwitcher";
import SearchEngine from "geopf-extensions-openlayers/src/packages/Controls/SearchEngine/SearchEngine";
import GeoportalZoom from "geopf-extensions-openlayers/src/packages/Controls/Zoom/GeoportalZoom";
import { Feature } from "ol";
import { ScaleLine } from "ol/control";
import type { Extent } from "ol/extent";
import GeoJSON from "ol/format/GeoJSON";
import { fromExtent } from "ol/geom/Polygon";
import VectorLayer from "ol/layer/Vector";
import { fromLonLat, transformExtent } from "ol/proj";
import VectorSource from "ol/source/Vector";
import { FC, useEffect, useMemo } from "react";
import { tss } from "tss-react";

import type { BoundingBox, JsonNode } from "@/@types/entrepot";
import { useTranslation } from "@/i18n";
import { OlControl, OlLayer, OlMap, useConst, useOlMap } from "@/lib/react-ol";
import usePlanIgnWmtsLayer from "@/modules/map/usePlanIgnWmtsLayer";

import olDefaults from "@/data/ol-defaults.json";

import "@/modules/map/styles";

type ExtentMapProps = {
    extents?: JsonNode | JsonNode[];
    bbox?: BoundingBox;
};

const view = {
    projection: olDefaults.projection,
    center: fromLonLat(olDefaults.center),
    zoom: olDefaults.zoom,
};

const FitExtent: FC<{ extent: Extent }> = ({ extent }) => {
    const map = useOlMap();

    useEffect(() => {
        // sans borne, une emprise sans surface (un point) cadre au zoom maximal de la vue
        map.getView().fit(extent, { maxZoom: olDefaults.zoom_levels.BOTTOM });
    }, [map, extent]);

    return null;
};

const ExtentMap: FC<ExtentMapProps> = ({ extents, bbox }) => {
    const { classes } = useStyles();
    const { t } = useTranslation("ExtentMap");
    const extentLayerTitle = t("extent_layer_title");

    const bgLayer = usePlanIgnWmtsLayer();
    const layerSwitcher = useConst(
        () =>
            new LayerSwitcher({
                options: {
                    position: "top-right",
                    collapsed: true,
                    panel: true,
                    counter: true,
                },
            })
    );
    const searchEngine = useConst(
        () =>
            new SearchEngine({
                collapsed: false,
                displayButtonAdvancedSearch: false,
                apiKey: "essentiels",
                zoomTo: "auto",
            })
    );
    const scaleLine = useConst(() => new ScaleLine());
    const zoom = useConst(() => new GeoportalZoom({ position: "top-left" }));

    const extentLayer = useMemo(() => {
        if (bbox !== undefined) {
            const feature = new Feature(fromExtent(transformExtent([bbox.west, bbox.south, bbox.east, bbox.north], "EPSG:4326", "EPSG:3857")));

            return new VectorLayer({
                source: new VectorSource({
                    features: [feature],
                }),
            });
        }

        if (!extents) return;

        const _extents = Array.isArray(extents) ? extents : [extents];

        const extentFeatures = _extents.flatMap((ext) =>
            new GeoJSON({
                dataProjection: "EPSG:4326",
                featureProjection: "EPSG:3857",
            }).readFeatures(ext)
        );

        return new VectorLayer({
            source: new VectorSource({
                features: extentFeatures,
            }),
        });
    }, [bbox, extents]);

    // hors du useMemo : un changement de langue ne doit ni recréer la couche ni recadrer la carte
    useEffect(() => {
        extentLayer?.set("title", extentLayerTitle);
    }, [extentLayer, extentLayerTitle]);

    const extent = useMemo(() => extentLayer?.getSource()?.getExtent(), [extentLayer]);

    if (!extentLayer || !extent) {
        return <div className={classes.map} />;
    }

    if (!extent.every((c) => isFinite(c))) {
        return <Alert title={t("invalid_extent.title")} description={t("invalid_extent.description")} severity="warning" />;
    }

    return (
        <OlMap className={classes.map} view={view} defaultControls={false}>
            <OlLayer layer={bgLayer} />
            <OlLayer layer={extentLayer} />
            <OlControl control={layerSwitcher} />
            <OlControl control={searchEngine} />
            <OlControl control={scaleLine} />
            <OlControl control={zoom} />
            <FitExtent extent={extent} />
        </OlMap>
    );
};

export default ExtentMap;

const useStyles = tss.withName({ ExtentMap }).create({
    map: {
        flex: 1,
        height: 500,
    },
});
