import { fr } from "@codegouvfr/react-dsfr";
import { Range } from "@codegouvfr/react-dsfr/Range";
import { ScaleLine } from "ol/control";
import { fromLonLat } from "ol/proj";
import { FC, memo, ReactNode, useEffect } from "react";
import { tss } from "tss-react";

import { OlControl, OlLayer, OlMap, useConst, useOlMap } from "@/lib/react-ol";
import usePlanIgnWmtsLayer from "@/modules/map/usePlanIgnWmtsLayer";

import olDefaults from "@/data/ol-defaults.json";

import "ol/ol.css";

type ZoomRangeProps = {
    label?: ReactNode;
    hintText?: ReactNode;
    min: number;
    max: number;
    small?: boolean;
    disableSlider?: true;
    values: number[];
    onChange: (values: number[]) => void;
    center?: number[];
};

const ZoomLevel: FC<{ zoom: number; center: number[] }> = ({ zoom, center }) => {
    const map = useOlMap();

    useEffect(() => {
        map.getView().setZoom(zoom);
    }, [map, zoom]);

    useEffect(() => {
        map.getView().setCenter(fromLonLat(center));
    }, [map, center]);

    return null;
};

const ZoomRange: FC<ZoomRangeProps> = (props) => {
    const { label, hintText, min, max, disableSlider, values, onChange, small = false, center = olDefaults.center } = props;
    const { classes, cx } = useStyles();

    // une couche ne vit que sur une carte : un fond par carte
    const leftBgLayer = usePlanIgnWmtsLayer();
    const rightBgLayer = usePlanIgnWmtsLayer();
    const leftScaleLine = useConst(() => new ScaleLine());
    const rightScaleLine = useConst(() => new ScaleLine());

    const mapClassName = cx(classes.map, small && classes.small);

    return (
        <div className={fr.cx("fr-my-2v")}>
            {label && (
                <label className={fr.cx("fr-label")}>
                    {label}
                    {hintText && <span className={"fr-hint-text"}>{hintText}</span>}
                </label>
            )}
            <div className={classes.maps}>
                <OlMap
                    className={mapClassName}
                    view={{ projection: olDefaults.projection, center: fromLonLat(center), zoom: values[0] }}
                    defaultControls={false}
                    defaultInteractions={false}
                >
                    <OlLayer layer={leftBgLayer} />
                    <OlControl control={leftScaleLine} />
                    <ZoomLevel zoom={values[0]} center={center} />
                </OlMap>
                <OlMap
                    className={cx(mapClassName, classes.right)}
                    view={{ projection: olDefaults.projection, center: fromLonLat(center), zoom: values[1] }}
                    defaultControls={false}
                    defaultInteractions={false}
                >
                    <OlLayer layer={rightBgLayer} />
                    <OlControl control={rightScaleLine} />
                    <ZoomLevel zoom={values[1]} center={center} />
                </OlMap>
            </div>
            <Range
                label={null}
                min={min}
                max={max}
                disabled={disableSlider}
                double
                small
                step={1}
                nativeInputProps={[
                    {
                        value: values[0],
                        onChange: (e) => {
                            const v = [...values];
                            v[0] = Number(e.currentTarget.value);
                            onChange(v);
                        },
                    },
                    {
                        value: values[1],
                        onChange: (e) => {
                            const v = [...values];
                            v[1] = Number(e.currentTarget.value);
                            onChange(v);
                        },
                    },
                ]}
            />
        </div>
    );
};

export default memo(ZoomRange);

const useStyles = tss.withName({ ZoomRange }).create({
    maps: {
        display: "flex",
    },
    map: {
        height: 300,
        border: "1px solid lightgray",
        flex: "0 1 50%",
        margin: "0 1em",
    },
    right: {
        marginLeft: 0,
    },
    small: {
        height: 150,
    },
});
