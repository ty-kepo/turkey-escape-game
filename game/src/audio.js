// All sound is synthesized with WebAudio — no audio files, no network. Every sound
// is a short oscillator or noise burst, so the game stays silent until the player
// first presses a key (browsers only allow audio after a gesture), and a headless
// screenshot run stays quiet.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    try {
      if (context.state === 'suspended') void context.resume();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, context.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + dur);
      gain.gain.setValueAtTime(vol, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(context.currentTime + dur);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function noise(dur, vol, low) {
    if (muted || !ensure()) return;
    try {
      if (context.state === 'suspended') void context.resume();
      const len = Math.max(1, Math.floor(context.sampleRate * dur));
      const buffer = context.createBuffer(1, len, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = low;
      const gain = context.createGain();
      gain.gain.value = vol;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  return {
    /** Silence everything (used by the screenshot scenes). */
    quiet() {
      muted = true;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    unlock() {
      ensure();
    },
    gobble() {
      tone(320, 0.09, 'square', 0.5, 210);
      window.setTimeout(() => tone(260, 0.12, 'square', 0.5, 170), 90);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.6, 620);
    },
    flap() {
      tone(420, 0.12, 'sine', 0.45, 760);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.55);
      window.setTimeout(() => tone(1318, 0.12, 'sine', 0.5), 70);
    },
    feather() {
      tone(660, 0.1, 'triangle', 0.55, 990);
      window.setTimeout(() => tone(990, 0.14, 'triangle', 0.5, 1320), 90);
    },
    stumble() {
      noise(0.18, 0.7, 500);
      tone(160, 0.2, 'sawtooth', 0.4, 90);
    },
    hit() {
      noise(0.25, 0.9, 900);
      tone(220, 0.25, 'sawtooth', 0.5, 70);
    },
    whoosh() {
      noise(0.22, 0.5, 2400);
    },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.5, 370);
      window.setTimeout(() => tone(311, 0.25, 'sawtooth', 0.5, 294), 200);
      window.setTimeout(() => tone(233, 0.5, 'sawtooth', 0.5, 175), 420);
    },
    escaped() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, i) => window.setTimeout(() => tone(freq, 0.22, 'triangle', 0.6), i * 130));
    },
    click() {
      tone(700, 0.05, 'square', 0.35);
    },
    stage() {
      tone(523, 0.12, 'triangle', 0.5);
      window.setTimeout(() => tone(784, 0.18, 'triangle', 0.5), 110);
    },
  };
}
