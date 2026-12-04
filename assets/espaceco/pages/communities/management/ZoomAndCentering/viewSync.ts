import type { Coordinate } from "ol/coordinate";

/** Vrai si deux coordonnées EPSG:3857 diffèrent de plus d’un mètre sur l’un des deux axes. */
export function hasMoved(a: Coordinate, b: Coordinate): boolean {
    return Math.abs(a[0] - b[0]) > 1 || Math.abs(a[1] - b[1]) > 1;
}

export function clampZoom(zoom: number, min: number, max: number): number {
    return Math.min(Math.max(zoom, min), max);
}
