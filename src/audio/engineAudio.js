// Procedural ASTERWAY vehicle audio. AudioContext starts only after player input.
export function createDrivingAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return { unlock(){}, update(){}, dispose(){} };
  const ctx = new AudioContextClass();
  const master = ctx.createGain(); master.gain.value = 0.22; master.connect(ctx.destination);
  const engine = ctx.createOscillator(); engine.type = 'sawtooth';
  const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
  const engineGain = ctx.createGain(); engineGain.gain.value = 0.0001;
  engine.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(master); engine.start();
  const harmonic = ctx.createOscillator(); harmonic.type = 'triangle';
  const harmonicGain = ctx.createGain(); harmonicGain.gain.value = 0.0001;
  harmonic.connect(harmonicGain); harmonicGain.connect(master); harmonic.start();
  const skid = ctx.createOscillator(); skid.type = 'square';
  const skidFilter = ctx.createBiquadFilter(); skidFilter.type = 'bandpass'; skidFilter.frequency.value = 1450;
  const skidGain = ctx.createGain(); skidGain.gain.value = 0;
  skid.connect(skidFilter); skidFilter.connect(skidGain); skidGain.connect(master); skid.start();
  let unlocked = false;
  function unlock(){ if(ctx.state === 'suspended') ctx.resume(); unlocked = true; }
  function update(speedKmh, throttle, slip = 0) {
    if (!unlocked) return;
    const now = ctx.currentTime, rpm = 850 + Math.max(0,speedKmh) * 48 + throttle * 1150;
    engine.frequency.setTargetAtTime(26 + rpm / 42, now, 0.08);
    harmonic.frequency.setTargetAtTime(52 + rpm / 23, now, 0.1);
    engineFilter.frequency.setTargetAtTime(380 + throttle * 1900 + speedKmh * 9, now, 0.12);
    engineGain.gain.setTargetAtTime(0.055 + throttle * 0.075 + Math.min(speedKmh,150) * 0.00035, now, 0.12);
    harmonicGain.gain.setTargetAtTime(0.012 + throttle * 0.018, now, 0.12);
    skidGain.gain.setTargetAtTime(Math.max(0,Math.min(1,slip)) * 0.055, now, 0.06);
    skid.frequency.setTargetAtTime(900 + speedKmh * 13, now, 0.08);
  }
  function dispose(){ try{engine.stop();harmonic.stop();skid.stop();ctx.close();}catch{} }
  return { unlock, update, dispose };
}
