import { useCallback, useEffect, useRef, useState } from "react";

// A short two-note chime. Fade both ends to avoid clicks at the output.
function playChime(audio: AudioContext) {
  const start = audio.currentTime + 0.01;
  for (const [delay, frequency] of [[0, 740], [0.15, 988]]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const at = start + delay;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(0.13, at + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.30);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.32);
  }
}

export function useSignalChime() {
  const context = useRef<AudioContext | null>(null);
  const lastPlayed = useRef(0);
  const [blocked, setBlocked] = useState(false);
  const getAudio = useCallback(() => {
    try {
      if (!context.current || context.current.state === "closed") context.current = new AudioContext();
      return context.current;
    } catch { return null; }
  }, []);
  useEffect(() => {
    // Unlock inside a gesture. Never queue old sounds to burst on the first click.
    const prepare = () => {
      const audio = getAudio();
      if (audio && audio.state !== "running") void audio.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", prepare, true);
    window.addEventListener("keydown", prepare, true);
    if (navigator.userActivation?.hasBeenActive) prepare();
    return () => {
      window.removeEventListener("pointerdown", prepare, true);
      window.removeEventListener("keydown", prepare, true);
      const audio = context.current;
      context.current = null;
      if (audio) void audio.close().catch(() => {});
    };
  }, [getAudio]);

  const ring = useCallback(async (preview = false) => {
    const audio = preview ? getAudio() : context.current;
    if (!audio) { setBlocked(true); return; }
    if (audio.state !== "running") {
      setBlocked(true);
      if (!preview) return;
      try { await audio.resume(); } catch { return; }
      if (audio !== context.current) return;
    }
    const now = Date.now();
    if (!preview && now - lastPlayed.current < 900) return;
    try {
      playChime(audio);
      lastPlayed.current = now;
      setBlocked(false);
    } catch { setBlocked(true); }
  }, [getAudio]);
  return { ring, blocked };
}
