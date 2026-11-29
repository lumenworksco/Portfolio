"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, MotionConfig } from "framer-motion";
import { Play, Pause, ChevronLeft, ChevronRight } from "lucide-react";
import RoomShell from "@/components/room/RoomShell";
import Giant from "@/components/room/Giant";
import { TypewriterText } from "@/components/room/Typewriter";
import { beats, TOTAL_SLOTS, type Beat } from "@/data/beats";

// A homage to the Teenage Engineering PO-33 K.O!, the little sampler these loops were made on:
// a pale aluminium body, a small LCD, a 4x4 bank of keys and a few printed buttons.
// Not affiliated with Teenage Engineering. Styles live in ./music.css.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-08-20" -> "20 Aug 2026", without Date so no timezone can shift the day.
function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// 64 peak buckets -> 16, averaged. Real amplitude data throughout, nothing decorative or seeded.
function downsample16(peaks: number[]): number[] {
  const out: number[] = [];
  const chunk = peaks.length / 16;
  for (let i = 0; i < 16; i++) {
    const start = Math.floor(i * chunk);
    const end = Math.floor((i + 1) * chunk);
    const slice = peaks.slice(start, Math.max(end, start + 1));
    out.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return out;
}

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const pad2 = (n: number) => n.toString().padStart(2, "0");
const fileName = (b: Beat) => b.file.split("/").pop() ?? b.file;
const bySlot = new Map(beats.map((b) => [b.slot, b]));

type PressId = "play" | "prev" | "next" | "loop" | "vdn" | "vup" | `key-${number}`;

export default function BeatsPage() {
  const [selected, setSelected] = useState<Beat>(beats[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [activeStep, setActiveStep] = useState(-1);
  const [seconds, setSeconds] = useState(0);
  const [pressed, setPressed] = useState<PressId | null>(null);
  const [announce, setAnnounce] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lcdRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLElement>());
  const selectedRef = useRef(selected);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const steps16 = useMemo(() => downsample16(selected.peaks), [selected]);
  const stepMean = useMemo(() => steps16.reduce((a, b) => a + b, 0) / steps16.length, [steps16]);

  // The playhead is written straight to CSS variables every frame, so the waveform and the
  // manifest row move smoothly without re-rendering React; the step and time change less often.
  const paint = useCallback((frac: number) => {
    lcdRef.current?.style.setProperty("--p", frac.toFixed(4));
    rowRefs.current.forEach((el, id) => el.style.setProperty("--rp", id === selectedRef.current.id ? frac.toFixed(4) : "0"));
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = beats[0].file;
    // Playing state follows the element itself, so a rejected or aborted play() never leaves it wrong.
    const sync = () => setIsPlaying(!audio.paused);
    const onPlay = () => {
      sync();
      setAnnounce(`Playing ${selectedRef.current.title}`);
    };
    const onPause = () => {
      sync();
      setAnnounce(audio.ended ? "Finished" : "Paused");
    };
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("emptied", sync);
    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("emptied", sync);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loop;
  }, [loop]);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let lastStep = -1;
    let lastSec = -1;
    const tick = () => {
      const audio = audioRef.current;
      if (audio && audio.duration) {
        const frac = audio.currentTime / audio.duration;
        paint(frac);
        const s = Math.min(15, Math.floor(frac * 16));
        if (s !== lastStep) setActiveStep((lastStep = s));
        const sec = Math.floor(audio.currentTime);
        if (sec !== lastSec) setSeconds((lastSec = sec));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, paint]);

  const play = useCallback(() => {
    audioRef.current?.play().catch(() => {
      /* Blocked or aborted by a newer source: the element's events keep the state right. */
    });
  }, []);

  const loadBeat = useCallback(
    (beat: Beat, autoplay: boolean) => {
      selectedRef.current = beat;
      setSelected(beat);
      setActiveStep(-1);
      setSeconds(0);
      paint(0);
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.src.endsWith(beat.file)) audio.currentTime = 0;
      else audio.src = beat.file;
      if (autoplay) play();
      else setAnnounce(`${beat.title}, slot ${beat.slot}`);
    },
    [paint, play],
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) play();
    else audio.pause();
  }, [play]);

  const step = useCallback(
    (dir: number) => {
      const i = beats.findIndex((b) => b.id === selectedRef.current.id);
      loadBeat(beats[(i + dir + beats.length) % beats.length], !!audioRef.current && !audioRef.current.paused);
    },
    [loadBeat],
  );

  const toggleLoop = useCallback(() => {
    setLoop(!loop);
    setAnnounce(`Loop ${loop ? "off" : "on"}`);
  }, [loop]);

  const bumpVol = useCallback(
    (d: number) => {
      const next = Math.min(1, Math.max(0, Math.round((volume + d) * 10) / 10));
      setVolume(next);
      setAnnounce(`Volume ${Math.round(next * 100)}%`);
    },
    [volume],
  );

  const handleEnded = useCallback(() => {
    // Only reached with loop off: the loop stops and the playhead returns to the start.
    setActiveStep(-1);
    setSeconds(0);
    paint(0);
  }, [paint]);

  // Keyboard: the printed key dips as if pressed, then the action runs.
  const press = useCallback((id: PressId) => {
    setPressed(id);
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => setPressed(null), 140);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const k = e.key;
      if (k === " ") {
        // Space on a focused button presses that button; elsewhere it plays and pauses.
        if (t && /^(BUTTON|A)$/.test(t.tagName)) return;
        e.preventDefault();
        press("play");
        togglePlay();
      } else if (k === "ArrowLeft") {
        press("prev");
        step(-1);
      } else if (k === "ArrowRight") {
        press("next");
        step(1);
      } else if (k === "l" || k === "L") {
        press("loop");
        toggleLoop();
      } else if (k === "-" || k === "_") {
        press("vdn");
        bumpVol(-0.1);
      } else if (k === "+" || k === "=") {
        press("vup");
        bumpVol(0.1);
      } else if (/^[1-9]$/.test(k)) {
        const beat = bySlot.get(Number(k));
        if (beat) {
          press(`key-${beat.slot}`);
          loadBeat(beat, true);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, togglePlay, step, toggleLoop, bumpVol, loadBeat]);

  useEffect(() => () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  }, []);

  // Lock screen and headset controls.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: selected.title,
      artist: "Florian Braùn",
      album: "Beats · made on a PO-33 K.O.!",
    });
  }, [selected]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.playbackState = isPlaying ? "playing" : "paused";
  }, [isPlaying]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(a, h);
      } catch {
        /* Unsupported action in this browser. */
      }
    };
    set("play", play);
    set("pause", () => audioRef.current?.pause());
    set("previoustrack", () => step(-1));
    set("nexttrack", () => step(1));
    return () => (["play", "pause", "previoustrack", "nexttrack"] as const).forEach((a) => set(a, null));
  }, [play, step]);

  const vol = Math.round(volume * 100);
  const emptyFrom = beats.length + 1;

  return (
    <RoomShell room="beats" current="/music/">
      <audio ref={audioRef} onEnded={handleEnded} preload="metadata" />
      <p className="po-sr" role="status" aria-live="polite">
        {announce}
      </p>

      <MotionConfig reducedMotion="user">
        <main className="rm-main po-main">
          <p className="rm-marker">
            {"// "}ROOM_02 BEATS{" "}
            <span>
              LOOPS [{pad2(beats.length)}/{TOTAL_SLOTS}] · MADE ON A PO-33 K.O.!
            </span>
          </p>
          <Giant fit={3.2} label="Beats: loops made on a PO-33 K.O.!">
            BEATS
          </Giant>
          <p className="rm-log">
            <span className="rm-log-who">florian&gt;</span>
            <span>
              <TypewriterText
                segments={[
                  { text: "Loops I made on a pocket-sized sampler. " },
                  { text: "Press a lit key to play one.", style: { color: "var(--text)", fontWeight: 700 } },
                ]}
                startDelay={250}
              />
              <span className="rm-caret" aria-hidden="true" />
            </span>
          </p>

          <div className="po-stage" data-playing={isPlaying}>
            <motion.div
              className="po-body"
              initial={{ opacity: 0, y: 16, rotate: -0.6 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.06 }}
            >
              {/* Left: brand, LCD, printed buttons */}
              <div className="po-left">
                <div className="po-brand">
                  <span className="po-brand-name">pocket operator</span>
                  <span className="po-brand-tag">made on a PO-33 K.O.!</span>
                </div>

                <div className="po-lcd" ref={lcdRef} data-playing={isPlaying} aria-hidden="true">
                  <div className="po-lcd-top">
                    <span className="po-lcd-slot">{pad2(selected.slot)}</span>
                    <div className="po-lcd-icons">
                      <span data-on={isPlaying}>▶</span>
                      <span data-on={loop}>LP</span>
                      <span className="po-lcd-vol">
                        {Array.from({ length: 5 }, (_, i) => (
                          <i key={i} data-on={vol >= (i + 1) * 20} style={{ height: `${(i + 1) * 20}%` }} />
                        ))}
                      </span>
                      <span>V{vol.toString().padStart(3, "0")}</span>
                    </div>
                  </div>
                  <p className="po-lcd-title">{selected.title.toUpperCase()}</p>

                  <div className="po-lcd-wave">
                    {(["dim", "ink"] as const).map((layer) => (
                      <div key={layer} className="po-lcd-bars" data-layer={layer}>
                        {selected.peaks.map((v, i) => (
                          <i key={i} style={{ height: `${Math.max(10, v * 100)}%` }} />
                        ))}
                      </div>
                    ))}
                    <span className="po-lcd-head" />
                  </div>

                  <div className="po-lcd-steps">
                    {steps16.map((v, i) => (
                      <i key={i} data-hot={v > stepMean} data-lit={i === activeStep && isPlaying} />
                    ))}
                  </div>

                  <p className="po-lcd-time">
                    {formatTime(seconds)} / {formatTime(selected.duration)}
                  </p>
                </div>

                <div className="po-fn">
                  <button
                    type="button"
                    className="po-btn"
                    data-press={pressed === "play"}
                    onClick={togglePlay}
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                    <span>{isPlaying ? "pause" : "play"}</span>
                  </button>
                  <button type="button" className="po-btn" data-press={pressed === "prev"} onClick={() => step(-1)} aria-label="Previous sound">
                    <ChevronLeft size={15} />
                    <span>sound</span>
                  </button>
                  <button type="button" className="po-btn" data-press={pressed === "next"} onClick={() => step(1)} aria-label="Next sound">
                    <ChevronRight size={15} />
                    <span>sound</span>
                  </button>
                  <button
                    type="button"
                    className="po-btn"
                    data-press={pressed === "loop"}
                    onClick={toggleLoop}
                    aria-pressed={loop}
                    aria-label="Loop"
                  >
                    <i className="po-led" data-on={loop} />
                    <span>loop</span>
                  </button>
                  <button type="button" className="po-btn" data-press={pressed === "vdn"} onClick={() => bumpVol(-0.1)} aria-label="Volume down">
                    <span className="po-sign">−</span>
                    <span>vol</span>
                  </button>
                  <button type="button" className="po-btn" data-press={pressed === "vup"} onClick={() => bumpVol(0.1)} aria-label="Volume up">
                    <span className="po-sign">+</span>
                    <span>vol</span>
                  </button>
                </div>

                <div className="po-grille" aria-hidden="true">
                  {Array.from({ length: 24 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
              </div>

              {/* Right: the 4x4 key bank, also the track list */}
              <div className="po-keys" role="group" aria-label="Loops">
                {Array.from({ length: TOTAL_SLOTS }, (_, i) => {
                  const slotNum = i + 1;
                  const beat = bySlot.get(slotNum);
                  const on = !!beat && selected.id === beat.id;
                  return (
                    <button
                      key={slotNum}
                      type="button"
                      className="po-key"
                      data-on={on}
                      data-press={pressed === `key-${slotNum}`}
                      disabled={!beat}
                      onClick={() => beat && loadBeat(beat, true)}
                      aria-label={beat ? `Play ${beat.title}` : `Empty slot ${slotNum}`}
                      aria-pressed={beat ? on : undefined}
                    >
                      <span className="po-key-n">{slotNum}</span>
                      {beat && <i className="po-key-led" data-lit={on && isPlaying} data-sel={on} />}
                      {on && (
                        <motion.span
                          layoutId="po-sel"
                          className="rm-sel po-sel"
                          aria-hidden="true"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        >
                          <i />
                          <i />
                          <i />
                          <i />
                          <span style={i % 4 === 3 ? { left: "auto", right: -1 } : undefined}>{fileName(beat)}</span>
                          <b className="po-sel-size">{formatTime(beat.duration)}</b>
                        </motion.span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            <div className="po-under">
              <p className="rm-log po-now" aria-hidden="true">
                <span className="rm-log-who">po-33&gt;</span>
                <span>
                  {isPlaying ? (
                    <>
                      <em>playing</em> slot {pad2(selected.slot)} · <b>{selected.title}</b> · {formatTime(seconds)} / {formatTime(selected.duration)}
                      {loop ? " · looping" : " · once"}
                    </>
                  ) : (
                    <>
                      slot {pad2(selected.slot)} armed · <b>{selected.title}</b> · {seconds > 0 ? "paused" : "press play"}
                    </>
                  )}
                </span>
              </p>

              <p className="po-keys-hint" aria-label="Keyboard shortcuts">
                <span>
                  <kbd>space</kbd>play
                </span>
                <span>
                  <kbd>←</kbd>
                  <kbd>→</kbd>sound
                </span>
                <span>
                  <kbd>1</kbd>–<kbd>{beats.length}</kbd>slot
                </span>
                <span>
                  <kbd>L</kbd>loop
                </span>
                <span>
                  <kbd>−</kbd>
                  <kbd>+</kbd>vol
                </span>
              </p>

              <section className="po-manifest" aria-label="All loops">
                <header className="po-manifest-head">
                  <span>
                    {"// "}
                    <b>manifest</b>
                  </span>
                  <span>
                    {pad2(beats.length)}/{TOTAL_SLOTS} slots
                  </span>
                </header>
                <ol>
                  {beats.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        className="po-row"
                        ref={(el) => {
                          if (el) rowRefs.current.set(b.id, el);
                          else rowRefs.current.delete(b.id);
                        }}
                        aria-current={b.id === selected.id}
                        onClick={() => loadBeat(b, true)}
                        aria-label={`Play ${b.title}, ${b.duration} seconds, made ${formatDay(b.madeOn)}`}
                      >
                        <span className="po-row-n">{pad2(b.slot)}</span>
                        <span className="po-row-file">
                          {b.title} <small>· {fileName(b)}</small>
                        </span>
                        <span className="po-row-time">{formatTime(b.duration)}</span>
                        <span className="po-row-date">{formatDay(b.madeOn)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                {emptyFrom <= TOTAL_SLOTS && (
                  <p className="po-row-empty">
                    {pad2(emptyFrom)}–{TOTAL_SLOTS} · empty · more loading soon
                  </p>
                )}
              </section>
            </div>
          </div>
        </main>
      </MotionConfig>
    </RoomShell>
  );
}
