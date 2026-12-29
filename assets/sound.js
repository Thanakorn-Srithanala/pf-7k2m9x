/* Soft click sounds, synthesised in the browser: no audio files, no music. */
window.Snd = (() => {
  let ctx, out;
  let on = true;
  try { on = localStorage.sound !== 'off'; } catch (e) {}

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC({ latencyHint: 'interactive' });
      out = ctx.createGain();
      out.gain.value = 0.55;
      const soft = ctx.createBiquadFilter();   // takes the hard edge off
      soft.type = 'lowpass';
      soft.frequency.value = 3800;
      out.connect(soft).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
    return true;
  }
  function tone(f, at, dur, vol, from, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(from || f, t);
    if (from) o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  // a water drop: quick upward glide plus a faint overtone
  function drop(f, at = 0, vol = 0.22) {
    tone(f, at, 0.17, vol, f * 0.62);
    tone(f * 2.01, at + 0.012, 0.08, vol * 0.22);
  }
  function air(at, dur, vol) {
    const n = ctx.sampleRate * dur, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; g.gain.value = vol;
    s.connect(f).connect(g).connect(out);
    s.start(ctx.currentTime + at);
  }
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568];
  const kinds = {
    tap: () => drop(620),
    nav: n => drop(scale[n || 0]),
    dock: n => drop(scale[(n || 0) % 9], 0, 0.2),
    icon: () => { drop(698); tone(1046, 0.07, 0.12, 0.05); },
    lang: () => { drop(587); drop(740, 0.06, 0.14); },
    open: () => { drop(523); drop(784, 0.075, 0.18); },
    close: () => { drop(660, 0, 0.18); drop(440, 0.07, 0.16); },
    photo: () => { air(0, 0.22, 0.10); drop(494, 0.02, 0.18); },
    step: () => drop(560, 0, 0.16),
    social: () => { drop(659); drop(988, 0.08, 0.16); },
    medal: () => [784, 988, 1318.5].forEach((f, i) => { tone(f, i * 0.075, 0.65, 0.13); tone(f * 2, i * 0.075, 0.3, 0.025); }),
  };
  return {
    play(k, n) { if (on && start()) (kinds[k] || kinds.tap)(n); },
    toggle() { on = !on; try { localStorage.sound = on ? 'on' : 'off'; } catch (e) {} return on; },
    get on() { return on; },
  };
})();
