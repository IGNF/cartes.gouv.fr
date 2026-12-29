import { fr } from "@codegouvfr/react-dsfr";
import { FC, useEffect, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { GeostylerStyles, Service, StyleFormatEnum } from "@/@types/app";
import UploadStyleFiles from "@/components/Utils/Geostyler/UploadStyleFiles";
import ServiceMap from "@/components/Utils/ServiceMap";
import ServiceMapAlert from "@/components/Utils/ServiceMapAlert";
import { useStyleForm } from "@/contexts/StyleFormContext";
import { buildMbStyle, getMbStyleFromSLDQML } from "@/modules/Style/tmsStyle";
import { useServiceLayers } from "@/modules/WebServices";
import { decodeKeys } from "@/utils";

type StyleFilesFormType = {
    style_files: Record<string, string>;
};

type UploadLayerStylesProps = {
    service: Service;
    names: string[];
};

const UploadLayerStyles: FC<UploadLayerStylesProps> = (props) => {
    const { names, service } = props;
    const { control } = useFormContext<StyleFilesFormType>();

    const { isMapbox, isTms, styleFormats } = useStyleForm();

    const bbox = "bbox" in service.configuration.type_infos ? service.configuration.type_infos.bbox : undefined;
    const { layers: olLayers, error } = useServiceLayers(service);

    const styleFiles = useWatch({
        name: "style_files",
        control,
        compute: (value) => decodeKeys(value),
    });

    const [currentStyle, setCurrentStyle] = useState<GeostylerStyles>([]);
    // TODO refactor
    useEffect(() => {
        let cancelled = false;
        async function computeCurrentStyle() {
            if (isTms) {
                if (isMapbox) {
                    if (!cancelled && styleFiles?.["mapbox"]) {
                        const mbStyle = buildMbStyle(service, styleFiles?.["mapbox"]);
                        setCurrentStyle([
                            {
                                format: StyleFormatEnum.Mapbox,
                                style: JSON.stringify(mbStyle),
                            },
                        ]);
                    }
                } else {
                    const mbStyle = await getMbStyleFromSLDQML(service, names, styleFiles ?? {}, styleFormats ?? {});
                    if (!cancelled) {
                        setCurrentStyle([
                            {
                                format: StyleFormatEnum.Mapbox,
                                style: JSON.stringify(mbStyle),
                            },
                        ]);
                    }
                }
            } else {
                if (!cancelled) {
                    setCurrentStyle(
                        Object.entries(styleFiles ?? {}).map(([name, style]) => ({
                            name: name,
                            style: style as string,
                            format: styleFormats[name],
                        }))
                    );
                }
            }
        }
        // fichier illisible : aucun style, la couche revient au style par défaut
        computeCurrentStyle().catch(() => {
            if (!cancelled) setCurrentStyle([]);
        });
        return () => {
            cancelled = true;
        };
    }, [isTms, isMapbox, service, names, styleFiles, styleFormats]);

    return (
        <>
            {service !== undefined && (
                <>
                    <div className={fr.cx("fr-grid-row", "fr-mt-10v")}>
                        <h2 className={fr.cx("fr-mb-4v")}>Aperçu</h2>
                    </div>
                    <ServiceMapAlert error={error} />
                    <div className={fr.cx("fr-grid-row", "fr-mb-4v")}>
                        {/* sans emprise : carte au centre par défaut */}
                        <ServiceMap key={service._id} layers={olLayers} type={service.type} currentStyle={currentStyle} bbox={bbox} />
                    </div>
                </>
            )}

            <div className={fr.cx("fr-grid-row", "fr-mt-10v")}>
                <h2 className={fr.cx("fr-mb-4v")}>Couches</h2>
            </div>
            <Controller
                name="style_files"
                control={control}
                shouldUnregister={false}
                render={({ field: { value, onChange }, formState: { errors } }) => (
                    <UploadStyleFiles
                        errors={errors}
                        onChange={onChange}
                        tables={names}
                        value={value}
                        acceptedFileExtensions={isMapbox ? ["json"] : ["sld", "qml"]}
                    />
                )}
            />
        </>
    );
};

export default UploadLayerStyles;
