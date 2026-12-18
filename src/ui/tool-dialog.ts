import { h } from './dom.ts';

export interface ToolDialog {
  open(content: HTMLElement, opener?: Element | null): void;
  close(): void;
  readonly isOpen: boolean;
}

/**
 * Modal dialog that shows a tool card. Uses the native <dialog> element (focus
 * trapping, Escape, inert background) and returns focus to the element that
 * opened it. The card itself provides the close button.
 */
export function createToolDialog(onClose?: () => void): ToolDialog {
  const dialog = h('dialog', { class: 'dialog', closedby: 'any' });
  document.body.append(dialog);
  let opener: HTMLElement | null = null;

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.replaceChildren();
    // The list may have been re-rendered meanwhile: fall back to the same tool's button.
    const key = opener?.getAttribute('data-open');
    const target = opener?.isConnected
      ? opener
      : key
        ? document.querySelector<HTMLElement>(`[data-open="${key}"]`)
        : null;
    target?.focus({ preventScroll: true });
    opener = null;
    onClose?.();
  });

  return {
    open(content, from) {
      opener = from instanceof HTMLElement ? from : (document.activeElement as HTMLElement | null);
      dialog.replaceChildren(content);
      const heading = content.querySelector('h2, h3');
      if (heading?.id) dialog.setAttribute('aria-labelledby', heading.id);
      if (!dialog.open) dialog.showModal();
      content.querySelector<HTMLElement>('h2, h3')?.focus({ preventScroll: true });
    },
    close() {
      if (dialog.open) dialog.close();
    },
    get isOpen() {
      return dialog.open;
    },
  };
}
