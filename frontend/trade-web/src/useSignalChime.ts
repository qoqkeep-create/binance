import { useCallback, useEffect, useRef, useState } from "react";
import chimeUrl from "./assets/sms-tritone.m4a";

// Classic Apple-style 3-note SMS tri-tone chime, synthesized locally for crisp Web Audio playback.
let clip: Promise<AudioBuffer> | undefined;
function loadChime(audio: AudioContext) {
  clip ??= fetch(chimeUrl, { signal: AbortSignal.timeout(8000) })
    .then(response => {
      if (!response.ok) throw new Error("提示音加载失败");
      return response.arrayBuffer();
    })
    .then(data => audio.decodeAudioData(data))
    .catch(error => {
      clip = undefined;
      throw error;
    });
  return clip;
}

export function useSignalChime() {
  const context = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode | null>(null);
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
      if (!audio) return;
      if (audio.state !== "running") void audio.resume().catch(() => {});
      if (!clip) void loadChime(audio).catch(() => {});
    };
    window.addEventListener("pointerdown", prepare, true);
    window.addEventListener("keydown", prepare, true);
    if (navigator.userActivation?.hasBeenActive) prepare();
    return () => {
      window.removeEventListener("pointerdown", prepare, true);
      window.removeEventListener("keydown", prepare, true);
      const audio = context.current;
      context.current = null;
      playing.current = null;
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
    try {
      const buffer = await loadChime(audio);
      // Recheck after decoding, since simultaneous signals share the same load.
      if (audio !== context.current || playing.current) return;
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.onended = () => {
        if (playing.current === source) playing.current = null;
      };
      source.start();
      playing.current = source;
      setBlocked(false);
    } catch {
      if (audio === context.current) setBlocked(true);
    }
  }, [getAudio]);
  return { ring, blocked };
}
