import { getQuests } from "@/lib/quests";

/** Tiny synthesised sounds, so no audio files are loaded. Silent until the user turns sound on. */
let context: AudioContext | null = null;

function audio() {
  if (!getQuests().sound) return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(ctx: AudioContext, from: number, to: number, volume: number, length: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + length);
}

export function playPunch() {
  const ctx = audio();
  if (ctx) tone(ctx, 170, 42, 0.5, 0.16);
}

export function playBell() {
  const ctx = audio();
  if (!ctx) return;
  tone(ctx, 830, 822, 0.22, 1.5);
  tone(ctx, 1254, 1246, 0.12, 1.1);
  tone(ctx, 2090, 2080, 0.06, 0.6);
}
