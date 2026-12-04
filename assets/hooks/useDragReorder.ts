import { useDrag } from "@mantine/hooks";
import { useRef, useState } from "react";

export interface DragReorderState {
    from: number;
    to: number;
    dy: number;
    height: number;
    count: number;
}

export function getDragTarget(from: number, dy: number, height: number, count: number) {
    return Math.min(Math.max(from + Math.round(dy / height), 0), count - 1);
}

export function getDragOffset(index: number, { from, to, dy, height }: DragReorderState) {
    if (index === from) return dy;
    if (from < index && index <= to) return -height;
    if (to <= index && index < from) return height;
    return 0;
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
                const handle = (event.target as HTMLElement).closest("[data-drag-handle]");
                const rows = Array.from(container.children);
                const from = handle ? rows.findIndex((row) => row.contains(handle)) : -1;
                if (from === -1) {
                    cancel();
                    return;
                }
                update({ from, to: from, dy: 0, height: rows[from].getBoundingClientRect().height, count });
                return;
            }

            const current = stateRef.current;
            if (!current) return;

            if (last) {
                update(null);
                // Une ligne ajoutée ou supprimée pendant le geste rend les indices caducs
                if (!canceled && current.from !== current.to && current.count === count) onReorder(current.from, current.to);
                return;
            }

            const dy = movement[1];
            update({ ...current, dy, to: getDragTarget(current.from, dy, current.height, count) });
        },
        { axis: "y" }
    );

    return {
        ref,
        dragIndex: state?.from ?? -1,
        getOffset: (index: number) => (state ? getDragOffset(index, state) : 0),
    };
}
