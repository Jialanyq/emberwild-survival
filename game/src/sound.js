// Emberwild — tiny sounds, made with the Web Audio oscillator at run time.
// No audio files, no network: every blip is synthesized here.
let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac || ac.state === 'suspended') return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a silent game is still a game.
  }
}

/** Unlock audio on the first user gesture (browsers demand it). */
export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export const sfx = {
  chop() { blip(190, 0.09, 'square', 0.08, 90); },
  pickup() { blip(660, 0.12, 'sine', 0.09, 990); },
  hit() { blip(140, 0.12, 'sawtooth', 0.1, 70); },
  hurt() { blip(110, 0.25, 'sawtooth', 0.12, 55); },
  craft() { blip(330, 0.18, 'triangle', 0.1, 520); },
  eat() { blip(520, 0.1, 'sine', 0.08, 700); },
  wolf() { blip(220, 0.4, 'sawtooth', 0.06, 130); },
  dawn() { blip(392, 0.5, 'sine', 0.07, 587); },
};
