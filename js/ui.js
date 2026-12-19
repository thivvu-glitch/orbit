// Kleine HTML-Helfer. Alle Nutzertexte laufen durch esc().

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function toast(msg, fehler = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.dataset.fehler = fehler ? '1' : '';
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2800);
}

export function kopf(kicker, titel, sub, farbe) {
  return `<header class="head" style="--c:${farbe}">
    <span class="kicker">// ${esc(kicker)}</span>
    <h1>${esc(titel)}</h1>
    ${sub ? `<span class="sub">${esc(sub)}</span>` : ''}
  </header>`;
}

export function ring(prozent, farbe, gross, klein) {
  const p = Math.max(0, Math.min(100, Math.round(prozent)));
  return `<div class="ring" style="--c:${farbe};--p:${p}" role="img" aria-label="${esc(klein)} ${p} Prozent">
    <div class="ring-in"><b>${esc(gross)}</b><small>${esc(klein)}</small></div>
  </div>`;
}

export function bar(prozent, farbe) {
  const p = Math.max(0, Math.min(100, Math.round(prozent)));
  return `<div class="bar" style="--c:${farbe};--p:${p}"><i></i></div>`;
}

// Bildplatz: zeigt ein Bild, sonst einen Platzhalter mit Kürzel.
export function slot(bild, farbe, kuerzel = '+') {
  if (bild) return `<span class="slot has-img" style="--c:${farbe}"><img src="${esc(bild)}" alt=""></span>`;
  return `<span class="slot" style="--c:${farbe}" aria-hidden="true">${esc(kuerzel)}</span>`;
}

export function leer(text) {
  return `<p class="hint">${esc(text)}</p>`;
}
