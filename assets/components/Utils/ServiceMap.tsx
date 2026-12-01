import LayerSwitcher from "geopf-extensions-openlayers/src/packages/Controls/LayerSwitcher/LayerSwitcher";
import SearchEngine from "geopf-extensions-openlayers/src/packages/Controls/SearchEngine/SearchEngine";
import GeoportalZoom from "geopf-extensions-openlayers/src/packages/Controls/Zoom/GeoportalZoom";
import { ScaleLine } from "ol/control";
import Attribution from "ol/control/Attribution";
import type Layer from "ol/layer/Layer";
import { fromLonLat, transformExtent } from "ol/proj";
import { FC, useEffect } from "react";
import { tss } from "tss-react";

import { type CartesStyle, type GeostylerStyles, OfferingTypeEnum } from "@/@types/app";
import type { BoundingBox } from "@/@types/entrepot";
import { OlControl, OlLayer, OlMap, useConst, useOlMap } from "@/lib/react-ol";
import StyleHelper from "@/modules/Style/StyleHelper";
import DataLayerGetFeatureInfo from "@/modules/map/DataLayerGetFeatureInfo";
import MapLoadingIndicator from "@/modules/map/MapLoadingIndicator";
import usePlanIgnWmtsLayer from "@/modules/map/usePlanIgnWmtsLayer";

import olDefaults from "@/data/ol-defaults.json";

import "@/modules/map/styles";

export interface ServiceMapProps {
    type: OfferingTypeEnum;
    bbox?: BoundingBox;
    currentStyle?: CartesStyle | GeostylerStyles;
    layers: Layer[];
}

const view = {
    projection: olDefaults.projection,
    center: fromLonLat(olDefaults.center),
    zoom: olDefaults.zoom,
};

const FitBbox: FC<{ bbox: BoundingBox }> = ({ bbox }) => {
    const map = useOlMap();

    useEffect(() => {
        map.getView().fit(transformExtent([bbox.west, bbox.south, bbox.east, bbox.north], "EPSG:4326", olDefaults.projection));
    }, [map, bbox]);

    return null;
};

const LayerStyles: FC<Pick<ServiceMapProps, "layers" | "currentStyle">> = ({ layers, currentStyle }) => {
    useEffect(() => {
        layers.forEach((layer) => void StyleHelper.applyStyle(layer, currentStyle));
    }, [layers, currentStyle]);

    return null;
};

const FeatureInfoControl: FC = () => {
    const control = useConst(() => new DataLayerGetFeatureInfo());

    return <OlControl control={control} />;
};

const ServiceMap: FC<ServiceMapProps> = ({ layers, currentStyle, bbox, type }) => {
    const { classes } = useStyles();

    const bgLayer = usePlanIgnWmtsLayer();
    const zoom = useConst(() => new GeoportalZoom({ position: "top-left" }));
    const attribution = useConst(() => new Attribution({ collapsible: true, collapsed: true }));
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
    const scaleLine = useConst(() => new ScaleLine());
    const searchEngine = useConst(
        () =>
            new SearchEngine({
                collapsed: false,
                displayButtonAdvancedSearch: false,
                apiKey: "essentiels",
                zoomTo: "auto",
            })
    );

    return (
        <OlMap className={classes.map} view={view} defaultControls={false}>
            <OlLayer layer={bgLayer} />
            {layers.map((layer, index) => (
                <OlLayer key={(layer.get("name") as string | null | undefined) ?? index} layer={layer} />
            ))}
            <OlControl control={zoom} />
            <OlControl control={attribution} />
            <OlControl control={layerSwitcher} />
            <OlControl control={scaleLine} />
            <OlControl control={searchEngine} />
            {/* WMS vecteur seulement : le contrôle insère sans filtre le HTML des propriétés des couches vecteur (WFS, TMS) */}
            {type === OfferingTypeEnum.WMSVECTOR && <FeatureInfoControl />}
            {bbox !== undefined && <FitBbox bbox={bbox} />}
            <LayerStyles layers={layers} currentStyle={currentStyle} />
            <MapLoadingIndicator />
        </OlMap>
    );
};

export default ServiceMap;

const useStyles = tss.withName({ ServiceMap }).create({
    map: {
        flex: 1,
        height: 500,
    },
});
