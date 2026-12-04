import type BaseLayer from "ol/layer/Base";
import VectorLayer from "ol/layer/Vector";
import VectorTileLayer from "ol/layer/VectorTile";

import type { CartesStyle, GeostylerStyle, GeostylerStyles, StyleLayer } from "@/@types/app";

export function isCarteStyle(style: CartesStyle | GeostylerStyles): style is CartesStyle {
    return "name" in style && "layers" in style;
}

/** Seules les couches vecteur (WFS) et de tuiles vectorielles (TMS) reçoivent un style. */
export function isStylableLayer(layer: BaseLayer): layer is VectorLayer | VectorTileLayer {
    return layer instanceof VectorLayer || layer instanceof VectorTileLayer;
}

/** Entrée du style pour une couche : celle du même nom pour un WFS, la première pour un TMS. */
export function findStyleFor(layer: BaseLayer, style: CartesStyle | GeostylerStyles | undefined): StyleLayer | GeostylerStyle | undefined {
    if (!style || !isStylableLayer(layer)) return undefined;

    const entries: (StyleLayer | GeostylerStyle)[] = isCarteStyle(style) ? style.layers : style;
    return layer instanceof VectorLayer ? entries.find((entry) => entry.name === layer.get("name")) : entries[0];
}
