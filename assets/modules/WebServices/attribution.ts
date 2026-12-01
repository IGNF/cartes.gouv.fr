import type { Service } from "@/@types/app";
import { getTranslation } from "@/i18n";

const { t: tCommon } = getTranslation("Common");

// Seules les URL http(s) sont acceptées dans l’attribution (pas de javascript:, data:…)
const httpUrl = (value: string): string | undefined => {
    try {
        const { protocol } = new URL(value);
        return protocol === "http:" || protocol === "https:" ? value : undefined;
    } catch {
        return undefined;
    }
};

export function getAttribution(service: Service): string | undefined {
    if (!("attribution" in service.configuration) || !service.configuration.attribution) {
        return undefined;
    }
    const attribution = service.configuration.attribution;

    // Valeurs saisies par les producteurs : construction par le DOM pour les échapper
    const href = httpUrl(attribution.url);
    const container = document.createElement(href ? "a" : "span");
    if (href) {
        container.setAttribute("href", href);
        container.setAttribute("title", `${attribution.title} - ${tCommon("new_window")}`);
        container.setAttribute("target", "_blank");
    }

    const logoUrl = attribution.logo ? httpUrl(attribution.logo.url) : undefined;
    if (logoUrl) {
        const logo = document.createElement("img");
        logo.setAttribute("src", logoUrl);
        container.append(logo, " ");
    }
    container.append(attribution.title);

    return container.outerHTML;
}
