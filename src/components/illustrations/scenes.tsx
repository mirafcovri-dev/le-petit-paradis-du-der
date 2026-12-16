/**
 * Illustrations originales du Lac du Der, dessinées en SVG. Ce sont des dessins décoratifs :
 * elles sont masquées aux lecteurs d'écran et le texte voisin dit tout ce qu'il faut savoir.
 * Leurs couleurs sont réunies ici, dans les tons de la palette du site.
 */
const C = {
  cream: "#fdf3df",
  sky: "#fae3b6",
  glow: "#f7cd86",
  sun: "#efab4c",
  dusk: "#eeb065",
  ember: "#d98a4a",
  far: "#b9b684",
  mid: "#8d9560",
  leaf: "#66774a",
  forest: "#46593a",
  deep: "#34492f",
  water: "#d5d3a3",
  waterDeep: "#b3b882",
  sand: "#f0d6a4",
  sandDeep: "#e0bd82",
  reed: "#a08a3c",
  cattail: "#74461f",
  oak: "#7d542b",
  bark: "#5c3f24",
  clay: "#b4603a",
  clayDeep: "#8f4527",
  wall: "#fbeed6",
  dark: "#3d2a18",
} as const;

interface ArtProps {
  className?: string;
}

/** Suite pseudo-aléatoire fixe : le dessin est identique à chaque affichage. */
const noise = (n: number) => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
const r = (n: number) => Math.round(n * 10) / 10;

/** Lisière d'arbres : une suite de bosses posées sur une ligne, fermée jusqu'en bas. */
function treeline(width: number, y: number, step: number, height: number, seed: number, bottom: number) {
  let d = `M-20 ${bottom}V${y}`;
  for (let x = -20, i = 0; x < width + 20; i++) {
    const w = step * (0.65 + noise(i + seed) * 0.8);
    d += `q${r(w / 2)} ${r(-height * (0.7 + noise(i * 3 + seed) * 1.3))} ${r(w)} 0`;
    x += w;
  }
  return `${d}q60 0 110 ${bottom - y}Z`;
}

function Pine({ x, y, s = 1, fill = C.forest }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0h8v-22h-8z" fill={C.bark} />
      <path d="M0-150 22-104H12l22 40H18l26 48H-44l26-48H-34l22-40H-22z" fill={fill} />
    </g>
  );
}

function Tree({ x, y, s = 1, fill = C.leaf, light = C.mid }: { x: number; y: number; s?: number; fill?: string; light?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-6 0c2-30 1-52 0-74l-16-20 4-3 15 15 3-28h4l1 30 16-18 4 3-18 24c0 24 0 44 3 71z" fill={C.bark} />
      <path d="M-58-92c-12-22 4-42 22-42 2-24 32-36 50-20 22-6 42 12 38 32 16 10 12 36-8 38-14 12-34 8-42 0-12 10-30 8-36 0-10 2-20 0-24-8z" fill={fill} />
      <path d="M-34-128c6-18 30-24 44-12-14-2-30 2-44 12zM8-108c12-10 28-10 38 0-12-4-26-4-38 0z" fill={light} />
    </g>
  );
}

/** Touffe de roseaux, avec quelques massettes. */
function Reeds({ x, y, width, height, count, seed = 1, stem = C.reed, head = C.cattail }: { x: number; y: number; width: number; height: number; count: number; seed?: number; stem?: string; head?: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => {
        const n = noise(i + seed * 31);
        const x0 = r(x + (width * (i + n * 0.8)) / count);
        const h = height * (0.55 + noise(i * 5 + seed) * 0.45);
        const lean = (noise(i * 9 + seed) - 0.35) * height * 0.3;
        const [tx, ty] = [r(x0 + lean), r(y - h)];
        const cattail = i % 3 === 0;
        return (
          <g key={i}>
            <path d={`M${x0} ${y}Q${x0} ${r(y - h * 0.6)} ${tx} ${ty}`} stroke={stem} strokeWidth={cattail ? 3 : 4.5} />
            {cattail ? (
              <path d={`M${tx} ${ty}l${r(lean * 0.1)} ${r(-height * 0.11)}`} stroke={head} strokeWidth={10} />
            ) : (
              <path d={`M${x0} ${r(y - h * 0.3)}q${r(lean * 0.5)} ${r(-h * 0.3)} ${r(lean + (n - 0.5) * 60)} ${r(-h * 0.34)}`} stroke={stem} strokeWidth={3} />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Grue en vol : cou tendu vers l'avant, pattes dans le prolongement du corps. */
function FlyingCrane({ x, y, s = 1, down = false, fill = C.dark }: { x: number; y: number; s?: number; down?: boolean; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d="M-62 5-24-1C-12-7 6-8 20-4L54-9q5-4 9-1l14 4-15 1q-5 2-9 0L22 3C6 10-14 8-24 4L-62 8z" />
      {down ? (
        <path d="M-14-2C-22 16-38 30-56 40c20-2 48-12 68-38zM2-3C6 14 2 30-6 42 12 32 22 14 20-2z" />
      ) : (
        <path d="M-14 0C-22-20-40-36-62-46c26 0 56 14 74 44zM2-2C4-22 18-40 38-50 34-34 30-16 20 0z" />
      )}
    </g>
  );
}

/** Grue posée, les pattes dans l'eau. */
function StandingCrane({ x, y, s = 1, flip = false, feeding = false, fill = C.dark }: { x: number; y: number; s?: number; flip?: boolean; feeding?: boolean; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill={fill}>
      <path d="M-6 0-2-40-4-86M12 0 8-42 10-86" stroke={fill} strokeWidth="3" fill="none" />
      <g transform="translate(0 -24)">
      <path d="M-46-58c-6-6 0-18 12-24 18-14 48-18 62-6 6 8-2 22-18 28-20 8-38 4-44 0-4 4-8 5-12 2z" />
      {feeding ? (
        <path d="M18-88C42-90 54-66 51-32l5 34-11-32C44-60 36-74 20-74z" />
      ) : (
        <path d="M16-82c12-10 15-24 12-44-4-22 4-36 17-35l24 8-23 1c-9 0-11 9-9 24 4 26 0 46-13 58z" />
      )}
      </g>
    </g>
  );
}

function Sail({ x, y, s = 1, hull = C.oak, main = C.wall, jib = C.sand }: { x: number; y: number; s?: number; hull?: string; main?: string; jib?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2-6h4v-190h-4z" fill={C.bark} />
      <path d="M6-190C46-130 62-70 64-22H6z" fill={main} />
      <path d="M-6-176C-18-120-38-66-58-24L-6-22z" fill={jib} />
      <path d="M-78-12H84C76 10 60 20 40 20H-46C-62 18-72 6-78-12z" fill={hull} />
      <path d="M-78-12H84l-3 7H-75z" fill={C.wall} opacity=".5" />
    </g>
  );
}

const ripples = (list: [x: number, y: number, w: number][], color: string, width = 4) => (
  <g stroke={color} strokeWidth={width} strokeLinecap="round" fill="none">
    {list.map(([x, y, w]) => <path key={`${x}-${y}`} d={`M${x} ${y}q${w / 4}-7 ${w / 2} 0t${w / 2} 0`} />)}
  </g>
);

const frame = { "aria-hidden": true, focusable: false } as const;

/** Rangée de sapins et d'arbres ronds, en un seul tracé. */
function forestEdge(width: number, ground: number, height: number, step: number, seed: number) {
  let d = `M0 ${ground}H${width}V${ground + 40}H0Z`;
  for (let x = -10, i = 0; x < width + 10; i++) {
    const h = r(height * (0.55 + noise(i + seed) * 0.45));
    if (noise(i * 5 + seed) > 0.3) {
      const w = r(h * 0.23);
      d += `M${r(x)} ${r(ground - h)}l${w} ${r(h * 0.4)}h${r(-w * 0.35)}l${r(w * 0.65)} ${r(h * 0.6 + 2)}h${r(-w * 2.6)}l${r(w * 0.65)} ${r(-h * 0.6 - 2)}h${r(-w * 0.35)}z`;
    } else {
      const c = r(h * 0.27);
      d += `M${r(x - 2)} ${ground + 2}v${r(-h * 0.45)}h4v${r(h * 0.45)}zM${r(x - c)} ${r(ground - h * 0.6)}a${c} ${r(c * 1.15)} 0 1 0 ${r(c * 2)} 0a${c} ${r(c * 1.15)} 0 1 0 ${r(-c * 2)} 0z`;
    }
    x += step * (0.55 + noise(i * 7 + seed) * 0.9);
  }
  return d;
}

/** Lisière en ombre chinoise au bas des en-têtes, dans la teinte de la page. */
export function Horizon({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 1600 90" preserveAspectRatio="xMaxYMax slice" className={className}>
      <path d={forestEdge(1600, 82, 70, 30, 3)} fill="currentColor" opacity=".45" />
      <path d={forestEdge(1600, 84, 52, 46, 11)} fill="currentColor" />
    </svg>
  );
}

/** Le lac au couchant : grand paysage d'ouverture. Le haut du dessin a la couleur C.sky. */
export function LakeScene({ className, align = "xMaxYMax" }: ArtProps & { align?: "xMaxYMax" | "xMidYMax" }) {
  return (
    <svg {...frame} viewBox="0 0 1600 640" preserveAspectRatio={`${align} slice`} className={className}>
      <defs>
        <linearGradient id="lac-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.sky} />
          <stop offset="1" stopColor={C.glow} />
        </linearGradient>
        <linearGradient id="lac-eau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d598" />
          <stop offset=".45" stopColor={C.water} />
          <stop offset="1" stopColor={C.waterDeep} />
        </linearGradient>
      </defs>
      <path d="M0 0h1600v420H0z" fill="url(#lac-ciel)" />
      <circle cx="1180" cy="318" r="150" fill={C.cream} opacity=".35" />
      <circle cx="1180" cy="318" r="82" fill={C.sun} />
      <path d={treeline(1600, 372, 62, 22, 5, 420)} fill={C.far} />
      <path d={treeline(620, 386, 70, 34, 21, 420)} fill={C.mid} />
      <path d="M0 396h1600v244H0z" fill="url(#lac-eau)" />
      <g fill={C.sun} opacity=".75">
        <rect x="1104" y="410" width="152" height="7" rx="3.5" />
        <rect x="1128" y="428" width="112" height="7" rx="3.5" />
        <rect x="1094" y="448" width="140" height="8" rx="4" />
        <rect x="1142" y="470" width="90" height="8" rx="4" />
        <rect x="1120" y="496" width="104" height="9" rx="4.5" />
      </g>
      {ripples([[520, 440, 90], [760, 470, 120], [300, 500, 110], [900, 530, 130], [610, 560, 110]], C.cream, 3)}
      <Sail x={860} y={436} s={0.42} />
      <FlyingCrane x={1040} y={176} s={0.95} />
      <FlyingCrane x={912} y={146} s={0.62} down />
      <FlyingCrane x={922} y={232} s={0.66} />
      <FlyingCrane x={846} y={108} s={0.5} />
      <FlyingCrane x={834} y={280} s={0.5} down />
      <path d="M1600 560c-90-18-190-10-270 18-60 22-130 40-210 62h480z" fill={C.leaf} />
      <path d="M0 596c110-22 230-16 330 8 50 12 90 24 120 36H0z" fill={C.leaf} />
      <Reeds x={1310} y={648} width={290} height={230} count={26} seed={2} />
      <Reeds x={-10} y={648} width={290} height={150} count={22} seed={7} />
      <Reeds x={1420} y={650} width={180} height={170} count={14} seed={4} stem={C.deep} />
    </svg>
  );
}

export function BeachScene({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice" className={className}>
      <path d="M0 0h900v260H0z" fill={C.sky} />
      <circle cx="196" cy="120" r="54" fill={C.sun} />
      <path d={treeline(900, 206, 56, 24, 9, 260)} fill={C.mid} />
      <path d="M0 222h900v200H0z" fill={C.water} />
      <path d="M0 280h900v140H0z" fill={C.waterDeep} opacity=".55" />
      {ripples([[90, 262, 110], [420, 250, 90], [640, 286, 130], [230, 312, 120], [500, 326, 100]], C.cream)}
      <path d="M0 400c150-46 320-40 470-14 160 28 300 22 430-30v204H0z" fill={C.cream} />
      <path d="M0 418c150-46 320-40 470-14 160 28 300 22 430-30v186H0z" fill={C.sand} />
      <ellipse cx="560" cy="486" rx="210" ry="20" fill={C.sandDeep} opacity=".7" />
      <path d="m392 470 186-18 60 34-196 22z" fill={C.clay} />
      <path d="m424 467 22-2 58 34-22 3zM500 460l22-2 58 33-22 3z" fill={C.wall} />
      <path d="m672 496-44-306 8-1 46 306z" fill={C.oak} />
      <clipPath id="lac-parasol"><path d="M452 232C480 130 570 84 650 92c84 6 152 62 168 124-60-18-112-20-182-10-74 8-128 16-184 26z" /></clipPath>
      <path d="M452 232C480 130 570 84 650 92c84 6 152 62 168 124-60-18-112-20-182-10-74 8-128 16-184 26z" fill={C.clay} />
      <path d="M518 240C530 150 580 102 640 90c-34 32-54 76-58 150zM708 240c0-64-20-116-58-150 58 12 98 56 112 150z" fill={C.wall} clipPath="url(#lac-parasol)" />
      <path d="M262 468h60l-8 46h-44z" fill={C.ember} />
      <path d="M264 468c6-34 50-34 56 0" fill="none" stroke={C.clayDeep} strokeWidth="4" />
      <path d="M186 514c10-34 28-52 46-52s34 20 42 52z" fill={C.sandDeep} />
      <circle cx="780" cy="470" r="24" fill={C.wall} />
      <path d="M757 463c14 8 32 8 46 0M780 446c-9 14-9 34 0 48" fill="none" stroke={C.clay} strokeWidth="5" />
      <Reeds x={0} y={570} width={120} height={150} count={10} seed={6} />
    </svg>
  );
}

export function BikeScene({ className }: ArtProps) {
  const wheel = (cx: number) => (
    <g>
      <circle cx={cx} cy="410" r="72" fill="none" stroke={C.dark} strokeWidth="9" />
      <circle cx={cx} cy="410" r="60" fill="none" stroke={C.sandDeep} strokeWidth="3" />
      {[0, 30, 60, 90, 120, 150].map((a) => <path key={a} d="M-64 0H64" transform={`translate(${cx} 410) rotate(${a})`} stroke={C.oak} strokeWidth="1.5" />)}
      <circle cx={cx} cy="410" r="8" fill={C.dark} />
    </g>
  );
  return (
    <svg {...frame} viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice" className={className}>
      <path d="M0 0h900v300H0z" fill={C.cream} />
      <circle cx="690" cy="126" r="50" fill={C.glow} />
      <path d={treeline(900, 250, 60, 26, 14, 300)} fill={C.far} />
      <path d="M0 262h900v90H0z" fill={C.water} />
      {ripples([[470, 290, 100], [660, 310, 120], [560, 330, 80]], C.cream)}
      <path d="M0 250c130-6 250 20 350 66 90 40 260 46 550 20v224H0z" fill={C.mid} />
      <path d="M0 312c150 4 240 46 330 92 110 54 320 66 570 46v110H0z" fill={C.leaf} />
      <path d="M0 372c120 12 210 46 320 70 170 36 380 34 580 14v60c-230 22-450 22-620-14C170 478 90 452 0 440z" fill={C.sand} />
      <Tree x={92} y={300} s={1.25} />
      <Tree x={214} y={318} s={0.9} fill={C.forest} light={C.leaf} />
      <ellipse cx="560" cy="484" rx="220" ry="11" fill={C.dark} opacity=".18" />
      {wheel(446)}
      {wheel(680)}
      <g fill="none" stroke={C.clay} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <path d="M446 410 514 300 640 296 560 412H446M514 300l46 112" />
        <path d="M632 268 680 410" />
      </g>
      <g fill="none" stroke={C.dark} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M514 300 502 266M632 268l-6-20h-34q-16 0-12 16" />
        <path d="M560 412l22 34M572 448h22" strokeWidth="7" />
      </g>
      <path d="M466 262c12-10 44-10 66-4 4 8-6 12-18 12-18 0-44 4-48-8z" fill={C.bark} />
      <path d="M636 262h78l-10 54h-58z" fill={C.sandDeep} />
      <path d="M636 262h78M641 280h70M645 298h62M660 262l4 54M690 262l-4 54" stroke={C.oak} strokeWidth="3.5" fill="none" />
      <path d="M648 262c-4-18 8-28 18-20 4-14 22-12 22 2 12-6 22 6 16 18z" fill={C.forest} />
      <circle cx="664" cy="248" r="7" fill={C.wall} /><circle cx="690" cy="250" r="7" fill={C.sun} />
      <circle cx="560" cy="412" r="15" fill={C.dark} />
      <Reeds x={790} y={570} width={120} height={210} count={11} seed={3} />
    </svg>
  );
}

/** Grues au crépuscule. Fond transparent : la section porte le dégradé. */
export function CraneScene({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 1600 600" preserveAspectRatio="xMaxYMax slice" className={className}>
      <circle cx="1216" cy="336" r="120" fill="#fbe0a4" opacity=".9" />
      <path d={treeline(1600, 440, 64, 24, 17, 480)} fill={C.clayDeep} opacity=".55" />
      <path d="M0 452h1600v148H0z" fill="#e6a35c" />
      <g fill="#fbe0a4" opacity=".85">
        <rect x="1120" y="468" width="190" height="7" rx="3.5" />
        <rect x="1150" y="488" width="140" height="7" rx="3.5" />
        <rect x="1106" y="512" width="170" height="8" rx="4" />
        <rect x="1166" y="540" width="110" height="8" rx="4" />
      </g>
      <FlyingCrane x={1330} y={170} s={1.5} />
      <FlyingCrane x={1150} y={120} s={1.1} down />
      <FlyingCrane x={1130} y={238} s={1.05} />
      <FlyingCrane x={1010} y={82} s={0.8} />
      <FlyingCrane x={980} y={280} s={0.75} down />
      <FlyingCrane x={892} y={52} s={0.6} down />
      <FlyingCrane x={1470} y={84} s={0.8} down />
      <StandingCrane x={980} y={530} s={1.05} />
      <StandingCrane x={1096} y={560} s={1.25} feeding />
      <StandingCrane x={1376} y={548} s={1.35} flip />
      <StandingCrane x={1290} y={506} s={0.8} flip feeding />
      <path d="M1600 560c-70-12-140-4-200 14-60 16-110 20-160 26h360z" fill={C.dark} />
      <Reeds x={1440} y={606} width={170} height={210} count={15} seed={8} stem={C.dark} head={C.dark} />
    </svg>
  );
}

export function ForestScene({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 700 520" preserveAspectRatio="xMidYMax slice" className={className}>
      <path d="M0 0h700v520H0z" fill="#dfe0b4" />
      <circle cx="420" cy="180" r="130" fill={C.cream} opacity=".75" />
      <path d={treeline(700, 250, 90, 60, 4, 400)} fill={C.far} />
      <g opacity=".9">
        {[60, 138, 250, 338, 470, 560, 650].map((x, i) => <Pine key={x} x={x} y={372} s={1.25 + noise(i) * 0.5} fill={i % 2 ? C.mid : "#7c8a56"} />)}
      </g>
      <path d="M0 360c180-28 420-26 700 6v154H0z" fill={C.leaf} />
      <path d="M318 520c4-58 74-76 66-112-6-24-50-26-44-46l22-2c0 16 58 18 72 46 18 38-18 66-10 114z" fill={C.sand} />
      <Tree x={110} y={452} s={2.1} fill={C.forest} light={C.leaf} />
      <Tree x={604} y={440} s={1.9} fill="#b98a3c" light="#d6a954" />
      <Pine x={508} y={424} s={1.5} fill={C.deep} />
      <Pine x={236} y={412} s={1.2} fill={C.deep} />
      <path d="M0 470c90-20 190-12 270 50H0zM700 462c-90-14-170 6-216 58h216z" fill={C.forest} />
      <g stroke={C.mid} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M44 506c0-22 6-34 18-44M44 506c-2-20-10-30-22-38M44 506V456M636 504c0-20 8-32 20-40M636 504c-2-18-10-30-22-36M636 504v-46" />
      </g>
    </svg>
  );
}

export function SailingScene({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 980 520" preserveAspectRatio="xMidYMid slice" className={className}>
      <path d="M0 0h980v300H0z" fill={C.sky} />
      <path d="M90 92c10-24 44-26 56-8 18-10 42 0 42 18H74c0-6 8-12 16-10zM690 70c12-22 46-22 56-4 20-8 40 2 40 18H676c-2-8 4-14 14-14z" fill={C.cream} />
      <path d={treeline(980, 242, 66, 22, 23, 300)} fill={C.far} />
      <path d={treeline(360, 254, 60, 34, 2, 300)} fill={C.mid} />
      <path d="M0 264h980v256H0z" fill={C.water} />
      <path d="M0 372c160-18 300 16 470 2 190-16 330-20 510 4v142H0z" fill={C.waterDeep} />
      {ripples([[80, 306, 120], [620, 300, 110], [810, 330, 120], [120, 410, 130], [700, 440, 140], [420, 470, 120], [40, 480, 110]], C.cream)}
      <Sail x={240} y={304} s={0.5} hull={C.clay} main={C.wall} jib={C.wall} />
      <Sail x={508} y={396} s={1.55} hull={C.oak} main={C.wall} jib={C.clay} />
      <path d="M700 396c40 12 160 12 206 0-8 24-40 32-104 32s-94-8-102-32z" fill={C.clay} />
      <path d="M792 398c-6-34 2-52 18-54 16 2 22 22 18 54z" fill={C.forest} />
      <circle cx="811" cy="328" r="14" fill={C.oak} />
      <path d="M752 438 874 338" stroke={C.bark} strokeWidth="6" strokeLinecap="round" />
      <path d="m744 450 4-22 16 14zM882 326l-4 22-16-14z" fill={C.sandDeep} stroke={C.bark} strokeWidth="2" />
    </svg>
  );
}

/** Maison ou église à pans de bois : les murs clairs, les poutres, le toit. */
function Timbers({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={C.oak} strokeWidth="8" strokeLinejoin="round" />;
}

/** Village champenois. Fond transparent : le sol dépasse du cadre et continue jusqu'aux bords de l'écran. */
export function VillageScene({ className }: ArtProps) {
  return (
    <svg {...frame} viewBox="0 0 1000 480" preserveAspectRatio="xMidYMax meet" overflow="visible" className={className}>
      <circle cx="672" cy="112" r="50" fill={C.glow} />
      <path d="M-2400 480v-52C-1500 420-700 440-200 412 0 400 250 320 470 366s360 30 530-16c300-70 900 60 2400 78v52z" fill={C.far} opacity=".6" />
      <Tree x={70} y={430} s={1.35} />
      <Tree x={944} y={430} s={1.5} fill="#b98a3c" light="#d6a954" />

      {/* Église */}
      <path d="M392 428V270h236v158z" fill={C.wall} />
      <path d="M372 276 424 186h186l40 90z" fill={C.clay} />
      <path d="M300 428V232h104v196z" fill={C.wall} />
      <path d="M286 238 352 34l66 204z" fill={C.clayDeep} />
      <path d="M350 36V8M341 17h18" stroke={C.dark} strokeWidth="4" />
      <Timbers d="M304 428V242h96v186M304 300h96M304 364h96M304 300l48-58 48 58M304 428l48-64 48 64M404 280v148M480 280v148M552 280v148M624 280v148M404 344h220M404 344l76-64M552 344l72-64M404 428l76-84M552 428l72-84M404 424h220" />
      <path d="M334 428v-36q18-24 36 0v36z" fill={C.bark} />
      <path d="M338 344v-20q14-18 28 0v20zM504 330v-26q12-16 24 0v26z" fill={C.dark} />

      {/* Maison */}
      <path d="M690 428V290h190v138z" fill={C.wall} />
      <path d="M690 290 785 196l95 94z" fill={C.wall} />
      <path d="M666 302 785 178l119 124-12 12L785 204 678 314z" fill={C.clay} />
      <path d="M832 214v-40h26v66z" fill={C.clayDeep} />
      <Timbers d="M694 428V296h182v132M694 296l91-92 91 92M785 208v88M740 296v132M830 296v132M694 360h46M830 360h46M694 428l46-68M876 428l-46-68M694 296l46 64M876 296l-46 64M734 252h102" />
      <path d="M764 428v-82h42v82z" fill={C.forest} />
      <path d="M770 280v-22h30v22z" fill={C.dark} />

      {/* Petite grange */}
      <path d="M150 428V338h124v90z" fill={C.wall} />
      <path d="M134 344 170 278h90l30 66z" fill={C.clayDeep} />
      <Timbers d="M154 428v-84h116v84M212 344v84M154 344l58 84M270 344l-58 84" />
      <path d="M-2400 424h5800v58h-5800z" fill={C.leaf} />
      <path d="M330 480c6-26 14-40 20-52h24c14 16 60 20 130 20 110 0 190-8 250-20h60c-30 30-120 52-220 52z" fill={C.sand} />
    </svg>
  );
}
