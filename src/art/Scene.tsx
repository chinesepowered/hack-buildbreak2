/**
 * The two built-in sites, drawn as cutaways so the hazard is easy to read on a phone. `focus` is the
 * line being spoken: the part of the picture it talks about lights up. While Yuzu asks a question the
 * picture shows the problem but never the answer, so "2 ft" becomes "?".
 */
export function Scene({ id, focus, wide, className }: {
  id: string;
  focus?: string;
  /** Crops to the hazard itself, for landscape spots. */
  wide?: boolean;
  className?: string;
}) {
  const top = id === "ladder" ? 40 : 75; // Skips the empty sky, so the hazard sits above the presenter.
  return (
    <svg viewBox={wide ? "0 58 360 232" : `0 ${top} 360 ${640 - top}`} preserveAspectRatio={wide ? "xMidYMid slice" : "xMidYMin slice"} className={className} aria-hidden>
      {id === "ladder" ? <LadderSite focus={focus} /> : <TrenchSite focus={focus} />}
    </svg>
  );
}

const MARK = "#ff3d14";

function Sky() {
  return (
    <>
      <rect width="360" height="640" fill="#bfe0ea" />
      <circle cx="292" cy="62" r="24" fill="#fff3c4" />
      <path d="M22 84c4-13 24-15 31-4 9-6 24-2 24 9H18c-4 0-3-6 4-5ZM206 44c3-10 19-12 25-3 7-5 19-1 19 7h-47c-3 0-2-5 3-4Z" fill="#fff" opacity=".8" />
    </>
  );
}

/** A small label that measures or names the hazard, drawn over the site like a survey mark. */
function Tag({ x, y, text, w }: { x: number; y: number; text: string; w: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height="26" rx="6" fill={MARK} />
      <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="800" fill="#fff" fontFamily="Barlow, sans-serif">{text}</text>
    </g>
  );
}

function TrenchSite({ focus }: { focus?: string }) {
  const edge = focus === "edge" || focus === "how-far";
  const crack = focus === "out" || focus === "see-crack";
  const exit = focus === "out";
  const check = focus === "check";
  return (
    <>
      <Sky />
      {/* A building going up behind the fence */}
      <g fill="none" stroke="#8fa9ac" strokeWidth="7">
        <path d="M212 172V70h118v102M212 104h118M212 138h118M251 70v102M291 70v102" />
      </g>
      <path d="M40 172V36M40 40h112M40 58l24-18M152 40v26" stroke="#e0a100" strokeWidth="6" fill="none" />
      <path d="M144 66h16v12h-16z" fill="#55605c" />
      <g stroke="#9fb0ac" strokeWidth="2">
        <path d="M0 146h360M0 178h360" strokeWidth="4" />
        {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${i * 20} 146v34`} />)}
      </g>

      {/* Ground, cut open */}
      <path d="M0 182h360v458H0Z" fill="#b98a55" />
      <path d="M0 182h360v13H0Z" fill="#7f9a4b" />
      <path d="M0 250c60-9 120 8 180 0s120-9 180 1v64c-60 9-120-7-180 0s-120 8-180-1Z" fill="#a27443" />
      <path d="M0 330c70-8 130 6 190 0s110-6 170 0v310H0Z" fill="#8a5f37" />
      <g fill="#d2a874" opacity=".7">
        <ellipse cx="38" cy="226" rx="9" ry="5" /><ellipse cx="322" cy="232" rx="11" ry="6" /><ellipse cx="66" cy="296" rx="8" ry="5" />
        <ellipse cx="300" cy="286" rx="7" ry="4" /><ellipse cx="30" cy="360" rx="10" ry="6" /><ellipse cx="334" cy="372" rx="9" ry="5" />
      </g>

      {/* The trench */}
      <path d="M150 182h108v158a10 10 0 0 1-10 10h-88a10 10 0 0 1-10-10Z" fill="#54371f" />
      <path d="M150 182h13v168h-3a10 10 0 0 1-10-10Z" fill="#6d492a" />
      <path d="M160 350h88a10 10 0 0 0 10-10v-9H150v9a10 10 0 0 0 10 10Z" fill="#3c2614" />

      {/* Soil pile, much too close to the edge */}
      <path d="M44 184c8-28 26-40 40-52 12-10 24-6 32 6 12 14 26 26 30 46Z" fill="#9b6b3b" />
      <path d="M44 184c8-28 26-40 40-52 6-5 12-7 17-6-14 18-24 36-28 58Z" fill="#b98a55" />
      <g fill="#7a512b"><circle cx="112" cy="162" r="5" /><circle cx="94" cy="172" r="4" /><circle cx="126" cy="176" r="5" /><circle cx="98" cy="148" r="3.500" /></g>

      {/* Ladder */}
      <g stroke={exit ? "#ffc21a" : "#dfe5e2"} strokeWidth="6" fill="none" className={exit ? "scene-pulse" : undefined}>
        <path d="M222 336l8-204M246 338l8-204" />
        <path d="M223.500 306h24M224.600 280h24M225.700 254h24M226.700 228h24M227.800 202h24M228.900 176h24M229.700 154h24" strokeWidth="5" />
      </g>

      {/* Cones */}
      {[288, 330].map((x) => (
        <g key={x}>
          <path d={`M${x - 11} 184l8-32h6l8 32Z`} fill="#ff6a1a" />
          <path d={`M${x - 7.500} 170h15l1.800 7h-18.600Z`} fill="#fff" />
          <rect x={x - 15} y="182" width="30" height="5" rx="2" fill="#d9540c" />
        </g>
      ))}

      {/* What each line is about */}
      {edge && (
        <g className="scene-in">
          <path d="M102 208h46" stroke={MARK} strokeWidth="5" />
          <path d="M102 198v20M148 198v20" stroke={MARK} strokeWidth="5" />
          <path d="M102 132v66" stroke={MARK} strokeWidth="4" strokeDasharray="7 6" />
          <Tag x={86} y={232} text={focus === "edge" ? "2 ft" : "?"} w={58} />
        </g>
      )}
      {crack && (
        <g className="scene-in">
          <path d="M152 214l12 11-8 13 13 13-8 14 9 12" stroke={MARK} strokeWidth="5.500" fill="none" />
          <circle cx="161" cy="246" r="37" fill="none" stroke={MARK} strokeWidth="4" strokeDasharray="8 7" />
        </g>
      )}
      {check && (
        <g className="scene-in">
          <rect x="164" y="88" width="80" height="58" rx="8" fill="#fff" stroke="#1d1c19" strokeWidth="4" />
          <path d="M176 117l9 10 16-19" stroke="#12804a" strokeWidth="7" fill="none" />
          <path d="M210 108h23M210 121h23M210 134h15" stroke="#1d1c19" strokeWidth="4" />
          <path d="M204 146v36" stroke="#1d1c19" strokeWidth="4" />
        </g>
      )}
    </>
  );
}

function LadderSite({ focus }: { focus?: string }) {
  const set = focus === "set" || focus === "how-high";
  const climb = focus === "climb";
  const broken = focus === "broken" || focus === "broken-rung";
  return (
    <>
      <Sky />
      <path d="M0 176h360v464H0Z" fill="#d9d3c5" />
      <g fill="#c9c2b1"><path d="M0 176h360v26H0Z" /><path d="M0 238h360v4H0ZM0 290h360v4H0Z" /><path d="M58 202h4v36h-4ZM150 242h4v48h-4ZM300 242h4v48h-4ZM92 294h4v46h-4Z" /></g>
      {/* Upper floor on the right, columns, guard rail */}
      <path d="M190 158h170v26H190Z" fill="#8f8a7e" />
      <path d="M190 158h170v8H190Z" fill="#aaa597" />
      <path d="M336 184h20v180h-20Z" fill="#a39d8f" />
      <path d="M250 158V96M306 158V96M358 158V96M250 100h110M250 126h110" stroke="#e0a100" strokeWidth="6" fill="none" />
      {/* Lower floor */}
      <path d="M0 340h360v300H0Z" fill="#8f8a7e" />
      <path d="M0 340h360v9H0Z" fill="#aaa597" />
      <g fill="#7f7a6f"><path d="M0 420h360v4H0ZM0 520h360v4H0Z" /></g>
      <g fill="#b98a55" stroke="#8a5f37" strokeWidth="3"><path d="M22 312h58v28H22Z" /><path d="M30 286h46v26H30Z" /></g>

      {/* Ladder, leaning to the landing */}
      <g stroke={climb || set ? "#ffc21a" : "#f6f7f2"} strokeWidth="7" fill="none" className={climb || set ? "scene-pulse" : undefined}>
        <path d="M112 338L182 92M140 340L210 94" />
        <path d="M119 316h28M127 288h28M151 204h28M159 176h28M167 148h28M175 120h28" strokeWidth="6" />
        <path d="M143 232h28" strokeWidth="6" />
      </g>
      <path d="M135 260l11 9M163 260l-8 12" stroke={broken ? MARK : climb || set ? "#ffc21a" : "#f6f7f2"} strokeWidth="6.500" />

      {set && (
        <g className="scene-in">
          <path d="M222 96v60M212 96h20M212 156h20" stroke={MARK} strokeWidth="5" />
          <Tag x={262} y={74} text={focus === "set" ? "3 ft" : "?"} w={58} />
          <path d="M222 96l14-10" stroke={MARK} strokeWidth="4" />
        </g>
      )}
      {broken && (
        <g className="scene-in">
          <circle cx="149" cy="262" r="32" fill="none" stroke={MARK} strokeWidth="4" strokeDasharray="8 7" />
        </g>
      )}
      {focus === "broken" && (
        <g className="scene-in">
          <path d="M176 246l20-10" stroke="#1d1c19" strokeWidth="3" />
          <rect x="194" y="206" width="104" height="58" rx="7" fill={MARK} />
          <path d="M212 235l24 0" stroke="#fff" strokeWidth="0" />
          <circle cx="222" cy="235" r="15" fill="none" stroke="#fff" strokeWidth="5" />
          <path d="M212 245l20-20" stroke="#fff" strokeWidth="5" />
          <path d="M250 225h34M250 237h34M250 249h22" stroke="#fff" strokeWidth="5" />
        </g>
      )}
    </>
  );
}
