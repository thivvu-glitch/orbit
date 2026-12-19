// Startseite: Tagesüberblick über alle Bereiche.
import * as store from '../store.js';
import { iso, istErledigt, naechsteTag, aktuellerBlock, zahl } from '../logic.js';
import { kopf, esc, ring, leer } from '../ui.js';

export function viewHeute() {
  const heuteIso = iso();
  const jetzt = new Date();
  const datum = jetzt.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });

  const plan = store.alle('plan');
  const block = aktuellerBlock(plan);
  const blockPlan = plan.filter((p) => p.block === block);
  const einheiten = store.alle('einheiten');
  const naechster = naechsteTag(blockPlan, einheiten);
  const naechsterName = blockPlan.find((p) => p.tag === naechster)?.tagName || 'Noch kein Plan';
  const kcalHeute = einheiten.filter((e) => e.datum === heuteIso).reduce((s, e) => s + (Number(e.kcal) || 0), 0);

  const woche = store.alle('haushalt').filter((h) => h.bereich === 'woche');
  const wocheErledigt = woche.filter((h) => istErledigt(h, 'woche')).length;
  const prozent = woche.length ? (wocheErledigt / woche.length) * 100 : 0;

  const offen = store.alle('einkauf').filter((e) => !e.erledigt).length;
  const termineHeute = store.alle('termine')
    .filter((t) => t.datum === heuteIso)
    .sort((a, b) => (a.zeit || '').localeCompare(b.zeit || ''));
  const aufgaben = store.alle('aufgaben').filter((a) => !a.erledigt).slice(0, 3);

  return `${kopf('HEUTE', 'Übersicht', datum, '#E8F0FF')}
    <section class="card hero-row">
      ${ring(prozent, '#2DD4BF', `${wocheErledigt}/${woche.length}`, 'Haushalt')}
      <div class="grow kv-stack">
        <div><span class="label">Nächste Einheit</span><b>Tag ${esc(naechster || '–')} · ${esc(naechsterName)}</b></div>
        <div><span class="label">Heute verbrannt</span><b class="mono">~${zahl(kcalHeute, 0)} kcal</b></div>
      </div>
    </section>
    <div class="tiles">
      <a class="tile" href="#/fitness" style="--c:#FF7A3D"><span class="label">Fitness</span><b>Block ${esc(block)}</b><small>Tag ${esc(naechster || '–')}</small></a>
      <a class="tile" href="#/haushalt" style="--c:#2DD4BF"><span class="label">Haushalt</span><b>${wocheErledigt}/${woche.length}</b><small>Wochenaufgaben</small></a>
      <a class="tile" href="#/einkauf" style="--c:#A78BFA"><span class="label">Einkauf</span><b>${offen}</b><small>Artikel offen</small></a>
      <a class="tile" href="#/orga" style="--c:#60A5FA"><span class="label">Orga</span><b>${termineHeute.length}</b><small>Termine heute</small></a>
    </div>
    <section class="card">
      <span class="label">Termine heute</span>
      ${termineHeute.length
        ? termineHeute
            .map((t) => `<div class="row"><span class="mono term-zeit">${esc(t.zeit || 'ganztags')}</span><span class="grow">${esc(t.titel)}</span></div>`)
            .join('')
        : leer('Heute keine Termine.')}
    </section>
    <section class="card">
      <span class="label">Als Nächstes</span>
      ${aufgaben.length
        ? aufgaben.map((a) => `<div class="row"><span class="grow">${esc(a.titel)}</span><span class="mono">${esc(a.faellig || '')}</span></div>`).join('')
        : leer('Keine offenen Aufgaben.')}
    </section>
    <a class="link" href="#/einstellungen">Einstellungen und Verbindung →</a>`;
}
