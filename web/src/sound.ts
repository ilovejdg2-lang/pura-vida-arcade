let audio: AudioContext | null = null;

function contexto(): AudioContext | null {
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audio) audio = new Ctor();
  if (audio.state === "suspended") {
    void audio.resume();
  }
  return audio;
}

export function tono(frecuencia: number, duracion = 0.07) {
  const ctx = contexto();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const ganancia = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = frecuencia;
  ganancia.gain.setValueAtTime(0.0001, ctx.currentTime);
  ganancia.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.01);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duracion);
  osc.connect(ganancia);
  ganancia.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duracion + 0.02);
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
