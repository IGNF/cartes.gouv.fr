import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";
import { UseMutationResult } from "@tanstack/react-query";

import LoadingIcon from "@/components/Utils/LoadingIcon";
import Wait from "@/components/Utils/Wait";
import { useTranslation } from "@/i18n";

type AddToSandboxFeedbackProps = {
    mutation: Pick<UseMutationResult<undefined, Error>, "isPending" | "error" | "submittedAt">;
};

export default function AddToSandboxFeedback({ mutation }: AddToSandboxFeedbackProps) {
    const { t: tCommon } = useTranslation("Common");

    return (
        <>
            {/* message fixe : le détail technique (timeout, URL amont) n’aide pas l’utilisateur */}
            {mutation.error && (
                <Alert key={mutation.submittedAt} title={tCommon("add_to_sandbox_error")} closable severity="error" className={fr.cx("fr-mb-4v")} />
            )}

            {mutation.isPending && (
                <Wait>
                    <div className={fr.cx("fr-container")}>
                        <div className={fr.cx("fr-grid-row", "fr-grid-row--middle")}>
                            <div className={fr.cx("fr-col-2")}>
                                <LoadingIcon />
                            </div>
                            <div className={fr.cx("fr-col-10")}>
                                <h6 className={fr.cx("fr-h6", "fr-m-0")}>{tCommon("add_to_sandbox_pending")}</h6>
                            </div>
                        </div>
                    </div>
                </Wait>
            )}
        </>
    );
}
