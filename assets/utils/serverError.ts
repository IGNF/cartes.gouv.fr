// page d’erreur rendue par Symfony (templates/bundles/TwigBundle/Exception) : attributs data-* de #root, null hors erreur
const rootDataset = document.getElementById("root")?.dataset;
const status = Number(rootDataset?.["errorStatus"]);

export const serverError: { status: number; authenticated: boolean } | null =
    Number.isInteger(status) && status >= 400 ? { status, authenticated: rootDataset?.["errorAuthenticated"] !== undefined } : null;
