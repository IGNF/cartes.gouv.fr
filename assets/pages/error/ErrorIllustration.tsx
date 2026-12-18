import { fr } from "@codegouvfr/react-dsfr";
import { FC } from "react";

import ovoidSvgUrl from "@codegouvfr/react-dsfr/dsfr/artwork/background/ovoid.svg?no-inline";
import technicalErrorSvgUrl from "@codegouvfr/react-dsfr/dsfr/artwork/pictograms/system/technical-error.svg?no-inline";

const ErrorIllustration: FC = () => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        className={fr.cx("fr-responsive-img", "fr-artwork")}
        aria-hidden="true"
        width="160"
        height="200"
        viewBox="0 0 160 200"
    >
        <use className={fr.cx("fr-artwork-motif")} href={`${ovoidSvgUrl}#artwork-motif`} />
        <use className={fr.cx("fr-artwork-background")} href={`${ovoidSvgUrl}#artwork-background`} />
        <g transform="translate(40, 60)">
            <use className={fr.cx("fr-artwork-decorative")} href={`${technicalErrorSvgUrl}#artwork-decorative`} />
            <use className={fr.cx("fr-artwork-minor")} href={`${technicalErrorSvgUrl}#artwork-minor`} />
            <use className={fr.cx("fr-artwork-major")} href={`${technicalErrorSvgUrl}#artwork-major`} />
        </g>
    </svg>
);

export default ErrorIllustration;
