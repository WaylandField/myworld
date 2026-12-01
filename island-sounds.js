"use strict";

function createIslandVoices(control) {
  const calls = {
    explorer: { wave:"sawtooth", notes:[[430,315,.12],[470,332,.12],[451,309,.14],[380,245,.16]], formant:1020, volume:.15 },
    rex: { wave:"sawtooth", notes:[[167,103,.20],[143,87,.19]], formant:435, volume:.075 },
    tri: { wave:"triangle", notes:[[183,227,.17],[232,158,.26]], formant:680, volume:.11 },
    moth: { wave:"sine", notes:[[790,960,.095],[1070,850,.10],[950,1190,.13]], formant:1600, volume:.09 },
    sauropod: { wave:"triangle", notes:[[252,339,.21],[350,222,.27]], formant:820, volume:.10 },
    octopus: { wave:"sine", notes:[[295,191,.10],[396,232,.10],[488,305,.14]], formant:1050, volume:.12 }
  };
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, master, muted = false;
  if (!Audio) {
    control.hidden = true;
    return { play() {} };
  }

  function unlock() {
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = muted ? 0 : .44;
      master.connect(context.destination);
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  // Browsers require an interaction before automatic ride reactions may play.
  for (const type of ["pointerdown", "keydown", "click"]) {
    document.addEventListener(type, event => {
      if (event.isTrusted && !muted) unlock();
    }, { passive:true });
  }
  control.onclick = () => {
    muted = !muted;
    if (!muted) unlock();
    if (master) master.gain.setTargetAtTime(muted ? 0 : .44, context.currentTime, .02);
    control.setAttribute("aria-pressed", String(!muted));
    control.textContent = muted ? "开启声音" : "关闭声音";
  };

  function play(id, delay = 0, excited = false) {
    if (!context || muted || context.state === "closed") return;
    const { wave, notes, formant, volume } = calls[id];
    let start = context.currentTime + delay + .015;
    const tone = excited ? 1.17 : 1;
    for (const [from,to,duration] of notes) {
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(from*tone, start);
      oscillator.frequency.exponentialRampToValueAtTime(to*tone, start+duration);
      filter.type = id === "explorer" ? "bandpass" : "lowpass";
      if (id === "explorer") filter.Q.value = .85;
      filter.frequency.setValueAtTime(formant, start);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start+.023);
      envelope.gain.exponentialRampToValueAtTime(.001, start+duration);
      oscillator.connect(filter).connect(envelope).connect(master);
      oscillator.onended = () => {
        oscillator.disconnect();
        filter.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start+duration+.012);
      start += duration+.044;
    }
  }
  return { play };
}
