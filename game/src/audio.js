// Procedural sound for SCRAPYARD SKYLINE.
// One job: turn game events into WebAudio clanks, thuds and chimes.
// No audio files, no network — every sound is synthesized here.
export function createSoundBank() {
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (audioCtx) return audioCtx;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; }
    return audioCtx;
  }

  function clank(freq, dur, gain) {
    const ac = ensureAudio();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'square'; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
    // A burst of noise for the metallic edge.
    const len = Math.floor(ac.sampleRate * 0.05);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const ng = ac.createGain(); ng.gain.value = gain * 0.6;
    src.connect(ng); ng.connect(ac.destination); src.start();
  }

  return {
    unlock() { ensureAudio(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    play(kind) {
      if (kind === 'break') clank(140, 0.22, 0.16);
      else if (kind === 'hit') clank(90, 0.15, 0.12);
      else if (kind === 'place') clank(520, 0.07, 0.08);
      else if (kind === 'erase') clank(300, 0.08, 0.08);
      else if (kind === 'click') clank(700, 0.05, 0.06);
      else if (kind === 'trial') { clank(660, 0.12, 0.1); setTimeout(() => clank(880, 0.18, 0.1), 120); }
    },
  };
}
