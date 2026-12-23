// Strichcode mit der Kamera lesen (EAN-13, EAN-8, UPC), z. B. auf Lebensmitteln aus der Migros oder dem Coop.
// Nutzt die Bibliothek html5-qrcode (Apache-2.0, liegt in assets/vendor), wird erst beim ersten Scannen geladen.
// Die Kamera-Ansicht liegt über der App (ausserhalb der Seite), damit ein Neuzeichnen sie nicht stört.

const BIBLIOTHEK = 'assets/vendor/html5-qrcode.min.js';
let laden = null;
let aktiv = null;

function bibliothek() {
  if (window.__Html5QrcodeLibrary__) return Promise.resolve(window.__Html5QrcodeLibrary__);
  if (!laden) {
    laden = new Promise((ok, fehler) => {
      const s = document.createElement('script');
      s.src = BIBLIOTHEK;
      s.onload = () => (window.__Html5QrcodeLibrary__ ? ok(window.__Html5QrcodeLibrary__) : fehler(new Error('Scanner nicht geladen')));
      s.onerror = () => {
        laden = null;
        fehler(new Error('Scanner konnte nicht geladen werden'));
      };
      document.head.appendChild(s);
    });
  }
  return laden;
}

export function laeuft() {
  return Boolean(aktiv);
}

export async function schliessen() {
  const a = aktiv;
  aktiv = null;
  if (!a) return;
  try {
    if (a.leser && a.leser.isScanning) await a.leser.stop();
  } catch {
    /* Kamera war schon aus */
  }
  a.huelle.remove();
}

// Öffnet die Kamera. Ruft beiCode(code) einmal auf und schliesst sich dann selbst.
export async function oeffnen(beiCode) {
  if (aktiv) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Dieser Browser kann die Kamera nicht öffnen. Tippe die Nummer unter dem Strichcode ein.');
  }
  const huelle = document.createElement('div');
  huelle.className = 'scan-ebene';
  huelle.setAttribute('role', 'dialog');
  huelle.setAttribute('aria-label', 'Strichcode scannen');
  huelle.innerHTML = `<div class="scan-kopf"><span class="kicker">// STRICHCODE SCANNEN</span><p class="hint">Halte den Strichcode ins Feld. Ein gutes Licht hilft.</p></div>
    <div id="scan-video" class="scan-video"></div>
    <button class="btn ghost" type="button" data-scan="abbrechen">ABBRECHEN</button>`;
  document.body.appendChild(huelle);
  aktiv = { huelle, leser: null };
  huelle.querySelector('[data-scan="abbrechen"]').addEventListener('click', () => schliessen());

  try {
    const lib = await bibliothek();
    if (!aktiv) return;
    const F = lib.Html5QrcodeSupportedFormats;
    const leser = new lib.Html5Qrcode('scan-video', { formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E], verbose: false });
    aktiv.leser = leser;
    let fertig = false;
    await leser.start(
      { facingMode: 'environment' },
      { fps: 12, qrbox: (b, h) => ({ width: Math.round(Math.min(b * 0.85, 320)), height: Math.round(Math.min(h * 0.45, 150)) }) },
      (code) => {
        if (fertig) return;
        fertig = true;
        schliessen().then(() => beiCode(String(code).replace(/\D/g, '')));
      },
      () => {}
    );
  } catch (err) {
    await schliessen();
    const text = String(err && (err.name || err.message || err));
    if (/NotAllowed|Permission/i.test(text)) throw new Error('Die Kamera ist nicht erlaubt. Erlaube sie in den Safari-Einstellungen oder tippe die Nummer ein.');
    if (/NotFound|Overconstrained/i.test(text)) throw new Error('Keine Kamera gefunden. Tippe die Nummer unter dem Strichcode ein.');
    throw new Error(err && err.message ? err.message : 'Die Kamera konnte nicht starten');
  }
}
