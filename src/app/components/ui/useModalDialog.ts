import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Comportement clavier d'un dialogue modal : le focus entre dans le dialogue à l'ouverture,
 * Tab et Maj+Tab restent à l'intérieur, Échap ferme, et le focus revient à l'élément
 * qui l'avait ouvert une fois le dialogue fermé.
 */
export function useModalDialog(ref: RefObject<HTMLElement>, open: boolean, onClose: () => void) {
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        const node = ref.current;
        if (!open || !node) return;

        const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const focusables = () =>
            Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);

        if (!node.contains(document.activeElement)) (focusables()[0] ?? node).focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onCloseRef.current();
                return;
            }
            if (event.key !== 'Tab') return;
            const items = focusables();
            if (items.length === 0) {
                event.preventDefault();
                return;
            }
            const first = items[0];
            const last = items[items.length - 1];
            const inside = node.contains(document.activeElement);
            if (event.shiftKey && (!inside || document.activeElement === first)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            if (opener?.isConnected) opener.focus();
        };
    }, [open, ref]);
}
