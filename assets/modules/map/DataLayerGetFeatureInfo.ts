import DOMPurify from "dompurify";
import GetFeatureInfo from "geopf-extensions-openlayers/src/packages/Controls/GetFeatureInfo/GetFeatureInfo";
import type BaseLayer from "ol/layer/Base";
import type Layer from "ol/layer/Layer";

import olDefaults from "@/data/ol-defaults.json";

import "./styles";

const isBackgroundLayer = (layer: BaseLayer | undefined) => layer?.get("name") === olDefaults.default_background_layer;

const HTML_ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

// titre et réponse insérés en HTML par la bibliothèque : échappés ou assainis ; fond de carte ignoré (source WMTS sans getFeatureInfoUrl)
export default class DataLayerGetFeatureInfo extends GetFeatureInfo {
    constructor() {
        // comme entree-carto : `position` place le panneau dans le conteneur des boutons (sinon .fr-modal du DSFR l’écrase) ; option absente des types
        super({ active: true, position: "top-left" } as ConstructorParameters<typeof GetFeatureInfo>[0]);
    }

    override getLayerTitle(gfiLayer: Layer): string {
        return super.getLayerTitle(gfiLayer).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
    }

    override getGetFeatureInfoLayer(layer: Layer): unknown {
        return isBackgroundLayer(layer) ? { format: "unknown", layer } : super.getGetFeatureInfoLayer(layer);
    }

    // reçoit l’entrée du contrôle ({ layer, url… }), déclarée Layer par la bibliothèque
    override getGetFeatureInfoContent(gfiLayer: Layer & { layer?: BaseLayer }): Promise<unknown> {
        if (isBackgroundLayer(gfiLayer.layer)) return Promise.resolve(null);
        return (super.getGetFeatureInfoContent(gfiLayer) as Promise<unknown>).then((content) =>
            typeof content === "string" ? DOMPurify.sanitize(content) : content
        );
    }
}
