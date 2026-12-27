// Small, local line drawings so the handset works offline at any pixel ratio.
export const apps = {
  jobs: ['Jobs', '#ffba4e', 'M3 8h18v12H3zM8 8V5h8v3M3 12l9 2 9-2m-9 1v3'],
  places: [
    'Places',
    '#58dfbf',
    'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  ],
  map: ['Maps', '#90d7ff', 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'],
  wallet: ['Wallet', '#ff9276', 'M20 9V7H4v13h16v-4M4 7l13-4v4m4 4h-6a2 2 0 0 0 0 4h6zm-5 2h.01'],
  bank: ['Bank', '#ffe2a0', 'M3 8l9-5 9 5zM4 18h16M2 21h20M6 11v4m4-4v4m4-4v4m4-4v4'],
  bag: ['Bag', '#c7beff', 'M5 8h14l2 13H3zM9 11V6a3 3 0 0 1 6 0v5'],
  messages: ['Messages', '#b9ea87', 'M4 4h16v13H9l-5 4zM8 9h8M8 12h5'],
  wardrobe: ['Wardrobe', '#ffc2d1', 'M8 4a4 4 0 0 0 8 0l6 4-3 4-2-1v10H7V11l-2 1-3-4z'],
  homes: ['Homes', '#83d3d0', 'M2 11l10-8 10 8m-17 0v9h14v-9M10 20v-6h4v6'],
  camera: ['Camera', '#ffdd80', 'M3 7h4l2-3h6l2 3h4v12H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  photos: ['Photos', '#93c5ff', 'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h.1'],
  saves: ['Saves', '#fdab84', 'M4 3h12l4 4v14H4zM8 3v6h8V3M8 21v-8h8v8'],
} as const;
export type App = keyof typeof apps;
export function icon(app: App) {
  const [, color, path] = apps[app];
  return `<i class="app-icon" style="--tile:${color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></i>`;
}
export const coast = `<svg class="coast-art" viewBox="0 0 320 115" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<defs><linearGradient id="dusk"><stop stop-color="#154864"/><stop offset=".64" stop-color="#459099"/><stop offset="1" stop-color="#ffc883"/></linearGradient></defs>
<path fill="url(#dusk)" d="M0 0h320v115H0z"/><circle fill="#fff2b5" cx="257" cy="50" r="27"/>
<path fill="#52818b" d="M0 62L89 52l31 14 61-22 17 4 33 19 50-15 39-32v60H0"/>
<path fill="#2d6679" d="M0 67l111-13 30 16 39-13 20 9 17-3 18 8 85-30v52H0"/>
<path fill="#20445c" d="M260 77l22-14 38-18v33z"/><path fill="#f39962" d="M272 72V55l7-4 7 4v17zm24-7V43l6-3 7 4v21z"/>
<path fill="#ffdda2" d="M282 66V39h11v27zm24-7V27h6v32zm-34 13V55l7-4v21"/><path fill="#b8503a" d="M281 40l6-6 7 6zm23-12l5-9 5 9z"/>
<path fill="#164258" d="M285 44h2v4h-2zm4 0h2v4h-2zm-13 13h2v4h-2zm32-25h2v5h-2zM264 75l20-10 36-15v31z"/>
<path fill="#16657a" d="M0 75h320v40H0z"/><path fill="#469ba0" d="M98 79h214l-50 2zm81 20h99l-47 3zm-20 9h161l-35 5z"/>
<path fill="#fdd17e" d="M231 78h49l-15 2-16 1zm14 7h29l-17 2zm-12 7h33l-25 2zm18 6h19l-10 2zm-13 7h20l-8 2z"/>
<path fill="#ffefd5" d="M211 46v37h-21zm3 6 15 30h-15z"/><path fill="#173b53" d="M185 85h48l-8 6h-34z"/>
<path fill="none" stroke="#215267" stroke-width="1.6" d="M219 26q5-1 7 3 3-5 7-5m-33 11q3-1 6 1 2-3 5-3"/></svg>`;
