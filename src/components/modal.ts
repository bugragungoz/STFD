import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * What every window inside the window does: focus moves in and is trapped, Escape closes the topmost
 * one, focus returns to what opened it. The box is a child of its `.scrim`.
 */
export function useModal(ref: RefObject<HTMLElement>, onClose: () => void, { busy = false, initialFocus = '' } = {}): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  // Layout effect: focus moves in before the first paint, so a key pressed right away reaches the box.
  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current!;
    const first = (initialFocus && box.querySelector<HTMLElement>(initialFocus)) || box.querySelector<HTMLElement>('[data-autofocus]') ||
      box.querySelector<HTMLElement>('.dialog-body ' + FOCUSABLE) || box.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const topmost = () => {
      const scrims = document.querySelectorAll('.scrim');
      return scrims[scrims.length - 1] === box.parentElement;
    };
    // Escape is heard on the document (wherever focus is) but only by the topmost box.
    const onDocKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !topmost()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!busyRef.current) closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) return;
      const firstEl = items[0]!;
      const lastEl = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onDocKey, true);
    box.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onDocKey, true);
      box.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);
}
