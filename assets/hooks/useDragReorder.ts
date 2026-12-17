import { useDrag } from "@mantine/hooks";
import { type KeyboardEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

export interface DragReorderState {
    from: number;
    to: number;
    dy: number;
    /** hauteurs des lignes mesurées au début du geste : elles peuvent différer */
    heights: number[];
}

// La ligne saisie prend la place d’une voisine dès que son bord dépasse le milieu de celle-ci
export function getDragTarget(from: number, dy: number, heights: number[]) {
    const tops = heights.map((_, i) => heights.slice(0, i).reduce((sum, height) => sum + height, 0));
    const middle = (i: number) => tops[i] + heights[i] / 2;
    const top = tops[from] + dy;
    const bottom = top + heights[from];
    let to = from;
    while (to + 1 < heights.length && bottom > middle(to + 1)) to++;
    while (to - 1 >= 0 && top < middle(to - 1)) to--;
    return to;
}

export function getDragOffset(index: number, { from, to, dy, heights }: DragReorderState) {
    if (index === from) return dy;
    if (from < index && index <= to) return -heights[from];
    if (to <= index && index < from) return heights[from];
    return 0;
}

// Rang de la ligne saisie par sa poignée, -1 sinon ; une poignée d’une liste imbriquée marquée `[data-drag-list]` revient à cette liste
export function dragRowIndex(container: HTMLElement, target: HTMLElement) {
    const handle = target.closest("[data-drag-handle]");
    const list = handle?.closest("[data-drag-list]");
    if (!handle || (list && list !== container)) return -1;
    return Array.from(container.children).findIndex((row) => row.contains(handle));
}

// Réordonne les enfants directs du conteneur `ref`, saisis par un élément `[data-drag-handle]`
export function useDragReorder(count: number, onReorder: (from: number, to: number) => void) {
    const [state, setState] = useState<DragReorderState | null>(null);
    const stateRef = useRef<DragReorderState | null>(null);

    const update = (next: DragReorderState | null) => {
        stateRef.current = next;
        setState(next);
    };

    // Avec le seuil par défaut (0), le premier événement est le pointerdown sur le conteneur : currentTarget en dépend
    const { ref } = useDrag<HTMLDivElement>(
        ({ first, last, canceled, movement, event, cancel }) => {
            if (first) {
                const container = event.currentTarget as HTMLElement;
                const rows = Array.from(container.children);
                const from = dragRowIndex(container, event.target as HTMLElement);
                if (from === -1) {
                    cancel();
                    return;
                }
                update({ from, to: from, dy: 0, heights: rows.map((row) => row.getBoundingClientRect().height) });
                return;
            }

            const current = stateRef.current;
            if (!current) return;

            if (last) {
                update(null);
                // Une ligne ajoutée ou supprimée pendant le geste rend les indices caducs
                if (!canceled && current.from !== current.to && current.heights.length === count) onReorder(current.from, current.to);
                return;
            }

            const dy = movement[1];
            update({ ...current, dy, to: getDragTarget(current.from, dy, current.heights) });
        },
        { axis: "y" }
    );

    return {
        ref,
        dragIndex: state?.from ?? -1,
        getOffset: (index: number) => (state ? getDragOffset(index, state) : 0),
    };
}

// Poignée au clavier : flèche haut ou bas, déplacement d’une place
export function moveOnArrowKey(event: KeyboardEvent, index: number, onMove: (from: number, to: number) => void) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    onMove(index, index + step);
}

// Déplacement au clavier : glissement View Transitions sauf mouvement réduit ou `transition: false`, nouvelle position annoncée au lecteur d’écran
export function useAnimatedMove(
    count: number,
    move: (from: number, to: number) => void,
    announce: (position: number, count: number) => string,
    { transition = true }: { transition?: boolean } = {}
) {
    const [announcement, setAnnouncement] = useState("");
    const movePending = useRef(false);

    const moveWithTransition = (from: number, to: number) => {
        if (to < 0 || to >= count || movePending.current) return;
        // Les navigateurs sans View Transitions et le mouvement réduit gardent un déplacement instantané
        if (transition && "startViewTransition" in document && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            // Le déplacement part à l’image suivante : un appui avant lirait un indice périmé
            movePending.current = true;
            const release = () => (movePending.current = false);
            document.startViewTransition(() => flushSync(() => move(from, to))).updateCallbackDone.then(release, release);
        } else {
            move(from, to);
        }
        // Vider puis remplir : un texte identique au précédent ne serait pas relu
        setAnnouncement("");
        requestAnimationFrame(() => setAnnouncement(announce(to + 1, count)));
    };

    return { announcement, moveWithTransition };
}
