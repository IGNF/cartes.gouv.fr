import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";
import { type Service } from "@/@types/app";
import ServiceMap from "@/components/Utils/ServiceMap";
import ServiceMapAlert from "@/components/Utils/ServiceMapAlert";
import StylesList from "@/entrepot/pages/service/view/Style/StylesList";
import useServiceRights from "@/hooks/useServiceRights";
import { useTranslation } from "@/i18n";
import { useServiceLayers } from "@/modules/WebServices";
import { getServiceType } from "@/utils";

type ServicePreviewSectionProps = {
    datastoreId: string;
    datasheetName: string;
    service: Service;
};

export default function ServicePreviewSection({ datastoreId, datasheetName, service }: ServicePreviewSectionProps) {
    const { t } = useTranslation("ServicePage");
    const { canEdit } = useServiceRights();
    const type = getServiceType(service);
    const canManageStyles = canEdit && (type === "wfs" || type === "tms");

    const typeInfos = service.configuration.type_infos;
    const bbox = "bbox" in typeInfos ? typeInfos.bbox : undefined;

    const { layers: olLayers, error } = useServiceLayers(service, { enabled: service.open });

    const currentStyle = service.configuration.styles?.find((style) => style.current);

    const preview = !service.open ? (
        <Alert severity="info" small description={t("preview.restricted")} />
    ) : (
        <>
            <ServiceMapAlert error={error} />
            {/* sans emprise : carte au centre par défaut */}
            <ServiceMap key={service._id} layers={olLayers} currentStyle={currentStyle} type={service.type} bbox={bbox} />
        </>
    );

    return (
        <div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
            <div className={fr.cx("fr-col-12", canManageStyles && "fr-col-md-8")}>{preview}</div>
            {canManageStyles && (
                <div className={fr.cx("fr-col-12", "fr-col-md-4")}>
                    <StylesList datastoreId={datastoreId} datasheetName={datasheetName} offeringId={service._id} service={service} />
                </div>
            )}
        </div>
    );
}
