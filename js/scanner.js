// Strichcode mit der Kamera lesen (EAN-13, EAN-8, UPC), z. B. auf Lebensmitteln aus der Migros oder dem Coop.
// Schnell: Wenn der Browser einen eingebauten Strichcode-Leser hat, nimmt Orbit diesen. Sonst (iPhone) liest
// zxing-wasm (ZXing in WebAssembly, MIT, liegt in assets/vendor) jedes Bild aus dem mittleren Streifen der Kamera.
// Die Kamera-Ansicht liegt über der App (ausserhalb der Seite), damit ein Neuzeichnen sie nicht stört.

const SKRIPT = 'assets/vendor/zxing-reader.js';
const WASM = 'assets/vendor/zxing_reader.wasm';
const FORMATE = ['EAN13', 'EAN8', 'UPCA', 'UPCE'];
let laden = null;
let aktiv = null;

// ---------- Leser ----------

async function eingebauterLeser() {
  try {
    if (!('BarcodeDetector' in window)) return null;
    const vorhanden = await window.BarcodeDetector.getSupportedFormats();
    if (!vorhanden.includes('ean_13')) return null;
    const d = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'].filter((f) => vorhanden.includes(f)) });
    return async (quelle) => {
      const treffer = await d.detect(quelle);
      return treffer.length ? treffer[0].rawValue : '';
    };
  } catch {
    return null;
  }
}

function zxing() {
  if (!laden) {
    laden = new Promise((ok, fehler) => {
      const fertig = () => {
        const z = window.ZXingWASM;
        if (!z) return fehler(new Error('Scanner nicht geladen'));
        const basis = new URL(WASM, document.baseURI).href;
        z.prepareZXingModule({
          overrides: { locateFile: (pfad, prefix) => (pfad.endsWith('.wasm') ? basis : prefix + pfad) },
          fireImmediately: true,
        }).then(() => ok(z), fehler);
      };
      if (window.ZXingWASM) return fertig();
      const s = document.createElement('script');
      s.src = SKRIPT;
      s.onload = fertig;
      s.onerror = () => {
        laden = null;
        fehler(new Error('Scanner konnte nicht geladen werden'));
      };
      document.head.appendChild(s);
    });
  }
  return laden;
}

async function wasmLeser() {
  const z = await zxing();
  return async (bild) => {
    const r = await z.readBarcodes(bild, { formats: FORMATE, tryHarder: true, maxNumberOfSymbols: 1 });
    const gut = r.find((x) => x.isValid && x.text);
    return gut ? gut.text : '';
  };
}

// ---------- Kamera ----------

export function laeuft() {
  return Boolean(aktiv);
}

export function schliessen() {
  const a = aktiv;
  aktiv = null;
  if (!a) return;
  a.stop = true;
  clearTimeout(a.tippZeit);
  if (a.strom) a.strom.getTracks().forEach((t) => t.stop());
  a.huelle.remove();
}

// Mittleren Streifen des Kamerabilds ausschneiden (dort liegt der Strichcode), höchstens 1280 Pixel breit
function streifen(video, leinwand) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return null;
  const bw = Math.round(w * 0.9);
  const bh = Math.round(h * 0.5);
  const skala = Math.min(1, 1280 / bw);
  leinwand.width = Math.round(bw * skala);
  leinwand.height = Math.round(bh * skala);
  const ctx = leinwand.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, (w - bw) / 2, (h - bh) / 2, bw, bh, 0, 0, leinwand.width, leinwand.height);
  return ctx.getImageData(0, 0, leinwand.width, leinwand.height);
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
  huelle.innerHTML = `<div class="scan-kopf"><span class="kicker">// STRICHCODE SCANNEN</span><p class="hint" data-scan="tipp">Strichcode quer ins Feld halten, etwa 15 bis 25 cm entfernt.</p></div>
    <div class="scan-video"><video playsinline muted autoplay></video><span class="scan-rahmen" aria-hidden="true"></span><span class="scan-linie" aria-hidden="true"></span></div>
    <button class="btn ghost" type="button" data-scan="abbrechen">ABBRECHEN</button>`;
  document.body.appendChild(huelle);
  const a = { huelle, strom: null, stop: false, tippZeit: 0 };
  aktiv = a;
  huelle.querySelector('[data-scan="abbrechen"]').addEventListener('click', () => schliessen());
  const video = huelle.querySelector('video');

  try {
    // Kamera und Leser gleichzeitig vorbereiten
    const [strom, leser] = await Promise.all([
      navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      }),
      eingebauterLeser().then((l) => l || wasmLeser()),
    ]);
    if (aktiv !== a) {
      strom.getTracks().forEach((t) => t.stop());
      return;
    }
    a.strom = strom;
    // Dauerfokus, wo das Gerät es kann
    const spur = strom.getVideoTracks()[0];
    try {
      const kann = spur.getCapabilities ? spur.getCapabilities() : {};
      if (kann.focusMode && kann.focusMode.includes('continuous')) await spur.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
    } catch {
      /* nicht unterstützt */
    }
    video.srcObject = strom;
    await video.play().catch(() => {});
    a.tippZeit = setTimeout(() => {
      const t = huelle.querySelector('[data-scan="tipp"]');
      if (t) t.textContent = 'Noch nichts erkannt: etwas weiter weg halten, Strichcode gerade und gut beleuchtet. Oder abbrechen und die Nummer eintippen.';
    }, 7000);

    const leinwand = document.createElement('canvas');
    const runde = async () => {
      if (a.stop) return;
      let code = '';
      try {
        const bild = streifen(video, leinwand);
        if (bild) code = await leser(bild);
      } catch {
        code = '';
      }
      if (a.stop) return;
      code = String(code || '').replace(/\D/g, '');
      if (code.length >= 8) {
        schliessen();
        beiCode(code);
        return;
      }
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => runde());
      else setTimeout(runde, 60);
    };
    runde();
  } catch (err) {
    schliessen();
    const text = String(err && (err.name || err.message || err));
    if (/NotAllowed|Permission/i.test(text)) throw new Error('Die Kamera ist nicht erlaubt. Erlaube sie in den Safari-Einstellungen oder tippe die Nummer ein.');
    if (/NotFound|Overconstrained/i.test(text)) throw new Error('Keine Kamera gefunden. Tippe die Nummer unter dem Strichcode ein.');
    throw new Error(err && err.message ? err.message : 'Die Kamera konnte nicht starten');
  }
}
