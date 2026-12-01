import type { StyleDef } from "./studio-styles";

// 30 cover looks with depth: stars, taped polaroids, satin bows, torn paper, hearts, flowers, film strips and more.
// Every colour is a pink or a cream so the client's colour takes over when it is drawn. The words come later, in the floating box.

let n = 0;
const uid = (p: string) => `${p}${++n}`;
const PINKS = ["#fde3ec", "#f4a9c2", "#d6577f", "#8c2f55"];
const photo = (s: string, pos = "50% 20%") => `<div class="abs" style="background-image:var(--ph);background-size:cover;background-position:${pos};${s}"></div>`;
const wash = (o = 0.55) => `<div class="abs" style="inset:0;background:var(--blush);opacity:${o}"></div>`;
const full = (o = 0.55) => photo("inset:0") + wash(o);
const paper = `<div class="abs" style="inset:0;background:linear-gradient(160deg,var(--cream),var(--blush))"></div><div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 25%,rgba(255,255,255,.7),rgba(255,255,255,0) 70%)"></div>`;
const shadow = (a = 0.4, b = 40) => `0 ${b}px ${b * 1.6}px rgba(40,10,25,${a}),0 ${b / 4}px ${b / 2}px rgba(40,10,25,${a * 0.7})`;

const grad = (id: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${PINKS[0]}"/><stop offset=".42" stop-color="${PINKS[1]}"/><stop offset=".78" stop-color="${PINKS[2]}"/><stop offset="1" stop-color="${PINKS[3]}"/></linearGradient>`;
const STAR_PTS = "50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37";
const HEART_D = "M50 90 C8 60 4 28 26 17 C40 10 50 22 50 31 C50 22 60 10 74 17 C96 28 92 60 50 90Z";

const star = (x: number, y: number, s: number, rot = 0) => {
  const g = uid("sg");
  return `<svg class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${rot}deg);filter:drop-shadow(0 ${s * 0.07}px ${s * 0.09}px rgba(40,10,25,.5))" viewBox="0 0 100 100"><defs>${grad(g)}</defs><polygon points="${STAR_PTS}" fill="url(#${g})" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linejoin="round"/><polygon points="50,4 62,37 50,52 38,37" fill="rgba(255,255,255,.5)"/><polygon points="50,73 80,93 69,59 50,52" fill="rgba(60,10,30,.22)"/></svg>`;
};
const heart = (x: number, y: number, s: number, rot = 0) => {
  const g = uid("hg");
  return `<svg class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${rot}deg);filter:drop-shadow(0 ${s * 0.07}px ${s * 0.09}px rgba(40,10,25,.5))" viewBox="0 0 100 100"><defs>${grad(g)}<radialGradient id="${g}h" cx=".3" cy=".25" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path d="${HEART_D}" fill="url(#${g})"/><path d="${HEART_D}" fill="url(#${g}h)"/></svg>`;
};
const bow = (x: number, y: number, s: number, rot = 0) => {
  const g = uid("bg");
  const loop = `M50 52 C34 14 4 18 6 46 C8 74 36 72 50 52Z`;
  return `<svg class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s * 0.9}px;transform:rotate(${rot}deg);filter:drop-shadow(0 ${s * 0.05}px ${s * 0.07}px rgba(40,10,25,.5))" viewBox="0 0 100 90"><defs>${grad(g)}</defs>
<path d="M50 52 L30 88 L44 80 L50 92Z" fill="url(#${g})"/><path d="M50 52 L70 88 L56 80 L50 92Z" fill="url(#${g})" opacity=".85"/>
<path d="${loop}" fill="url(#${g})"/><path d="${loop}" transform="translate(100 0) scale(-1 1)" fill="url(#${g})"/>
<path d="M44 48 C30 28 16 28 14 44" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2.4" stroke-linecap="round"/><path d="M56 48 C70 28 84 28 86 44" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="50" cy="52" rx="9" ry="10" fill="url(#${g})" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/></svg>`;
};
const flower = (x: number, y: number, s: number, rot = 0) => {
  const g = uid("fg");
  const petals = Array.from({ length: 8 }, (_, i) => `<ellipse cx="50" cy="22" rx="11" ry="21" transform="rotate(${i * 45} 50 50)" fill="url(#${g})" stroke="rgba(255,255,255,.55)" stroke-width="1"/>`).join("");
  return `<svg class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${rot}deg);filter:drop-shadow(0 ${s * 0.06}px ${s * 0.08}px rgba(40,10,25,.45))" viewBox="0 0 100 100"><defs>${grad(g)}<radialGradient id="${g}c" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#d9a24a"/></radialGradient></defs>${petals}<circle cx="50" cy="50" r="12" fill="url(#${g}c)" stroke="rgba(255,255,255,.6)" stroke-width="1.2"/></svg>`;
};
const sparkle = (x: number, y: number, s: number) => `<svg class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;filter:drop-shadow(0 0 ${s * 0.18}px rgba(255,255,255,.9))" viewBox="0 0 100 100"><path d="M50 0 C54 36 64 46 100 50 C64 54 54 64 50 100 C46 64 36 54 0 50 C36 46 46 36 50 0Z" fill="#fff"/></svg>`;
const bubble = (x: number, y: number, s: number) => `<div class="abs" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0,${PINKS[0]} 18%,${PINKS[1]} 55%,${PINKS[3]} 100%);box-shadow:${shadow(0.35, s / 8)},inset -${s / 12}px -${s / 12}px ${s / 6}px rgba(80,10,40,.3)"></div>`;
const tape = (x: number, y: number, rot: number, w = 190) => `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:58px;transform:rotate(${rot}deg);background:linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,230,238,.55));box-shadow:0 4px 10px rgba(60,20,40,.25);clip-path:polygon(0 8%,4% 0,8% 8%,12% 0,16% 8%,20% 0,24% 8%,28% 0,32% 8%,36% 0,40% 8%,44% 0,48% 8%,52% 0,56% 8%,60% 0,64% 8%,68% 0,72% 8%,76% 0,80% 8%,84% 0,88% 8%,92% 0,96% 8%,100% 0,100% 92%,96% 100%,92% 92%,88% 100%,84% 92%,80% 100%,76% 92%,72% 100%,68% 92%,64% 100%,60% 92%,56% 100%,52% 92%,48% 100%,44% 92%,40% 100%,36% 92%,32% 100%,28% 92%,24% 100%,20% 92%,16% 100%,12% 92%,8% 100%,4% 92%,0 100%)"></div>`;
const polaroid = (x: number, y: number, w: number, rot: number, pos = "50% 20%", taped = true) => {
  const h = w * 1.22;
  return `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);background:#fffdfb;box-shadow:${shadow(0.38, 26)},inset 0 0 0 2px rgba(0,0,0,.04)">${photo(`left:${w * 0.06}px;top:${w * 0.06}px;right:${w * 0.06}px;bottom:${w * 0.26}px;box-shadow:inset 0 0 14px rgba(0,0,0,.25)`, pos)}</div>${taped ? tape(x + w / 2 - 95 + Math.sin((rot * Math.PI) / 180) * 10, y - 22, rot * 0.6 + 2) : ""}`;
};
const TORN = "polygon(0 4%,5% 1%,10% 5%,16% 2%,22% 6%,28% 1%,35% 5%,42% 2%,50% 6%,58% 1%,64% 5%,72% 2%,80% 6%,88% 1%,94% 5%,100% 2%,100% 96%,95% 99%,89% 95%,82% 99%,74% 94%,66% 99%,58% 95%,50% 99%,42% 94%,34% 99%,26% 95%,18% 99%,10% 94%,4% 99%,0 95%)";
const clipDef = (id: string, d: string) => `<svg width="0" height="0" class="abs"><defs><clipPath id="${id}" clipPathUnits="objectBoundingBox"><path transform="scale(0.01)" d="${d}"/></clipPath></defs></svg>`;
const shaped = (x: number, y: number, w: number, d: string, rot = 0) => {
  const id = uid("cp");
  return `${clipDef(id, d)}<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${w}px;transform:rotate(${rot}deg);filter:drop-shadow(0 30px 34px rgba(40,10,25,.45))"><div class="abs" style="inset:0;background:var(--m);clip-path:url(#${id})"></div><div class="abs" style="inset:${w * 0.035}px;clip-path:url(#${id});background:#fffdfb"></div><div class="abs" style="inset:${w * 0.06}px;clip-path:url(#${id});background-image:var(--ph);background-size:cover;background-position:50% 25%"></div></div>`;
};
const STAR_D = "M50 4 L62 37 L97 38 L69 59 L80 93 L50 73 L20 93 L31 59 L3 38 L38 37Z";
const filmStrip = (css: string, frames: number, vertical: boolean) => {
  const holes = `repeating-linear-gradient(${vertical ? "180deg" : "90deg"},transparent 0 26px,#f7ecef 26px 52px)`;
  const f = Array.from({ length: frames }, (_, i) => `<div style="flex:1;margin:${vertical ? "14px 52px" : "52px 14px"};background-image:var(--ph);background-size:cover;background-position:${30 + i * 20}% ${15 + i * 10}%;box-shadow:inset 0 0 12px rgba(0,0,0,.5)"></div>`).join("");
  return `<div class="abs" style="${css};background:#241017;box-shadow:${shadow(0.45, 30)};display:flex;flex-direction:${vertical ? "column" : "row"}"><div class="abs" style="${vertical ? "left:12px;top:0;bottom:0;width:26px" : "top:12px;left:0;right:0;height:26px"};background:${holes};opacity:.9;border-radius:6px"></div><div class="abs" style="${vertical ? "right:12px;top:0;bottom:0;width:26px" : "bottom:12px;left:0;right:0;height:26px"};background:${holes};opacity:.9;border-radius:6px"></div>${f}</div>`;
};
const ribbonX = (o = 1) => `<div class="abs" style="left:0;right:0;top:620px;height:110px;background:linear-gradient(180deg,${PINKS[1]},${PINKS[2]} 55%,${PINKS[3]});box-shadow:${shadow(0.35, 14)},inset 0 4px 6px rgba(255,255,255,.5);opacity:${o}"></div><div class="abs" style="top:0;bottom:0;left:485px;width:110px;background:linear-gradient(90deg,${PINKS[1]},${PINKS[2]} 55%,${PINKS[3]});box-shadow:${shadow(0.35, 14)},inset 4px 0 6px rgba(255,255,255,.5);opacity:${o}"></div>`;

type Look = { name: string; html: string; box?: "bottom" | "top" | "centre" };
const L: Look[] = [];
const add = (name: string, html: string, box?: Look["box"]) => L.push({ name, html, box });

// Stars
add("Gold star cluster", full(0.5) + star(60, 60, 300, -12) + star(760, 120, 200, 14) + star(820, 820, 260, 8) + star(40, 900, 170, -20), "bottom");
add("Star window", paper + shaped(110, 90, 860, STAR_D, 0), "bottom");
add("Star scatter", full(0.5) + [[90, 80, 90, 10], [800, 70, 120, -15], [440, 30, 70, 5], [940, 420, 90, 20], [30, 480, 110, -8], [880, 900, 100, 12], [60, 960, 80, -18], [500, 1180, 90, 8]].map(([x, y, s, r]) => star(x, y, s, r)).join(""), "bottom");
add("Starburst", `<div class="abs" style="inset:0;background:repeating-conic-gradient(from 0deg at 50% 38%,var(--blush) 0 8deg,var(--cream) 8deg 16deg)"></div>` + `<div class="abs" style="left:190px;top:100px;width:700px;height:700px;border-radius:50%;background:var(--m);box-shadow:${shadow(0.45, 34)}"></div>` + photo("left:208px;top:118px;width:664px;height:664px;border-radius:50%;box-shadow:inset 0 0 30px rgba(0,0,0,.3)") + star(720, 60, 200, 14) + star(120, 640, 160, -14), "bottom");
add("Night sparkle", `<div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 30%,#4a1a33,#1d0812 75%)"></div>` + photo("left:160px;top:130px;width:760px;height:900px;border-radius:380px 380px 20px 20px;box-shadow:0 0 70px rgba(255,160,200,.5),inset 0 0 40px rgba(0,0,0,.4)") + [[80, 90, 110], [850, 160, 150], [60, 700, 90], [900, 780, 120], [820, 1020, 80], [300, 60, 70]].map(([x, y, s]) => sparkle(x, y, s)).join(""), "bottom");
// Polaroids
add("Taped polaroid", paper + polaroid(190, 140, 700, -4), "bottom");
add("Two polaroids", paper + polaroid(60, 120, 560, -7, "30% 20%") + polaroid(450, 330, 560, 6, "70% 25%"), "bottom");
add("Polaroid wall", paper + polaroid(40, 100, 440, -6, "20% 20%") + polaroid(570, 70, 440, 5, "80% 20%") + polaroid(300, 440, 480, -2, "50% 15%"), "bottom");
add("Pegged polaroid", paper + `<div class="abs" style="left:0;right:0;top:110px;height:6px;background:#8c2f55;box-shadow:0 8px 10px rgba(40,10,25,.3)"></div>` + polaroid(210, 150, 660, 3, "50% 20%", false) + `<div class="abs" style="left:500px;top:112px;width:34px;height:110px;background:linear-gradient(90deg,#f4a9c2,#d6577f);border-radius:6px;box-shadow:0 8px 14px rgba(40,10,25,.4)"></div>`, "bottom");
add("Photo booth strip", paper + `<div class="abs" style="left:300px;top:60px;width:480px;height:1000px;transform:rotate(-4deg);background:#fffdfb;box-shadow:${shadow(0.4, 30)}">${[0, 1, 2].map((i) => photo(`left:30px;right:30px;top:${30 + i * 320}px;height:300px;box-shadow:inset 0 0 12px rgba(0,0,0,.3)`, `50% ${10 + i * 14}%`)).join("")}</div>` + tape(420, 40, -4), "bottom");
// Bows
add("Big satin bow", full(0.5) + bow(190, 20, 700, 0), "bottom");
add("Bow arch", paper + photo("left:150px;top:230px;width:780px;height:900px;border-radius:390px 390px 24px 24px;box-shadow:" + shadow(0.45, 34) + ",inset 0 0 40px rgba(0,0,0,.25)") + bow(340, 80, 400, 0), "bottom");
add("Gift ribbon", full(0.42) + ribbonX(0.96) + bow(340, 450, 400, 0), "top");
add("Bow border", paper + photo("left:150px;top:150px;width:780px;height:1000px;border:18px solid #fffdfb;box-shadow:" + shadow(0.45, 30)) + [[60, 60], [440, 40], [830, 60], [60, 1180], [440, 1190], [830, 1180]].map(([x, y]) => bow(x, y, 190, 0)).join(""), "bottom");
// Torn paper
add("Torn paper edge", paper + photo("left:0;top:0;right:0;height:880px;clip-path:" + "polygon(0 0,100% 0,100% 92%,94% 96%,88% 91%,80% 97%,72% 92%,64% 97%,56% 92%,48% 98%,40% 93%,32% 97%,24% 92%,16% 98%,8% 93%,0 97%)") + `<div class="abs" style="left:0;right:0;top:840px;height:50px;background:linear-gradient(180deg,rgba(40,10,25,.25),transparent)"></div>`, "bottom");
add("Torn scraps", paper + [[60, 80, 700, 380, -5], [330, 330, 700, 420, 4], [90, 700, 760, 400, -3]].map(([x, y, w, h, r]) => `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${r}deg);filter:drop-shadow(0 16px 20px rgba(40,10,25,.4))"><div class="abs" style="inset:0;clip-path:${TORN};background-image:var(--ph);background-size:cover;background-position:50% ${12 + r}%"></div></div>`).join(""), "bottom");
add("Taped torn photo", paper + `<div class="abs" style="left:110px;top:130px;width:860px;height:1000px;transform:rotate(-3deg);filter:drop-shadow(0 26px 30px rgba(40,10,25,.45))"><div class="abs" style="inset:0;clip-path:${TORN};background:#fffdfb"></div><div class="abs" style="inset:34px;clip-path:${TORN};background-image:var(--ph);background-size:cover;background-position:50% 22%"></div></div>` + tape(130, 130, -38) + tape(790, 1070, -38), "bottom");
add("Ripped window", `<div class="abs" style="inset:0;background:var(--blush)"></div>` + photo("inset:0;opacity:.35") + `<div class="abs" style="left:90px;top:110px;width:900px;height:980px;filter:drop-shadow(0 24px 28px rgba(40,10,25,.5))"><div class="abs" style="inset:0;clip-path:${TORN};background-image:var(--ph);background-size:cover;background-position:50% 20%"></div></div>`, "bottom");
// Hearts
add("Glossy hearts", full(0.5) + [[70, 80, 240, -14], [760, 60, 200, 12], [820, 760, 260, 10], [40, 860, 190, -10], [450, 1130, 150, 6]].map(([x, y, s, r]) => heart(x, y, s, r)).join(""), "bottom");
add("Heart window", paper + shaped(110, 110, 860, HEART_D, 0), "bottom");
add("Heart balloons", full(0.5) + [[40, 40, 260, -12], [800, 80, 230, 10]].map(([x, y, s, r]) => heart(x, y, s, r)).join("") + `<div class="abs" style="left:165px;top:300px;width:3px;height:500px;background:rgba(255,255,255,.8);transform:rotate(4deg)"></div><div class="abs" style="left:910px;top:300px;width:3px;height:500px;background:rgba(255,255,255,.8);transform:rotate(-4deg)"></div>`, "bottom");
// Flowers
add("Flower corners", full(0.5) + flower(-60, -60, 400, 10) + flower(720, -40, 340, -14) + flower(-40, 1000, 380, 20) + flower(760, 1060, 360, 5), "centre");
add("Flower wreath", paper + photo("left:210px;top:190px;width:660px;height:660px;border-radius:50%;box-shadow:" + shadow(0.4, 30)) + Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return flower(540 + Math.cos(a) * 360 - 80, 520 + Math.sin(a) * 360 - 80, 160, i * 30); }).join(""), "bottom");
add("Daisy polaroid", paper + polaroid(210, 190, 660, 3, "50% 20%") + flower(90, 100, 230, 0) + flower(780, 160, 200, 20) + flower(760, 900, 260, -10), "bottom");
// Film
add("Film strip tall", full(0.55) + filmStrip("left:300px;top:0;width:480px;height:1350px", 3, true), "bottom");
add("Film strip wide", paper + filmStrip("left:0;top:300px;width:1080px;height:560px", 3, false), "bottom");
// More depth
add("Fanned cards", paper + [[-14, 80, 300], [0, 110, 330], [13, 80, 360]].map(([r, , x], i) => `<div class="abs" style="left:${x - 150 + i * 30}px;top:${150 + i * 10}px;width:560px;height:760px;transform:rotate(${r}deg);background:#fffdfb;box-shadow:${shadow(0.4, 24)}">${photo(`inset:22px;box-shadow:inset 0 0 14px rgba(0,0,0,.3)`, `${30 + i * 20}% ${15 + i * 8}%`)}</div>`).join(""), "bottom");
add("Pearl bubbles", full(0.5) + [[60, 70, 190], [820, 110, 150], [900, 640, 120], [40, 760, 140], [800, 900, 210], [430, 1100, 110], [180, 1000, 90]].map(([x, y, s]) => bubble(x, y, s)).join(""), "bottom");
add("Sticker peel", paper + `<div class="abs" style="left:150px;top:150px;width:780px;height:980px;transform:rotate(-3deg);border-radius:46px;background:#fffdfb;box-shadow:${shadow(0.42, 30)}">${photo("inset:26px;border-radius:30px;box-shadow:inset 0 0 18px rgba(0,0,0,.25)")}<div class="abs" style="right:0;bottom:0;width:180px;height:180px;border-radius:0 0 46px 0;background:linear-gradient(315deg,rgba(255,255,255,0) 50%,#f6e9ee 50%,#fff 60%);box-shadow:-10px -10px 18px rgba(40,10,25,.25)"></div></div>`, "bottom");
add("Stepped arch", `<div class="abs" style="inset:0;background:var(--blush)"></div>` + [0, 1, 2].map((i) => `<div class="abs" style="left:${90 + i * 40}px;top:${110 + i * 50}px;width:${900 - i * 80}px;height:${1050 - i * 60}px;border-radius:${450 - i * 40}px ${450 - i * 40}px 20px 20px;background:${[PINKS[2], PINKS[1], PINKS[0]][i]};box-shadow:${shadow(0.4, 20)}"></div>`).join("") + photo("left:210px;top:260px;width:660px;height:900px;border-radius:330px 330px 14px 14px;box-shadow:inset 0 0 40px rgba(0,0,0,.25)"), "bottom");

export const COVERS_3D: StyleDef[] = L.map((l, i) => ({
  id: `C3-${String(i + 1).padStart(2, "0")}`, set: "3D covers", name: l.name, mode: "hook", bg: null, html: l.html, boxMode: l.box,
}));
