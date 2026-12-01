import { Feature } from "ol";
import { ScaleLine } from "ol/control";
import type { Coordinate } from "ol/coordinate";
import type { Extent } from "ol/extent";
import Point from "ol/geom/Point";
import { fromExtent } from "ol/geom/Polygon";
import { DragPan, MouseWheelZoom } from "ol/interaction";
import VectorLayer from "ol/layer/Vector";
import { fromLonLat, get as getProjection, toLonLat, transformExtent } from "ol/proj";
import VectorSource from "ol/source/Vector";
import Fill from "ol/style/Fill";
import Icon from "ol/style/Icon";
import Stroke from "ol/style/Stroke";
import Style from "ol/style/Style";
import { FC, useEffect } from "react";
import { tss } from "tss-react";

import { OlControl, OlInteraction, OlLayer, OlMap, useConst, useOlEvent, useOlMap } from "@/lib/react-ol";
import usePlanIgnWmtsLayer from "@/modules/map/usePlanIgnWmtsLayer";
import DisplayCenterControl from "./DisplayCenterControl";

import punaise from "@/img/punaise.png";

import "ol/ol.css";

type CenteringMapProps = {
    /** EPSG:4326 */
    position: number[];
    zoom: number;
    minZoom: number;
    maxZoom: number;
    /** EPSG:4326 */
    extent: Extent | null;
    onPositionChange: (position: Coordinate) => void;
    onZoomChange: (zoom: number) => void;
};

const worldExtent = getProjection("EPSG:3857")!.getExtent();

type ViewSyncProps = Omit<CenteringMapProps, "extent">;

const ViewSync: FC<ViewSyncProps> = ({ position, zoom, minZoom, maxZoom, onPositionChange, onZoomChange }) => {
    const map = useOlMap();

    useOlEvent(map, "moveend", () => {
        const view = map.getView();
        const center = view.getCenter();
        const viewZoom = view.getZoom();
        if (!center || viewZoom === undefined) return;

        if (Math.round(viewZoom) !== zoom) {
            onZoomChange(Math.round(viewZoom));
        }

        const position3857 = fromLonLat(position);
        if (Math.abs(center[0] - position3857[0]) > 1 && Math.abs(center[1] - position3857[1]) > 1) {
            onPositionChange(toLonLat(center));
        }
    });

    useEffect(() => {
        const view = map.getView();
        view.setMinZoom(minZoom);
        view.setMaxZoom(maxZoom);
    }, [map, minZoom, maxZoom]);

    // deux effets séparés : un seul recentrerait la carte à chaque changement de zoom
    useEffect(() => {
        const view = map.getView();
        const viewZoom = view.getZoom();
        if (viewZoom === undefined || Math.round(viewZoom) !== zoom) {
            view.setZoom(zoom);
        }
    }, [map, zoom]);

    useEffect(() => {
        const view = map.getView();
        const center = view.getCenter();
        const position3857 = fromLonLat(position);
        // tolérance d’un mètre : sans elle, l’aller-retour avec le formulaire peut boucler
        if (!center || Math.abs(center[0] - position3857[0]) > 1 || Math.abs(center[1] - position3857[1]) > 1) {
            view.setCenter(position3857);
        }
    }, [map, position]);

    return null;
};

const CenteringMap: FC<CenteringMapProps> = (props) => {
    const { position, zoom, minZoom, maxZoom, extent } = props;
    const { classes } = useStyles();

    const bgLayer = usePlanIgnWmtsLayer();

    const maskLayer = useConst(
        () =>
            new VectorLayer({
                source: new VectorSource(),
                style: new Style({
                    fill: new Fill({ color: "rgba(66, 73, 73, 0.6)" }),
                    stroke: new Stroke({ color: "rgb(66, 73, 73)", width: 1 }),
                }),
            })
    );

    const markerPoint = useConst(() => new Point(fromLonLat(position)));
    const markerLayer = useConst(
        () =>
            new VectorLayer({
                source: new VectorSource({ features: [new Feature(markerPoint)] }),
                style: new Style({
                    image: new Icon({
                        src: punaise,
                        // ancrage de la punaise (non centrée)
                        anchor: [0.5, 0],
                        anchorOrigin: "bottom-left",
                    }),
                }),
            })
    );

    const scaleLine = useConst(() => new ScaleLine());
    const displayCenter = useConst(() => new DisplayCenterControl({}));
    const dragPan = useConst(() => new DragPan());
    const mouseWheelZoom = useConst(() => new MouseWheelZoom({ useAnchor: false }));

    // masque : le monde, troué par l’emprise
    useEffect(() => {
        const source = maskLayer.getSource();
        source?.clear();
        if (!extent?.length) return;

        const mask = fromExtent(worldExtent);
        const hole = fromExtent(transformExtent(extent, "EPSG:4326", "EPSG:3857")).getLinearRing(0);
        if (hole) {
            mask.appendLinearRing(hole);
        }
        source?.addFeature(new Feature(mask));
    }, [maskLayer, extent]);

    useEffect(() => {
        markerPoint.setCoordinates(fromLonLat(position));
    }, [markerPoint, position]);

    return (
        <OlMap className={classes.map} view={{ center: fromLonLat(position), zoom, minZoom, maxZoom }} defaultInteractions={false}>
            <OlLayer layer={bgLayer} />
            <OlLayer layer={maskLayer} />
            <OlLayer layer={markerLayer} />
            <OlControl control={scaleLine} />
            <OlControl control={displayCenter} />
            <OlInteraction interaction={dragPan} />
            <OlInteraction interaction={mouseWheelZoom} />
            <ViewSync {...props} />
        </OlMap>
    );
};

export default CenteringMap;

const useStyles = tss.withName({ CenteringMap }).create({
    map: {
        height: 400,
    },
});
