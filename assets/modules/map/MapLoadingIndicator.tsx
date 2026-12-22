import { keyframes } from "@emotion/react";
import { useEffect } from "react";
import { tss } from "tss-react";

import { useOlLoading, useOlMap } from "@/lib/react-ol";

/** À placer sous `<OlMap>` : affiche un indicateur sur la carte pendant le chargement des tuiles. */
export default function MapLoadingIndicator() {
    const map = useOlMap();
    const loading = useOlLoading();
    const { classes } = useStyles();

    useEffect(() => {
        if (!loading) return;

        const target = map.getTargetElement();
        const classNames = classes.spinner.split(" ");
        target?.classList.add(...classNames);
        return () => target?.classList.remove(...classNames);
    }, [map, loading, classes.spinner]);

    return null;
}

const spin = keyframes`
    to { transform: rotate(360deg); }
`;

const useStyles = tss.withName({ MapLoadingIndicator }).create({
    spinner: {
        position: "relative",
        "&::after": {
            content: '""',
            boxSizing: "border-box",
            position: "absolute",
            top: "50%",
            left: "50%",
            width: 40,
            height: 40,
            marginTop: -20,
            marginLeft: -20,
            borderRadius: "50%",
            border: "5px solid rgba(180, 180, 180, 0.6)",
            borderTopColor: "rgba(0, 0, 0, 0.6)",
            animation: `${spin} 0.6s linear infinite`,
        },
    },
});
