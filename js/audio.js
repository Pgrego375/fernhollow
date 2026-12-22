// Sound effects and a quiet generated tune. Nothing is loaded from a file.
const Sound = (() => {
  let ac, master, musicBus, noiseBuf, step = 0, next = 0, timer;
  const prefs = { sfx: true, music: true };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('fernhollow-sound') || '{}')); } catch {}
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = prefs.music ? .32 : 0;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900;
      const dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = .36; fb.gain.value = .3; musicBus.connect(lp); lp.connect(master); lp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(schedule, 120);
    } catch { ac = null; }
  }
  function tone(f, t, len, type = 'triangle', vol = .3, to, bus = master) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .02);
  }
  function hiss(t, len, freq, vol = .3, q = 1) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + len);
  }
  const FX = {
    step: t => hiss(t, .05, 700, .05), till: t => { hiss(t, .12, 400, .5); tone(120, t, .1, 'sine', .3, 60); }, water: t => { hiss(t, .3, 2600, .18, .7); hiss(t + .08, .25, 3400, .12); },
    chop: t => { tone(190, t, .09, 'square', .14, 90); hiss(t, .07, 1100, .4); }, mine: t => { tone(980, t, .09, 'triangle', .22, 620); hiss(t, .05, 3000, .3); },
    fall: t => { hiss(t, .5, 500, .5); tone(90, t + .2, .3, 'sine', .4, 40); }, pick: t => { tone(520, t, .08, 'triangle', .28); tone(780, t + .06, .12, 'triangle', .28); },
    plant: t => { hiss(t, .06, 900, .25); tone(300, t, .08, 'sine', .25, 420); }, coin: t => { tone(988, t, .08, 'square', .1); tone(1319, t + .07, .2, 'square', .1); },
    ui: t => tone(660, t, .05, 'triangle', .16), no: t => { tone(220, t, .09, 'triangle', .22); tone(175, t + .08, .13, 'triangle', .22); }, door: t => { tone(150, t, .12, 'sine', .4, 90); hiss(t, .06, 600, .2); },
    cast: t => { hiss(t, .22, 1700, .2, 2); tone(420, t, .2, 'sine', .1, 900); }, plop: t => { tone(520, t, .12, 'sine', .3, 160); hiss(t, .1, 1500, .15); }, bite: t => { tone(880, t, .07, 'square', .14); tone(1175, t + .08, .13, 'square', .14); },
    catch: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .08, .2, 'triangle', .26)), goal: t => [523, 659, 784, 659, 1047].forEach((f, i) => tone(f, t + i * .11, .3, 'triangle', .28)),
    slash: t => { hiss(t, .14, 2400, .3, 1.5); tone(700, t, .1, 'sine', .08, 260); }, squish: t => { hiss(t, .1, 800, .5); tone(210, t, .12, 'square', .1, 80); }, hurt: t => { tone(260, t, .2, 'sawtooth', .16, 110); hiss(t, .1, 500, .3); }, leap: t => tone(300, t, .16, 'triangle', .16, 620), smelt: t => { hiss(t, .5, 600, .35); tone(140, t, .4, 'sine', .25, 90); },
    sleep: t => [659, 523, 392, 330].forEach((f, i) => tone(f, t + i * .2, .5, 'sine', .24)), eat: t => [0, .09, .18].forEach(d => hiss(t + d, .06, 1400, .25)),
    chicken: t => { tone(700, t, .06, 'square', .06, 900); tone(800, t + .09, .1, 'square', .06, 500); }, cow: t => tone(150, t, .6, 'sawtooth', .1, 105), sheep: t => { for (let i = 0; i < 5; i++) tone(330 + i % 2 * 30, t + i * .07, .08, 'sawtooth', .06); }, cat: t => tone(600, t, .3, 'triangle', .14, 880),
    love: t => { tone(784, t, .1, 'sine', .25); tone(1047, t + .09, .2, 'sine', .25); }
  };
  // A small tune: slow chords from the season's scale with a wandering melody.
  const ROOT = [261.6, 293.7, 246.9, 220], CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], CHM = [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]], PEN = [0, 2, 4, 7, 9, 12, 14, 16], PENM = [0, 3, 5, 7, 10, 12, 15, 17];
  let mel = 3;
  function schedule() {
    if (!ac || !prefs.music || document.hidden) { next = 0; return; }
    if (!next || next < ac.currentTime) next = ac.currentTime + .1;
    while (next < ac.currentTime + .4) {
      const sea = typeof S !== 'undefined' && S ? season() : 0, night = typeof S !== 'undefined' && S && S.time > 1200, cave = typeof S !== 'undefined' && S && S.loc === 'cave', minor = sea > 1 || cave, root = cave ? 164.8 : ROOT[sea], b = step % 8, bar = (step >> 3) % 4, chord = (minor ? CHM : CH)[bar], n = s => root * 2 ** (s / 12);
      if ((step >> 6) % 4 !== 3) {       // rest every fourth phrase
        if (b === 0) { tone(n(chord[0] - 12), next, 2.4, 'sine', .32, 0, musicBus); chord.forEach((c, i) => tone(n(c), next + i * .05, 2.2, 'triangle', .09, 0, musicBus)); }
        if (b % 2 === 0 && b) tone(n(chord[(b >> 1) % 3]), next, .9, 'triangle', .1, 0, musicBus);
        if (Math.random() < (night ? .22 : .45)) { mel = Math.max(0, Math.min(7, mel + (Math.random() * 5 | 0) - 2)); tone(n((minor ? PENM : PEN)[mel] + 12), next, 1, 'triangle', .15, 0, musicBus); }
      }
      step++; next += night ? .36 : .3;
    }
  }
  return {
    start, prefs,
    play(name) { if (ac && prefs.sfx && FX[name]) try { FX[name](ac.currentTime + .005); } catch {} },
    toggle(k) { prefs[k] = !prefs[k]; if (musicBus) musicBus.gain.value = prefs.music ? .32 : 0; try { localStorage.setItem('fernhollow-sound', JSON.stringify(prefs)); } catch {} }
  };
})();
