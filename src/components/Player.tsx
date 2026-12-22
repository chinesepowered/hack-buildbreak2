import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import type { Clip, Cue, Media, Timeline } from "../../shared/types";
import { Scene } from "../art/Scene";
import { Yuzu, type YuzuHandle } from "../art/Yuzu";
import { follow } from "../lib/follow";
import { load, sound, unlock } from "../lib/sound";

export type SceneView = { kind: "drawn"; id: string } | { kind: "photo"; url: string };
export type Spoken = { id: string; text: string; en: string };

export type PlayerHandle = {
  /** Call this inside the first tap. iPhones let each element make sound only after one. */
  unlock: () => void;
  /** Plays these lines in order. True if it got to the end, false if something else took over. */
  play: (ids: string[]) => Promise<boolean>;
  reply: (clip: Clip) => Promise<void>;
  pause: () => void;
  resume: () => void;
};

type Props = {
  ref?: Ref<PlayerHandle>;
  media: Media;
  timeline: Timeline;
  script: Spoken[];
  scene: SceneView;
  /** Shows the English under the worker's language. */
  gloss?: boolean;
  onCue?: (id: string) => void;
  onPlaying?: (playing: boolean) => void;
  /** The sound couldn't start: no connection, or the browser wants another tap first. */
  onStuck?: () => void;
  /** Replaces the caption, for example with the answer button. */
  panel?: ReactNode;
  children?: ReactNode;
};

/**
 * Plays a briefing. A finished Hedra talk is a video; the built-in talks are a recording that moves
 * our drawing of Yuzu. Both follow the same timeline, so captions and replays work the same way.
 */
export function Player({ ref, media, timeline, script, scene, gloss, onCue, onPlaying, onStuck, panel, children }: Props) {
  const element = useRef<HTMLMediaElement | null>(null);
  const voice = useRef<HTMLAudioElement>(null);
  const yuzu = useRef<YuzuHandle>(null);
  const run = useRef(0);
  const [cueId, setCueId] = useState<string>();
  const [word, setWord] = useState(-1);
  const cues = useMemo(() => new Map(timeline.cues.map((cue) => [cue.id, cue])), [timeline]);
  const recording = media.kind === "puppet" ? media.audio : undefined;
  useEffect(() => {
    if (recording) void sound(recording).catch(() => {}); // So it's there when they tap.
  }, [recording]);

  const play = useCallback(async (ids: string[]) => {
    const target = element.current;
    if (!target) return false;
    const mine = ++run.current;
    const current = () => run.current === mine;
    voice.current?.pause();
    const stuck = () => {
      if (!current()) return false;
      onPlaying?.(false);
      onStuck?.();
      return false;
    };
    onPlaying?.(true);
    try {
      if (recording) await load(target, recording);
    } catch {
      return stuck();
    }
    if (!current()) return false;
    for (const id of ids) {
      const cue = cues.get(id);
      if (!cue) continue;
      setCueId(id);
      setWord(-1);
      onCue?.(id);
      const now = target.currentTime * 1000;
      if (now < cue.start - 900 || now > cue.start + 60 || target.ended) target.currentTime = Math.max(0, cue.start - 90) / 1000;
      try {
        if (target.paused) await target.play();
      } catch {
        return stuck();
      }
      await follow(target, {
        mouth: media.kind === "puppet" ? media.mouth : undefined,
        onMouth: (open) => yuzu.current?.setMouth(open),
        cue,
        onWord: setWord,
        done: () => !current() || target.ended || target.currentTime * 1000 >= cue.end + 90,
      });
      if (!current()) return false;
    }
    target.pause();
    onPlaying?.(false);
    return true;
  }, [cues, media, recording, onCue, onPlaying, onStuck]);

  const reply = useCallback(async (clip: Clip) => {
    const target = voice.current;
    if (!target) return;
    const mine = ++run.current;
    element.current?.pause();
    try {
      await load(target, clip.audio);
      if (run.current !== mine) return;
      await target.play();
    } catch {
      return; // The words are on the screen too.
    }
    await follow(target, {
      mouth: clip.mouth,
      onMouth: (open) => yuzu.current?.setMouth(open),
      done: () => run.current !== mine || target.ended,
    });
  }, []);

  useImperativeHandle(ref, () => ({
    unlock() {
      if (voice.current) unlock(voice.current);
      if (recording && element.current) unlock(element.current); // A video starts inside the tap itself.
    },
    play,
    reply,
    pause() {
      element.current?.pause();
      onPlaying?.(false);
    },
    resume() {
      void element.current?.play().catch(() => {});
      onPlaying?.(true);
    },
  }), [play, reply, recording, onPlaying]);

  useEffect(() => () => void run.current++, []);

  const line = script.find((item) => item.id === cueId);
  const cue = cueId ? cues.get(cueId) : undefined;
  return (
    <div className="player">
      <div className="player-stage" data-scene={scene.kind === "drawn" ? scene.id : "photo"}>
        {scene.kind === "photo" ? (
          <img className="player-scene" src={scene.url} alt="" />
        ) : (
          <Scene id={scene.id} focus={cueId} className="player-scene" />
        )}
        {media.kind === "video" ? (
          <video ref={element as Ref<HTMLVideoElement>} className="player-video" src={media.url} playsInline preload="auto" />
        ) : (
          <>
            <audio ref={element as Ref<HTMLAudioElement>} />
            <Yuzu ref={yuzu} className="player-yuzu" />
          </>
        )}
        <audio ref={voice} />
        {children}
      </div>
      <div className="player-panel">{panel ?? <Caption line={line} cue={cue} word={word} gloss={gloss} />}</div>
    </div>
  );
}

export function Caption({ line, cue, word, gloss }: { line?: Spoken; cue?: Cue; word: number; gloss?: boolean }) {
  if (!line) return null;
  const active = cue?.words[word];
  return (
    <div className="caption">
      <p>
        {active ? (
          <>
            <span>{line.text.slice(0, active.a)}</span>
            <mark>{line.text.slice(active.a, active.b)}</mark>
            <span className="caption-next">{line.text.slice(active.b)}</span>
          </>
        ) : (
          <span className={cue?.words.length ? "caption-next" : undefined}>{line.text}</span>
        )}
      </p>
      {gloss && line.en !== line.text && <p className="caption-en" lang="en">{line.en}</p>}
    </div>
  );
}
