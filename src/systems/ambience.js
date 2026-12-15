// A quiet, continuous environment layer under the score. Embedded levels with
// their own continuous sound keep their existing mixer.
const profiles = new Map([
  ['0', [1150, 5.2, 66, 0.08]],
  ['!', [350, 2, 49, 0.8]],
  ['5', [460, 1.7, 76, 0.11]],
  ['9', [680, 0.8, 42, 0.19]],
  ['10', [1550, 0.42, 38, 0.32]],
  ['14', [490, 0.66, 81, 0.10]],
  ['23', [940, 2.3, 51, 0.24]],
  ['33', [810, 1.6, 62, 0.14]],
  ['188', [285, 3, 54, 0.22]],
  ['3999', [1720, 3.4, 117, 0.43]],
  ['end', [590, 1.4, 60, 0.065]],
]);

export function createAmbience() {
  let audio;
  function start() {
    const context = new AudioContext();
    const output = context.createGain();
    output.gain.value = 0;
    output.connect(context.destination);
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    noise.connect(filter).connect(output);
    const hum = context.createOscillator();
    const humGain = context.createGain();
    humGain.gain.value = 0.045;
    hum.connect(humGain).connect(output);
    const modulation = context.createOscillator();
    const depth = context.createGain();
    depth.gain.value = 0.018;
    modulation.connect(depth).connect(humGain.gain);
    noise.start();
    hum.start();
    modulation.start();
    return { context, output, filter, hum, modulation };
  }

  function stop() {
    if (!audio) return;
    const { context, output } = audio;
    output.gain.setTargetAtTime(0, context.currentTime, 0.07);
  }

  function play(id) {
    const profile = profiles.get(id);
    if (!profile) return stop();
    if (!window.AudioContext) return;
    try {
      audio ??= start();
      const { context, output, filter, hum, modulation } = audio;
      const [frequency, resonance, motor, rate] = profile;
      const time = context.currentTime;
      filter.frequency.setTargetAtTime(frequency, time, 0.16);
      filter.Q.setTargetAtTime(resonance, time, 0.16);
      hum.frequency.setTargetAtTime(motor, time, 0.16);
      modulation.frequency.setTargetAtTime(rate, time, 0.16);
      output.gain.setTargetAtTime(0.073, time, 0.22);
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch {
      // Music still plays on browsers with no usable Web Audio context.
    }
  }
  return { play, stop };
}
