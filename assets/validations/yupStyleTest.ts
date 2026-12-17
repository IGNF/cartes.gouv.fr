import type { TestContext, ValidationError } from "yup";

import type { Service, StyleFormat } from "@/@types/app";
import { getTranslation } from "@/i18n";
import { validateStyle } from "./validateStyle";

/** Adaptateur du formulaire yup : contrôle un fichier de style et traduit son problème. Disparaît avec #1139. */
export async function yupStyleTest(text: string, format: StyleFormat, service: Service, ctx: TestContext): Promise<ValidationError | true> {
    const problem = await validateStyle(text, format, service);
    if (!problem) return true;
    if ("raw" in problem) return ctx.createError({ message: problem.raw });

    // les clés et leurs paramètres sont ceux du fichier de traduction de `ns`
    const { t } = getTranslation(problem.ns) as { t: (key: string, params?: Record<string, unknown>) => string };
    return ctx.createError({ message: t(problem.key, problem.params) });
}
