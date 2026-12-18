import { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, ErrorComponentProps, Outlet, redirect, SearchParamError, useRouter } from "@tanstack/react-router";

import AppLayout from "@/components/Layout/AppLayout";
import Main from "@/components/Layout/Main";
import LoadingText from "@/components/Utils/LoadingText";
import PageNotFoundWithLayout from "@/pages/error/PageNotFoundWithLayout";
import ServerError from "@/pages/error/ServerError";
import UnexpectedError from "@/pages/error/UnexpectedError";
import { serverError } from "@/utils/serverError";

// adresse de la page d’erreur rendue par Symfony, notée au premier chargement
let serverErrorHref: string | undefined;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    // page d’erreur Symfony : aucune route ne se charge (la garde de _private renverrait au login), une autre adresse recharge la page
    beforeLoad: ({ location }) => {
        if (serverError === null) return;
        // sans l’ancre : un lien d’évitement (#main) rechargerait en boucle la même page
        const href = location.publicHref.split("#")[0];
        serverErrorHref ??= href;
        if (href !== serverErrorHref) {
            throw redirect({ href, reloadDocument: true });
        }
        throw new Error(`Erreur ${serverError.status}`);
    },
    component: Outlet,
    pendingComponent: RootPending,
    errorComponent: RootError,
    notFoundComponent: PageNotFoundWithLayout,
});

function RootPending() {
    return (
        <AppLayout>
            <Main>
                <LoadingText withSpinnerIcon />
            </Main>
        </AppLayout>
    );
}

function RootError({ error }: ErrorComponentProps) {
    const router = useRouter();

    // un échec de validateSearch arrive en SearchParamError, jamais au notFoundComponent
    if (error instanceof SearchParamError || serverError?.status === 404) {
        return <PageNotFoundWithLayout />;
    }

    if (serverError !== null) {
        return (
            <AppLayout>
                <ServerError status={serverError.status} />
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <UnexpectedError message={error instanceof Error ? error.message : undefined} onRetry={() => void router.invalidate()} />
        </AppLayout>
    );
}
