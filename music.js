// "Noche de paz" (F. X. Gruber, 1818, dominio público) en versión cajita musical.
// Se genera en el navegador: no necesita ningún archivo de audio.
const MUSIC = {
  volume: 1.4,   // más alto = más fuerte; un limitador evita que se distorsione
  beat: 0.5,     // segundos por corchea; más alto = más lento
  // Cada compás suma 6 corcheas: [nota, duración].
  melody: [
    [['G5', 1.5], ['A5', .5], ['G5', 1], ['E5', 3]],
    [['G5', 1.5], ['A5', .5], ['G5', 1], ['E5', 3]],
    [['D6', 2], ['D6', 1], ['B5', 3]],
    [['C6', 2], ['C6', 1], ['G5', 3]],
    [['A5', 2], ['A5', 1], ['C6', 1.5], ['B5', .5], ['A5', 1]],
    [['G5', 1.5], ['A5', .5], ['G5', 1], ['E5', 3]],
    [['A5', 2], ['A5', 1], ['C6', 1.5], ['B5', .5], ['A5', 1]],
    [['G5', 1.5], ['A5', .5], ['G5', 1], ['E5', 3]],
    [['D6', 2], ['D6', 1], ['F6', 1.5], ['D6', .5], ['B5', 1]],
    [['C6', 3], ['E6', 3]],
    [['C6', 1.5], ['G5', .5], ['E5', 1], ['G5', 1.5], ['F5', .5], ['D5', 1]],
    [['C5', 6]],
  ],
  // Dos acordes por compás, tocados como arpegio suave.
  chords: ['C C', 'C C', 'G G', 'C C', 'F F', 'C C', 'F F', 'C C', 'G G', 'C C', 'C G', 'C C'],
};
const ARPEGGIOS = { C: ['C4', 'G4', 'E4'], F: ['F4', 'C5', 'A4'], G: ['G4', 'D5', 'B4'] };
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const frequency = name => 440 * 2 ** ((SEMITONES[name[0]] + 12 * (Number(name[1]) + 1) - 69) / 12);

function songNotes() {
  const notes = [];
  MUSIC.melody.forEach((bar, index) => {
    let at = index * 6;
    for (const [name, length] of bar) { notes.push({ at, name, gain: .3 }); at += length; }
    MUSIC.chords[index].split(' ').forEach((chord, half) => ARPEGGIOS[chord].forEach((name, step) => {
      notes.push({ at: index * 6 + half * 3 + step, name, gain: .09 });
    }));
  });
  return notes.sort((a, b) => a.at - b.at);
}
const SONG_BEATS = MUSIC.melody.length * 6 + 3; // con un respiro antes de repetir

// Una lengüeta de cajita musical: ataque inmediato y armónicos que se apagan antes.
function pluck(context, output, time, name, gain) {
  for (const [ratio, level, decay] of [[1, 1, 2.4], [2, .22, 1.1], [4, .09, .35]]) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.value = frequency(name) * ratio;
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(gain * level, time + .006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    oscillator.connect(envelope).connect(output);
    oscillator.start(time);
    oscillator.stop(time + decay + .05);
  }
}

function createRoom(context, output) {
  const length = Math.floor(context.sampleRate * 1.8);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const input = context.createGain();
  const reverb = context.createConvolver();
  const wet = context.createGain();
  reverb.buffer = impulse;
  wet.gain.value = .22;
  input.connect(output);
  input.connect(reverb).connect(wet).connect(output);
  return input;
}

const musicBox = (() => {
  const notes = songNotes();
  let context, master, room, timer, suspendTimer;
  let index = 0, loopStart = 0, playing = false;

  function schedule() {
    while (loopStart + notes[index].at * MUSIC.beat < context.currentTime + .6) {
      const note = notes[index];
      pluck(context, room, Math.max(context.currentTime, loopStart + note.at * MUSIC.beat), note.name, note.gain);
      if (++index === notes.length) { index = 0; loopStart += SONG_BEATS * MUSIC.beat; }
    }
  }
  function fade(to, seconds) {
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(to, context.currentTime, seconds / 3);
  }
  // Debe llamarse desde un toque o clic: los navegadores bloquean el sonido automático.
  function play() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || playing) return;
    if (!context) {
      // En iPhone permite que se oiga aunque el teléfono esté en modo silencio.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      context = new Context();
      master = context.createGain();
      master.gain.value = 0;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.ratio.value = 12;
      master.connect(limiter).connect(context.destination);
      room = createRoom(context, master);
      loopStart = context.currentTime + .3;
    }
    playing = true;
    clearTimeout(suspendTimer);
    context.resume().catch(() => {});
    fade(MUSIC.volume, 1.5);
    schedule();
    timer = setInterval(schedule, 150);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    fade(0, .6);
    suspendTimer = setTimeout(() => context.suspend(), 900);
  }
  document.addEventListener('visibilitychange', () => {
    if (!context || !playing) return;
    if (document.hidden) context.suspend(); else context.resume().catch(() => {});
  });
  return { play, pause, get playing() { return playing; }, get state() { return context?.state; } };
})();
