import { t } from '../i18n/ui.ts';
import { copyText, toast } from './dom.ts';

/** APA / BibTeX tabs of the "Cite as" box and their copy button. */
export function initCitation(): void {
  const root = document.querySelector<HTMLElement>('[data-citation]');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const copy = root.querySelector<HTMLButtonElement>('[data-copy-citation]');
  const panelOf = (tab: HTMLElement) => document.getElementById(tab.getAttribute('aria-controls') ?? '');

  function select(tab: HTMLButtonElement, focus = false): void {
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.tabIndex = selected ? 0 : -1;
      const panel = panelOf(other);
      if (panel) panel.hidden = !selected;
    }
    if (focus) tab.focus();
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const target =
        event.key === 'ArrowRight'
          ? tabs[(index + 1) % tabs.length]
          : event.key === 'ArrowLeft'
            ? tabs[(index - 1 + tabs.length) % tabs.length]
            : event.key === 'Home'
              ? tabs[0]
              : event.key === 'End'
                ? tabs[tabs.length - 1]
                : undefined;
      if (!target) return;
      event.preventDefault();
      select(target, true);
    });
  }

  copy?.addEventListener('click', () => {
    const tab = tabs.find((item) => item.getAttribute('aria-selected') === 'true') ?? tabs[0];
    const panel = tab ? panelOf(tab) : null;
    if (!tab || !panel) return;
    const isCode = panel.querySelector('pre') !== null;
    const text = isCode ? panel.textContent.trim() : panel.textContent.replace(/\s+/g, ' ').trim();
    void copyText(text).then((ok) => {
      if (!ok) return;
      toast(t('cite.copied', { format: tab.textContent.trim() }));
      copy.textContent = t('cite.done');
      copy.classList.add('is-done');
      window.setTimeout(() => {
        copy.textContent = t('cite.copy');
        copy.classList.remove('is-done');
      }, 1600);
    });
  });
}
