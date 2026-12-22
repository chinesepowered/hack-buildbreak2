import { useEffect, useRef, type Ref, useImperativeHandle } from "react";

/** How far each part of the face moves when the mouth is wide open. */
const JAW_DROP = 17;
const HEAD_LIFT = 5;

export type YuzuHandle = {
  /** Opens the mouth: 0 is closed, 1 is wide open. Cheap enough to call on every frame. */
  setMouth: (open: number) => void;
};

type Props = {
  ref?: Ref<YuzuHandle>;
  pose?: "rest" | "wave";
  /** String lights on the hard hat, for December. */
  festive?: boolean;
  label?: string;
  className?: string;
};

const INK = "#2b1a10";
const FUR = "#a9713f";
const FUR_DARK = "#8a5830";
const MUZZLE = "#c79161";
const VEST = "#ff6a1a";
const TAPE = "#eef2dc";

/**
 * Yuzu, the capybara who gives the talk. Drawn by hand as SVG so the face can follow a recording
 * without a video. When Hedra renders the talk, this drawing is only used for previews and replies.
 */
export function Yuzu({ ref, pose = "rest", festive = false, label, className }: Props) {
  const head = useRef<SVGGElement>(null);
  const jaw = useRef<SVGGElement>(null);
  const mouth = useRef<SVGPathElement>(null);
  const lip = useRef<SVGPathElement>(null);
  const teeth = useRef<SVGGElement>(null);
  const tongue = useRef<SVGEllipseElement>(null);

  useImperativeHandle(ref, () => ({
    setMouth(open) {
      const o = Math.max(0, Math.min(1, open));
      mouth.current?.setAttribute("d", mouthPath(o));
      lip.current?.setAttribute("d", lipPath(o));
      jaw.current?.setAttribute("transform", `translate(0 ${(o * JAW_DROP).toFixed(1)})`);
      head.current?.setAttribute("transform", `translate(0 ${(-o * HEAD_LIFT).toFixed(1)})`);
      teeth.current?.setAttribute("opacity", o > 0.16 ? "1" : "0");
      tongue.current?.setAttribute("cy", (268 + o * 27).toFixed(1));
      tongue.current?.setAttribute("opacity", o > 0.42 ? "1" : "0");
    },
  }));

  // Blink on an uneven rhythm, so it never looks like a loop.
  const eyes = useRef<SVGGElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const blink = () => {
      const parts = eyes.current?.querySelectorAll<SVGGElement>("[data-eye]") ?? [];
      for (const eye of parts) {
        eye.animate(
          [{ transform: "scaleY(1)" }, { transform: "scaleY(0.08)" }, { transform: "scaleY(1)" }],
          { duration: 170, easing: "ease-in-out" },
        );
      }
      timer = setTimeout(blink, Math.random() < 0.2 ? 260 : 2200 + Math.random() * 3200);
    };
    timer = setTimeout(blink, 1400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <svg
      viewBox="0 -30 400 490"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Body and vest */}
      <path d="M40 480C44 388 78 322 132 304h136c54 18 88 84 92 176Z" fill={FUR} stroke={INK} strokeWidth="6" />
      <path d="M62 480c2-84 26-146 66-172l30-8 42 66 42-66 30 8c40 26 64 88 66 172Z" fill={VEST} stroke={INK} strokeWidth="6" />
      <path d="M62 480c2-84 26-146 66-172l10-3c-28 34-42 92-42 175Z" fill="#e2530a" opacity=".55" />
      <path d="M128 308c-10 7-19 17-27 29l50 143h32Z" fill={TAPE} stroke={INK} strokeWidth="4" />
      <path d="M272 308c10 7 19 17 27 29l-50 143h-32Z" fill={TAPE} stroke={INK} strokeWidth="4" />
      <path d="M200 366v114" stroke={INK} strokeWidth="5" />
      <path d="M158 300l42 66 42-66c-22 12-62 12-84 0Z" fill={FUR_DARK} stroke={INK} strokeWidth="5" />

      {pose === "wave" && (
        <g className="yuzu-wave">
          <path d="M340 520c18-60 24-120 20-196" stroke={INK} strokeWidth="60" fill="none" />
          <path d="M340 520c18-60 24-120 20-196" stroke={FUR} strokeWidth="48" fill="none" />
          <path d="M325 418l66 6-3 27-66-7Z" fill={TAPE} stroke={INK} strokeWidth="5" />
          <path d="M335 322c-7-14-9-34 0-40 7-4 12 3 14 14-3-19 0-36 10-37 9-1 12 14 11 32 3-15 10-24 18-20 8 5 3 22-3 36 6-7 14-8 17-2 4 9-8 21-17 31-6 11-14 17-26 16-13-1-19-13-24-30Z" fill={FUR_DARK} stroke={INK} strokeWidth="5.500" />
        </g>
      )}

      <g ref={head}>
        {/* Ears sit under the brim */}
        <g fill={FUR} stroke={INK} strokeWidth="6">
          <path d="M112 152c-22-2-38-16-37-33 1-15 17-21 32-13 12 6 19 18 19 30Z" />
          <path d="M288 152c22-2 38-16 37-33-1-15-17-21-32-13-12 6-19 18-19 30Z" />
        </g>
        <path d="M108 141c-12-3-20-11-20-19 0-7 8-9 15-5 8 5 11 12 11 19Z" fill={FUR_DARK} />
        <path d="M292 141c12-3 20-11 20-19 0-7-8-9-15-5-8 5-11 12-11 19Z" fill={FUR_DARK} />

        {/* Lower jaw, behind the muzzle */}
        <g ref={jaw}>
          <path d="M128 268c4 40 34 58 72 58s68-18 72-58Z" fill={FUR_DARK} stroke={INK} strokeWidth="6" />
          <path d="M150 292c10 16 28 23 50 23s40-7 50-23Z" fill={FUR} opacity=".6" />
        </g>

        {/* Head: a loaf, wider at the muzzle than at the brow */}
        <path
          d="M114 112C96 142 88 184 87 224c-2 50 30 70 74 66 14-1 26-4 39-4s25 3 39 4c44 4 76-16 74-66-1-40-9-82-27-112Z"
          fill={FUR}
          stroke={INK}
          strokeWidth="6"
        />
        <path d="M114 112C96 142 88 184 87 224c-1 31 11 50 31 59-9-40-2-116 18-171Z" fill={FUR_DARK} opacity=".45" />
        {/* The snout: long, boxy and flat at the front, which is what makes him a capybara */}
        <path d="M200 148c-42 0-68 12-75 38-7 25-11 50-6 74 5 22 28 30 53 27 12-1 20-3 28-3s16 2 28 3c25 3 48-5 53-27 5-24 1-49-6-74-7-26-33-38-75-38Z" fill={MUZZLE} />
        <path d="M200 148c-42 0-68 12-75 38-3 11-6 22-7 33 14-30 42-41 82-41s68 11 82 41c-1-11-4-22-7-33-7-26-33-38-75-38Z" fill="#d6a475" />

        {/* Mouth */}
        <path ref={mouth} d={mouthPath(0)} fill="#4a1512" stroke={INK} strokeWidth="5" />
        <clipPath id="yuzu-mouth">
          <rect x="150" y="246" width="100" height="70" />
        </clipPath>
        <ellipse ref={tongue} cx="200" cy="268" rx="17" ry="9" fill="#e07a6d" opacity="0" clipPath="url(#yuzu-mouth)" />
        <g ref={teeth} opacity="0">
          <path d="M188 256h11.500v13a3 3 0 0 1-3 3h-5.500a3 3 0 0 1-3-3Z" fill="#fffaf0" stroke={INK} strokeWidth="2.500" />
          <path d="M200.500 256H212v13a3 3 0 0 1-3 3h-5.500a3 3 0 0 1-3-3Z" fill="#fffaf0" stroke={INK} strokeWidth="2.500" />
        </g>
        <path ref={lip} d={lipPath(0)} fill="none" stroke={INK} strokeWidth="6" />

        {/* Nose: wide, with nostrils set far apart */}
        <path d="M200 168c-34 0-55 8-58 24-2 15 22 22 58 22s60-7 58-22c-3-16-24-24-58-24Z" fill="#734a2b" />
        <path d="M200 173c-26 0-44 5-48 15 11-6 28-8 48-8s37 2 48 8c-4-10-22-15-48-15Z" fill="#946340" />
        <path d="M153 198c2-9 13-13 20-8 5 4 2 10-6 11-7 1-15 3-14-3ZM247 198c-2-9-13-13-20-8-5 4-2 10 6 11 7 1 15 3 14-3Z" fill={INK} />
        <path d="M200 212v38" stroke={INK} strokeWidth="5" />
        <g fill={FUR_DARK}>
          <circle cx="146" cy="234" r="2.800" /><circle cx="134" cy="226" r="2.800" /><circle cx="137" cy="243" r="2.800" />
          <circle cx="254" cy="234" r="2.800" /><circle cx="266" cy="226" r="2.800" /><circle cx="263" cy="243" r="2.800" />
        </g>

        {/* Eyes: small, dark and very calm */}
        <g ref={eyes}>
          {[{ x: 118, lid: "M101 170c5-8 17-13 31-10" }, { x: 282, lid: "M299 170c-5-8-17-13-31-10" }].map(({ x, lid }) => (
            <g key={x}>
              <g data-eye style={{ transformOrigin: `${x}px 172px` }}>
                <ellipse cx={x} cy="173" rx="11" ry="12" fill={INK} />
                <circle cx={x - 3.500} cy="170" r="3.800" fill="#fff" />
                <circle cx={x + 3.500} cy="177" r="1.800" fill="#fff" opacity=".7" />
              </g>
              <path d={x < 200 ? "M100 172c4-12 19-17 33-12l1-9c-15-6-34 0-38 13Z" : "M300 172c-4-12-19-17-33-12l-1-9c15-6 34 0 38 13Z"} fill={FUR} />
              <path d={lid} fill="none" stroke={INK} strokeWidth="5.500" />
            </g>
          ))}
        </g>

        {/* Hard hat, with the fruit he is named after riding on top */}
        <g transform="translate(0 -9)">
        <g stroke={INK} strokeWidth="6">
          <circle cx="200" cy="20" r="19" fill="#ffb81c" />
          <path d="M202 4c4-10 16-13 25-8-3 10-14 15-25 8Z" fill="#4f9d3a" strokeWidth="4.500" />
          <path d="M100 124c-2-58 42-92 100-92s102 34 100 92Z" fill="#fdfdf8" />
          <path d="M180 34c-3 28-5 58-5 90h50c0-32-2-62-5-90-12-3-28-3-40 0Z" fill="#fff" strokeWidth="5" />
          <path d="M78 134c14-20 64-30 122-30s108 10 122 30c5 9-3 16-14 13-28-8-66-12-108-12s-80 4-108 12c-11 3-19-4-14-13Z" fill="#fdfdf8" />
        </g>
        <path d="M112 116c3-30 20-52 46-63-14 17-22 38-24 60Z" fill="#dfe3dc" />
        <circle cx="193" cy="14" r="4" fill="#ffd96b" />
        <g>
          <circle cx="200" cy="82" r="17" fill="#ffc21a" stroke={INK} strokeWidth="4" />
          <path d="M191.500 82.500l6 6.500 11-13" fill="none" stroke={INK} strokeWidth="5" />
        </g>
        {festive && <Lights />}
        </g>
      </g>
    </svg>
  );
}

function Lights() {
  const bulbs = [
    [92, 138, "#e23b2e"], [119, 128, "#2f9e54"], [148, 122, "#ffc21a"], [178, 119, "#2b7fd4"],
    [222, 119, "#e23b2e"], [252, 122, "#2f9e54"], [281, 128, "#ffc21a"], [308, 138, "#2b7fd4"],
  ] as const;
  return (
    <g className="yuzu-lights">
      <path d="M84 132c30-16 72-22 116-22s86 6 116 22" fill="none" stroke="#245c36" strokeWidth="4" />
      {bulbs.map(([x, y, fill], i) => (
        <ellipse key={x} cx={x} cy={y + 5} rx="6.500" ry="8.500" fill={fill} stroke={INK} strokeWidth="3" style={{ animationDelay: `${i * 0.24}s` }} />
      ))}
    </g>
  );
}

/** The upper lip keeps its rodent "w"; the opening grows downwards from it. */
function mouthPath(o: number): string {
  const side = 254 - o * 1.500;
  const drop = 262 + o * 46;
  const width = 27 + o * 5;
  return `M${200 - width} ${side}C${200 - width * 0.6} ${side + 12} 192 ${side + 10} 200 ${side - 2}C208 ${side + 10} ${200 + width * 0.6} ${side + 12} ${200 + width} ${side}C${200 + width + 1} ${drop - 8} ${200 + width * 0.5} ${drop} 200 ${drop}C${200 - width * 0.5} ${drop} ${200 - width - 1} ${drop - 8} ${200 - width} ${side}Z`;
}
function lipPath(o: number): string {
  const side = 252 - o * 1.500;
  const width = 33 + o * 3;
  return `M${200 - width} ${side - 4}C${200 - width * 0.7} ${side + 13} 192 ${side + 13} 200 ${side - 2}C208 ${side + 13} ${200 + width * 0.7} ${side + 13} ${200 + width} ${side - 4}`;
}
