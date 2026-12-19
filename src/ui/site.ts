import '@fontsource/chakra-petch/latin-300.css';
import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-600.css';
import { t } from '../i18n/ui.ts';
import '../styles/base.css';
import '../styles/layout.css';

/** Behaviour shared by every page: mobile navigation, language switcher and copyright years. */
export function initSite(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.navbar__toggler');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = (open: boolean) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', t(open ? 'menu.close' : 'menu.open'));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  // Switching language keeps the selection, the open tool and the section.
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
    link.addEventListener('click', () => {
      const url = new URL(link.href, window.location.href);
      url.search = window.location.search;
      url.hash = window.location.hash;
      link.href = url.toString();
    });
  }

  const years = document.querySelector('[data-copyright-years]');
  const now = new Date().getFullYear();
  if (years && now > 2023) years.textContent = `2023–${now}`;
}
