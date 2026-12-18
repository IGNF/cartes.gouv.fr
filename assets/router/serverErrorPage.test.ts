// @vitest-environment jsdom
import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";

import { Route } from "../routes/__root";

vi.mock("@/env", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/env")>()), serverErrorStatus: 503 }));

function beforeLoadAt(publicHref: string): unknown {
    try {
        // seul location.publicHref est lu par la garde
        Route.options.beforeLoad?.({ location: { publicHref } } as unknown as Parameters<NonNullable<typeof Route.options.beforeLoad>>[0]);
    } catch (thrown) {
        return thrown;
    }
    throw new Error("beforeLoad aurait dû lever");
}

describe("page d’erreur Symfony", () => {
    it("reste sur l’erreur à la même adresse, même avec une ancre, et recharge pour une autre adresse", () => {
        expect(beforeLoadAt("/publier-une-donnee")).toEqual(new Error("Erreur 503"));
        expect(beforeLoadAt("/publier-une-donnee#main")).toEqual(new Error("Erreur 503"));

        const redirect = beforeLoadAt("/tableau-de-bord#main");
        expect(isRedirect(redirect)).toBe(true);
        expect(redirect).toMatchObject({ options: { href: "/tableau-de-bord", reloadDocument: true } });
    });
});
