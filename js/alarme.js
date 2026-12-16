// Aviso sonoro, vibração e Wake Lock (ecrã sempre ligado durante a secagem).

let audio = null;

/** Chamar num clique do utilizador, para o browser autorizar o som mais tarde. */
export function prepararAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { audio = null; }
}

export function tocarAlarme() {
  prepararAudio();
  if (!audio) return;
  const t0 = audio.currentTime + 0.05;
  [0, 0.35, 0.7].forEach((d, i) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1046 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.28);
    o.connect(g).connect(audio.destination);
    o.start(t0 + d);
    o.stop(t0 + d + 0.3);
  });
}

export function vibrar() {
  try { navigator.vibrate?.([300, 150, 300, 150, 600]); } catch { /* sem vibração */ }
}

let bloqueio = null;
let querLigado = false;

async function pedir() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      bloqueio = await navigator.wakeLock.request('screen');
    }
  } catch { bloqueio = null; }
}

document.addEventListener('visibilitychange', () => {
  if (querLigado && document.visibilityState === 'visible') pedir();
});

export async function manterEcraLigado() {
  querLigado = true;
  await pedir();
  return 'wakeLock' in navigator;
}

export async function libertarEcra() {
  querLigado = false;
  try { await bloqueio?.release(); } catch { /* já libertado */ }
  bloqueio = null;
}
