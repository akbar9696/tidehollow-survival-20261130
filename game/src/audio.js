// audio.js — tiny WebAudio blips for chops, pickups, hits and crafting.
// Everything is wrapped so a missing gesture or a silent browser never breaks
// the game: no AudioContext, no sound, no error.
export function makeSfx() {
  let ctx = null;
  function ac() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function blip(freq, dur, type, vol, slide) {
    try {
      const c = ac();
      if (!c) return;
      if (c.state === 'suspended') void c.resume();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch {
      // Silence is fine; the game plays on.
    }
  }
  return {
    unlock() { ac(); },
    chop() { blip(190, 0.09, 'square', 0.06, 90); },
    pickup() { blip(660, 0.12, 'sine', 0.07, 990); },
    hit() { blip(320, 0.08, 'sawtooth', 0.06, 140); },
    hurt() { blip(140, 0.22, 'sawtooth', 0.09, 60); },
    craft() { blip(440, 0.16, 'triangle', 0.08, 880); },
    cook() { blip(520, 0.14, 'sine', 0.06, 780); },
    click() { blip(500, 0.05, 'sine', 0.05, 500); },
  };
}
