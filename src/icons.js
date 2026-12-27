const paths={
  cube:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
  auto:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none"/>',
  hand:'<path d="M8.5 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-.4c-2.8 0-4.8-2-6.2-4l-4-5a1.8 1.8 0 0 1 2.6-2.5z"/>',
  teach:'<path d="M6 6h5a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9"/><circle cx="5" cy="6" r="3"/><circle cx="19" cy="20" r="2"/><path d="M19 3v8m-4-4h8"/>',
  play:'<path d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1z" fill="currentColor" stroke="none"/>',
  step:'<path d="M6 5v14l10-7zM19 5v14"/>',
  pause:'<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
  reset:'<path d="M4 11a8 8 0 1 1 1.4 6M4 4v7h7"/>',
  stop:'<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8Z"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" stroke="none" fill="currentColor"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  view:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="4"/>',
  fit:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  expand:'<path d="M15 3h6v6m0-6-7 7M3 15v6h6m-6 0 7-7M3 9V3h6m6 18h6v-6"/>',
  help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.4 9a2.7 2.7 0 1 1 4.4 2c-1.1.8-1.8 1.3-1.8 2.7M12 17v.1"/>',
  points:'<path d="M5 3h7l9 9-9 9-9-9V5Z"/><circle cx="8" cy="8" r="1.5"/>',
  trail:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8" stroke-dasharray="2 3"/>',
  grid:'<path d="m12 3 10 6-10 6L2 9zM2 13l10 6 10-6M2 17l10 6 10-6M7 6l10 6m0-6L7 12"/>',
  chart:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  list:'<path d="M4 5v14m6-12h10M10 12h10M10 17h10"/><circle cx="4" cy="5" r="1" fill="currentColor"/><circle cx="4" cy="19" r="1" fill="currentColor"/>',
  pointer:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  plus:'<path d="M5 12h14M12 5v14"/>', minus:'<path d="M5 12h14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  grip:'<path d="M7 3h10v6H7zM12 9v4m-8 7v-7h16v7m-16 0h3m13 0h-3"/>',
  upload:'<path d="M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5"/>',
  save:'<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
  bin:'<path d="M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
  moveUp:'<path d="M12 20V4M6 10l6-6 6 6"/>',
  moveDown:'<path d="M12 4v16m6-6-6 6-6-6"/>',
  target:'<circle cx="12" cy="12" r="7.5"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/><circle cx="12" cy="12" r="1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  prog:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="9" cy="18" r="2" fill="white"/>',
}
export function icon(name,n=18) {
  return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
}
export function icons(root=document) {
  root.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon,Number(i.dataset.size)||18))
}
