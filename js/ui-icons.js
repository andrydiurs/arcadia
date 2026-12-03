// Versioni 2D semplificate delle icone (legenda, filtri, lista).
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${body}</svg>`;
export const CAT_SVG = {
  lancio: svg('<path d="M12 2l4 6v9H8V8z"/><path d="M8 13l-3.5 5H8zM16 13l3.5 5H16z"/><path d="M10 19h4l-2 3z"/>'),
  starship: svg('<path d="M8.5 9c0-3 1.5-5.5 3.5-7 2 1.5 3.5 4 3.5 7v10h-7z"/><path d="M6 17l2.5-1.2v4.2H6zM18 17l-2.5-1.2v4.2H18z"/>'),
  scienza: svg('<path d="M12 2.5l6.2 3.6v7.2L12 17l-6.2-3.7V6.1z"/><path d="M10.8 17h2.4v5h-2.4z"/>'),
  esplorazione: svg('<rect x="5" y="10" width="14" height="5" rx="1"/><rect x="8" y="6.5" width="7" height="3.5"/><path d="M17.5 4v6" stroke="currentColor" stroke-width="1.4"/><circle cx="17.5" cy="3.8" r="1.5"/><circle cx="6.5" cy="18" r="2.4"/><circle cx="12" cy="18" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/>'),
  industria: svg('<path d="M2.5 21V12h6v9zM8.5 21V3.5h6.5V21zM15 21v-7h6.5v7z"/>'),
  stazioni: svg('<rect x="9" y="8.5" width="6" height="7"/><rect x="0.8" y="8" width="6.4" height="8"/><rect x="16.8" y="8" width="6.4" height="8"/><path d="M7 12h2M15 12h2" stroke="currentColor" stroke-width="1.6"/>'),
  altro: svg('<path d="M12 2l8 10-8 10-8-10z"/>'),
  star: svg('<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9 5.9 20.4l1.5-6.8L2.2 9l6.9-.7z"/>'),
  site: svg('<path d="M12 22V9"/><path d="M8 22h8" stroke="currentColor" stroke-width="2"/><rect x="9" y="3" width="6" height="6"/>'),
};
