import { pixelText, textWidth, sprite, rect, escapeXml, truncate, displayWidth, hash, random } from "./font.mjs";
import { LAND, project } from "./worldmap.mjs";

const WIDTH = 320;
const HEIGHT = 150;
const GLASS = { left: 17, top: 27, width: 68, height: 52 };
const POSTER = { left: 244, top: 10 };
const SCREEN = { left: 127, top: 39, width: 86, height: 40 };
const LINE_HEIGHT = 6;
const VISIBLE_LINES = 5;
const FONT_SIZE = 4.2;
const CHAR_WIDTH = FONT_SIZE * 0.6;
const LINE_CHARS = 32;

function skyBands({ kind, isDay, twilight }) {
  const calm = kind === "clear" || kind === "partly";
  if (calm && twilight) return ["#2f3b82", "#8a56a0", "#e2718a", "#f8b26a"];
  if (!isDay) return calm ? ["#070b1c", "#0c1432", "#131d48", "#1c295c"] : ["#090c15", "#0f131e", "#161b28", "#1d2332"];
  if (calm) return ["#3f9bea", "#62b0f2", "#88c6f7", "#b2dcfb"];
  if (kind === "cloudy") return ["#7b8fa5", "#8fa1b5", "#a5b4c5", "#bcc7d4"];
  if (kind === "fog") return ["#98a3ab", "#a8b1b8", "#b8c0c6", "#c8ced3"];
  if (kind === "snow") return ["#9badc0", "#afbdcd", "#c4cfdb", "#d9e1e9"];
  return ["#48566a", "#57657a", "#677489", "#788497"];
}

function skyline(city, isDay) {
  const next = random(hash(city.name));
  const floor = GLASS.top + GLASS.height;
  let out = "";
  const layers = isDay
    ? [{ fill: "#6d8fb8", minimum: 14, spread: 14 }, { fill: "#2c3b58", minimum: 6, spread: 12 }]
    : [{ fill: "#131b33", minimum: 14, spread: 14 }, { fill: "#080c18", minimum: 6, spread: 12 }];
  layers.forEach((layer, layerIndex) => {
    let left = GLASS.left - Math.floor(next() * 4);
    while (left < GLASS.left + GLASS.width) {
      const width = 5 + Math.floor(next() * 6);
      const height = layer.minimum + Math.floor(next() * layer.spread);
      out += rect(left, floor - height, width, height, layer.fill);
      if (next() > 0.7) out += rect(left + Math.floor(width / 2), floor - height - 3, 1, 3, layer.fill);
      if (layerIndex === 1) {
        for (let row = floor - height + 2; row < floor - 1; row += 3) {
          for (let column = left + 1; column < left + width - 1; column += 2) {
            const lit = next() < (isDay ? 0.2 : 0.42);
            if (lit) out += rect(column, row, 1, 1, isDay ? "#8fb4dc" : "#ffd866", isDay ? 'opacity=".55"' : "");
          }
        }
      }
      left += width + (next() > 0.6 ? 1 : 0);
    }
  });
  return out;
}

function celestial({ isDay, progress, kind }) {
  if (["cloudy", "rain", "storm", "snow"].includes(kind)) return "";
  const left = Math.round(GLASS.left + 4 + progress * (GLASS.width - 17));
  const top = Math.round(GLASS.top + 4 + (1 - Math.sin(Math.PI * progress)) * 20);
  if (isDay) {
    const rows = ["..yyyy..", ".yyyyyy.", "yyyyyyyy", "yyyyyyyy", "yyyyyyyy", "yyyyyyyy", ".yyyyyy.", "..yyyy.."];
    return sprite(left, top, rows, { y: "#ffe066" });
  }
  const rows = ["..mmm..", ".mmm...", "mmm....", "mmm....", "mmm....", ".mmmm..", "..mmm.."];
  return sprite(left, top, rows, { m: "#f4f1de" });
}

function clouds({ kind, isDay }, city) {
  const counts = { clear: isDay ? 1 : 0, partly: 2, cloudy: 5, fog: 2, rain: 5, snow: 4, storm: 5 };
  const stormy = kind === "rain" || kind === "storm";
  const palette = !isDay
    ? { c: "#2a3350", s: "#222a44" }
    : stormy
      ? { c: "#8792a2", s: "#727d8e" }
      : kind === "cloudy" || kind === "snow" || kind === "fog"
        ? { c: "#dfe6ee", s: "#c3cdd8" }
        : { c: "#ffffff", s: "#dcebf8" };
  const shapes = [
    ["...cccc.....", ".cccccccc...", "cccccccccccc", ".ssssssssss."],
    ["..ccc...", ".cccccc.", "cccccccc", ".ssssss."],
    ["....ccccc.....", "..ccccccccc...", "cccccccccccccc", ".ssssssssssss."],
  ];
  const next = random(hash(city.name + kind));
  let out = "";
  for (let index = 0; index < (counts[kind] ?? 2); index++) {
    const shape = shapes[index % shapes.length];
    const left = GLASS.left - 4 + Math.floor(next() * (GLASS.width - 8));
    const top = GLASS.top + 2 + Math.floor(next() * 16);
    out += `<g class="${index % 2 ? "drift-back" : "drift"}">${sprite(left, top, shape, palette)}</g>`;
  }
  return out;
}

function precipitation({ kind, isDay }, city) {
  const next = random(hash(city.name) + 7);
  let out = "";
  if (kind === "rain" || kind === "storm") {
    let drops = "";
    for (let index = 0; index < 26; index++) {
      const left = GLASS.left + Math.floor(next() * GLASS.width);
      const top = GLASS.top + Math.floor(next() * GLASS.height);
      drops += rect(left, top, 1, 3, "#b9d4f2", 'opacity=".8"') + rect(left, top - GLASS.height, 1, 3, "#b9d4f2", 'opacity=".8"');
    }
    out += `<g class="rain">${drops}</g>`;
    if (kind === "storm") out += rect(GLASS.left, GLASS.top, GLASS.width, GLASS.height, "#ffffff", 'class="flash" opacity="0"');
  }
  if (kind === "snow") {
    let flakes = "";
    for (let index = 0; index < 24; index++) {
      const left = GLASS.left + Math.floor(next() * GLASS.width);
      const top = GLASS.top + Math.floor(next() * GLASS.height);
      flakes += rect(left, top, 1, 1, "#ffffff") + rect(left, top - GLASS.height, 1, 1, "#ffffff");
    }
    out += `<g class="snow">${flakes}</g>`;
  }
  if (kind === "fog") {
    for (let index = 0; index < 5; index++) {
      out += rect(GLASS.left - 6, GLASS.top + 8 + index * 9, GLASS.width + 12, 3, "#e8edf1", `opacity=".45" class="${index % 2 ? "drift-back" : "drift"}"`);
    }
  }
  if (!isDay && (kind === "clear" || kind === "partly")) {
    for (let index = 0; index < 16; index++) {
      const left = GLASS.left + 1 + Math.floor(next() * (GLASS.width - 2));
      const top = GLASS.top + 1 + Math.floor(next() * 26);
      out += rect(left, top, 1, 1, "#ffffff", `class="twinkle" style="animation-delay:${(next() * 3).toFixed(2)}s"`);
    }
  }
  return out;
}

function windowScene(city, weather) {
  const bands = skyBands(weather);
  const bandHeight = GLASS.height / bands.length;
  const sky = bands.map((fill, index) => rect(GLASS.left, GLASS.top + index * bandHeight, GLASS.width, bandHeight, fill)).join("");
  const label = (city.label ?? city.name).toUpperCase();
  const tag = weather.temperature === null ? label : `${label} ${weather.temperature}°C`;
  const tagWidth = textWidth(tag, { font: "tiny" });
  const tagLeft = Math.round(GLASS.left + GLASS.width / 2 - tagWidth / 2);
  return `
  <g>
    ${rect(tagLeft - 4, 10, tagWidth + 8, 9, "#0c0f17")}
    ${rect(tagLeft - 4, 10, tagWidth + 8, 1, "#2b3040")}
    ${pixelText(tag, tagLeft, 12, { font: "tiny", fill: "#ffd866" })}
    ${rect(GLASS.left - 3, GLASS.top - 3, GLASS.width + 6, GLASS.height + 6, "#4a3324")}
    ${rect(GLASS.left - 2, GLASS.top - 2, GLASS.width + 4, GLASS.height + 4, "#6b4a33")}
    ${rect(GLASS.left - 1, GLASS.top - 1, GLASS.width + 2, GLASS.height + 2, "#2a1c12")}
    <g clip-path="url(#glass)">
      ${sky}
      ${celestial(weather)}
      ${precipitation({ ...weather, kind: weather.kind === "fog" ? "none" : weather.kind }, city)}
      ${skyline(city, weather.isDay)}
      ${clouds(weather, city)}
      ${weather.kind === "fog" ? precipitation(weather, city) : ""}
    </g>
    ${rect(GLASS.left + GLASS.width / 2 - 1, GLASS.top, 2, GLASS.height, "#6b4a33")}
    ${rect(GLASS.left, GLASS.top + 22, GLASS.width, 2, "#6b4a33")}
    ${rect(GLASS.left - 6, GLASS.top + GLASS.height + 3, GLASS.width + 12, 3, "#7d573c")}
    ${rect(GLASS.left - 6, GLASS.top + GLASS.height + 6, GLASS.width + 12, 1, "#4a3324")}
  </g>`;
}

function poster() {
  return `
    ${rect(POSTER.left, POSTER.top, 64, 36, "#3a4158")}
    ${rect(POSTER.left + 1, POSTER.top + 1, 62, 34, "#0e1a2c")}
    ${sprite(POSTER.left + 2, POSTER.top + 3, LAND, { "#": "#2f7d5b" })}`;
}

function posterOverlay(cities) {
  const point = (city) => {
    const { column, row } = project(city.lat, city.lon);
    return { left: POSTER.left + 2 + column, top: POSTER.top + 3 + row };
  };
  const today = point(cities.today);
  let out = "";
  if (cities.previous) {
    const start = point(cities.previous);
    const lift = Math.max(POSTER.top + 3, Math.min(start.top, today.top) - 5);
    const wraps = Math.abs(start.left - today.left) > 30;
    const segments = wraps
      ? [
          `M${start.left + 0.5} ${start.top + 0.5}L${start.left > today.left ? POSTER.left + 62 : POSTER.left + 2} ${(start.top + today.top) / 2}`,
          `M${start.left > today.left ? POSTER.left + 2 : POSTER.left + 62} ${(start.top + today.top) / 2}L${today.left + 0.5} ${today.top + 0.5}`,
        ]
      : [`M${start.left + 0.5} ${start.top + 0.5}Q${(start.left + today.left) / 2 + 0.5} ${lift} ${today.left + 0.5} ${today.top + 0.5}`];
    out += segments.map((path) => `<path d="${path}" fill="none" stroke="#ffd866" stroke-width=".7" stroke-dasharray="1.5 1.5" class="dash" shape-rendering="auto"/>`).join("");
    out += rect(start.left, start.top, 1, 1, "#ffd866");
  }
  out += rect(today.left - 1, today.top - 1, 3, 3, "none", 'stroke="#ff5d5d" stroke-width=".6" class="ping"');
  out += rect(today.left, today.top, 1, 1, "#ff5d5d");
  if (cities.next) {
    out += pixelText(`NEXT: ${(cities.next.label ?? cities.next.name).toUpperCase()}`, POSTER.left + 1, POSTER.top + 39, { font: "tiny", fill: "#59628a" });
  }
  return out;
}

function clock({ hour, minute }) {
  const left = 218;
  const top = 10;
  const rows = [];
  for (let row = 0; row < 15; row++) {
    let line = "";
    for (let column = 0; column < 15; column++) {
      const distance = Math.hypot(column - 7, row - 7);
      line += distance > 7.4 ? "." : distance > 6.1 ? "f" : "b";
    }
    rows.push(line);
  }
  const centerX = left + 7.5;
  const centerY = top + 7.5;
  const hand = (angle, length, stroke, extra = "") => {
    const radians = ((angle - 90) * Math.PI) / 180;
    return `<line x1="${centerX}" y1="${centerY}" x2="${(centerX + Math.cos(radians) * length).toFixed(2)}" y2="${(centerY + Math.sin(radians) * length).toFixed(2)}" stroke="${stroke}" stroke-width="1" ${extra}/>`;
  };
  return `
    ${sprite(left, top, rows, { f: "#2b3040", b: "#f2e6c9" })}
    ${rect(left + 7, top + 2, 1, 1, "#2b3040")}${rect(left + 7, top + 12, 1, 1, "#2b3040")}${rect(left + 2, top + 7, 1, 1, "#2b3040")}${rect(left + 12, top + 7, 1, 1, "#2b3040")}
    ${hand(((hour % 12) + minute / 60) * 30, 3.2, "#1b1e2e")}
    ${hand(minute * 6, 5, "#1b1e2e")}
    <line x1="${centerX}" y1="${centerY}" x2="${centerX}" y2="${centerY - 5.5}" stroke="#e5534b" stroke-width=".5" shape-rendering="auto" class="tick" style="transform-origin:${centerX}px ${centerY}px"/>`;
}

function shelf(languages) {
  const widths = [5, 4, 6, 5, 4, 5, 6, 4, 5, 4];
  const largest = Math.max(...languages.map((language) => language.size), 1);
  let left = 246;
  let out = `${rect(242, 78, 68, 2, "#9a6a45")}${rect(242, 80, 68, 1, "#6b4329")}${rect(248, 81, 2, 4, "#3a4158")}${rect(302, 81, 2, 4, "#3a4158")}`;
  languages.forEach((language, index) => {
    const width = widths[index % widths.length];
    const height = 9 + Math.round(11 * Math.sqrt(language.size / largest));
    out += rect(left, 78 - height, width, height, language.color);
    out += rect(left, 78 - height + 2, width, 1, "#ffffff", 'opacity=".4"');
    out += rect(left, 78 - 3, width, 1, "#000000", 'opacity=".25"');
    out += rect(left + width - 1, 78 - height, 1, height, "#000000", 'opacity=".18"');
    left += width + 1;
  });
  const globeLeft = Math.max(left + 1, 299);
  out += sprite(globeLeft, 68, ["..ooo..", ".oglgo.", "ogggloo", "oogglgo", ".olggo.", "..ooo..", "...s...", "...s...", ".sssss."], { o: "#2f6fb3", g: "#3fb950", l: "#58a6ff", s: "#c9d1d9" });
  return out;
}

function monitorBody() {
  return `
    ${rect(124, 36, 92, 48, "#1b2030")}
    ${rect(125, 37, 90, 46, "#262c40")}
    ${rect(SCREEN.left, SCREEN.top, SCREEN.width, SCREEN.height, "#070c18")}
    ${rect(166, 84, 8, 6, "#262c40")}
    ${rect(158, 90, 24, 2, "#262c40")}`;
}

function monitorContent(commits) {
  const lines = commits.slice(0, 8).map((commit) => {
    const repo = truncate(commit.repo, 15);
    const message = truncate(commit.message, LINE_CHARS - displayWidth(repo) - 2);
    return { repo, message, width: displayWidth(`${repo}: ${message}`) };
  });
  if (!lines.length) lines.push({ repo: "idle", message: "nothing shipped yet", width: 25 });
  const row = (line, index) =>
    `<text x="${SCREEN.left + 2}" y="${SCREEN.top + 14 + index * LINE_HEIGHT}" textLength="${(line.width * CHAR_WIDTH).toFixed(1)}" lengthAdjust="spacingAndGlyphs"><tspan fill="#79c0ff">${escapeXml(line.repo)}:&#160;</tspan><tspan fill="#7ee787">${escapeXml(line.message)}</tspan></text>`;
  const scrolls = lines.length > VISIBLE_LINES;
  const rows = (scrolls ? [...lines, ...lines] : lines).map(row).join("");
  const header = "$ git log --oneline";
  return {
    scrollDistance: scrolls ? lines.length * LINE_HEIGHT : 0,
    scrollSteps: lines.length,
    markup: `
    <g class="mono" font-size="${FONT_SIZE}" shape-rendering="auto">
      <text x="${SCREEN.left + 2}" y="${SCREEN.top + 6}" fill="#e6edf3" textLength="${(header.length * CHAR_WIDTH).toFixed(1)}" lengthAdjust="spacingAndGlyphs">${header}</text>
      ${rect(SCREEN.left + 3 + header.length * CHAR_WIDTH, SCREEN.top + 2.4, 2.4, 4.2, "#e6edf3", 'class="blink"')}
      <g clip-path="url(#lines)"><g${scrolls ? ' class="scroll"' : ""}>${rows}</g></g>
    </g>
    ${rect(212, 81, 1, 1, "#3fb950", 'class="blink"')}`,
  };
}

function desk() {
  return `
    ${rect(118, 122, 104, 22, "#262b45")}
    ${rect(118, 122, 104, 1, "#3d4470")}${rect(118, 143, 104, 1, "#3d4470")}
    ${rect(122, 125, 96, 1, "#323a5e")}${rect(122, 140, 96, 1, "#323a5e")}
    ${rect(108, 98, 4, 28, "#5e3b25")}${rect(228, 98, 4, 28, "#5e3b25")}
    ${rect(206, 98, 22, 18, "#7a5033")}${rect(208, 101, 18, 5, "#8a5c3c")}${rect(208, 108, 18, 5, "#8a5c3c")}
    ${rect(216, 103, 2, 1, "#d8b98a")}${rect(216, 110, 2, 1, "#d8b98a")}
    ${rect(104, 92, 132, 4, "#9a6a45")}${rect(104, 92, 132, 1, "#b58257")}${rect(104, 96, 132, 2, "#6b4329")}
    ${rect(150, 89, 36, 3, "#3a4158")}${rect(151, 89, 34, 1, "#59628a")}
    ${rect(190, 90, 4, 2, "#c9d1d9")}
    ${sprite(222, 85, ["wwwww.", "wwwwww", "wwwwdw", "wwwwww", "wwwww.", ".www.."], { w: "#e6edf3", d: "#9aa4b2" })}
    ${rect(223, 81, 1, 2, "#e6edf3", 'class="steam"')}${rect(225, 80, 1, 2, "#e6edf3", 'class="steam" style="animation-delay:1.1s"')}
    ${rect(159, 99, 22, 16, "#20263a")}${rect(159, 99, 22, 1, "#323a5e")}${rect(161, 102, 18, 1, "#2a3150")}
    ${rect(169, 115, 2, 11, "#161a28")}${rect(160, 126, 20, 2, "#161a28")}
    ${rect(160, 128, 2, 2, "#0d1017")}${rect(169, 128, 2, 2, "#0d1017")}${rect(178, 128, 2, 2, "#0d1017")}`;
}

function lampBody() {
  return `${rect(107, 90, 8, 2, "#262c40")}${rect(110, 73, 2, 17, "#262c40")}`;
}

function lampShade(isDay) {
  const rows = ["....ssssss....", "...ssssssss...", "..ssssssssss..", ".ssssssssssss.", "llllllllllllll"];
  const palette = isDay ? { s: "#b5a67f", l: "#9c8f6c" } : { s: "#ffd866", l: "#fff3b0" };
  const cone = isDay ? "" : `<path d="M105 71H117L124 92H98Z" fill="url(#lamplight)" shape-rendering="auto"/>`;
  return cone + sprite(104, 66, rows, palette);
}

function plant(streak) {
  const stage = streak >= 30 ? 5 : streak >= 14 ? 4 : streak >= 7 ? 3 : streak >= 3 ? 2 : streak >= 1 ? 1 : 0;
  const stemHeight = [4, 9, 15, 21, 27, 33][stage];
  const stemLeft = 24;
  const potTop = 130;
  const leafColor = stage === 0 ? "#9a9b4a" : "#3fb950";
  const leafShade = stage === 0 ? "#7d7e3a" : "#2ea043";
  let out = rect(stemLeft, potTop - stemHeight, 1, stemHeight, leafShade);
  let side = 0;
  for (let offset = 3; offset <= stemHeight; offset += 5) {
    const top = potTop - offset - 2;
    out += side % 2
      ? sprite(stemLeft + 1, top, [".ggg.", "ggggg", "sss.."], { g: leafColor, s: leafShade })
      : sprite(stemLeft - 5, top, [".ggg.", "ggggg", "..sss"], { g: leafColor, s: leafShade });
    side++;
  }
  if (stage >= 4) {
    out += `<g class="bob">${sprite(stemLeft - 2, potTop - stemHeight - 5, [".f.f.", "fffff", ".fyf.", "fffff", ".f.f."], { f: "#ff7eb6", y: "#ffd866" })}</g>`;
  }
  out += sprite(19, potTop, ["rrrrrrrrrrr", "ppppppppppp", ".ppppppppp.", ".ppppppppp.", ".ppppppppp.", "..ppppppp..", "..ddddddd.."], { r: "#d98262", p: "#c26a4a", d: "#9c5238" });
  return out;
}

function suitcase() {
  return `
    ${rect(53, 124, 8, 1, "#3a4158")}${rect(53, 124, 1, 4, "#3a4158")}${rect(60, 124, 1, 4, "#3a4158")}
    ${rect(45, 128, 24, 15, "#a8483a")}${rect(45, 128, 24, 1, "#c25a4a")}
    ${rect(45, 133, 24, 1, "#7d3328")}${rect(45, 138, 24, 1, "#7d3328")}
    ${rect(48, 130, 4, 2, "#ffd866")}${rect(56, 135, 3, 2, "#79c0ff")}${rect(62, 130, 4, 2, "#7ee787")}${rect(50, 140, 5, 2, "#f0f6fc")}
    ${rect(47, 143, 3, 2, "#0d1017")}${rect(64, 143, 3, 2, "#0d1017")}`;
}

function cat(awake) {
  const cushion = `${rect(254, 136, 40, 1, "#7d4460")}${rect(252, 137, 44, 4, "#6a3550")}${rect(254, 141, 40, 1, "#52283e")}`;
  const fur = { o: "#e8964a", d: "#c9742f", k: "#3b2416", p: "#ff9eb0", w: "#fbe6cf", e: "#2b1a10" };
  if (!awake) {
    const rows = [
      ".o...o..................",
      ".oo.ooo.....ooooooo.....",
      ".ooooooo..oooodoodooo...",
      ".okookooooooodoodooooo..",
      ".ooopoooooooooooooooooo.",
      "..ooooooooooooooooooddd.",
      "...oooooooooooooodddddd.",
      "..wwwoooooooooodddddd...",
    ];
    const zs = [
      pixelText("Z", 266, 121, { font: "tiny", fill: "#c9d1d9", extra: 'class="zz"' }),
      pixelText("Z", 270, 115, { font: "tiny", fill: "#c9d1d9", extra: 'class="zz" style="animation-delay:1.2s"' }),
      pixelText("Z", 275, 107, { font: "big", fill: "#c9d1d9", extra: 'class="zz" style="animation-delay:2.4s"' }),
    ].join("");
    return { body: cushion + sprite(261, 129, rows, fur), overlay: zs };
  }
  const rows = [
    ".o.....o....",
    ".oo...oo....",
    ".ooooooo....",
    ".ooooooo....",
    ".oeoooeo....",
    ".oooopooo...",
    "..ooooooo...",
    "..oowwwooo..",
    ".ooowwwoooo.",
    ".ooowwwoooo.",
    ".ooowwwoooo.",
    ".oooowooooo.",
    ".ww.oo.wwoo.",
  ];
  const tailDown = sprite(279, 133, ["..dd", ".ddd", "ddd."], fur);
  const tailUp = sprite(280, 127, ["..d", ".dd", ".d.", "dd.", "dd."], fur);
  const blink = `${rect(268, 128, 1, 1, fur.o, 'class="eyelid" opacity="0"')}${rect(272, 128, 1, 1, fur.o, 'class="eyelid" opacity="0"')}`;
  return {
    body: `${cushion}<g class="tail-a">${tailDown}</g><g class="tail-b" opacity="0">${tailUp}</g>${sprite(266, 124, rows, fur)}${blink}`,
    overlay: "",
  };
}

function sign(name) {
  const text = name.toUpperCase();
  const scale = textWidth(text, { scale: 2 }) <= 80 ? 2 : 1;
  const width = textWidth(text, { scale });
  const left = Math.round(170 - width / 2);
  const height = 7 * scale;
  const top = 9 + (14 - height) / 2 + 3;
  return {
    plate: `${rect(left - 6, 8, width + 12, 22, "#11141f")}${rect(left - 5, 9, width + 10, 20, "#171b2a")}${rect(left - 2, 0, 1, 8, "#2b3040")}${rect(left + width + 1, 0, 1, 8, "#2b3040")}`,
    glow: `<g class="neon">${pixelText(text, left, top, { scale, fill: "#3fb950", extra: 'filter="url(#glow)" opacity=".9"' })}${pixelText(text, left, top, { scale, fill: "#aff5b4" })}</g>`,
  };
}

export function renderRoom(model) {
  const { cities, weather, commits, languages, streak, shippedToday, signText, updatedAt } = model;
  const night = !weather.isDay;
  const nameSign = sign(signText);
  const screen = monitorContent(commits);
  const pet = cat(shippedToday);
  const stamp = `UPDATED ${updatedAt.toISOString().slice(5, 16).replace("T", " ")} UTC`;
  const stripes = Array.from({ length: 20 }, (_, index) => rect(index * 16, 0, 8, 112, "#1d2133")).join("");
  const planks = Array.from({ length: 5 }, (_, index) => rect(0, 115 + index * 7, WIDTH, 1, "#2a1c12")).join("") +
    Array.from({ length: 14 }, (_, index) => rect(12 + index * 24 + (index % 2) * 9, 116 + (index % 5) * 7, 1, 6, "#2a1c12")).join("");
  const label = `Pixel-art studio. The window shows ${weather.kind} ${night ? "night" : "day"} weather in ${cities.today.name}${weather.temperature === null ? "" : ` at ${weather.temperature}°C`}; the monitor scrolls recent commits; the shelf holds one book per language; the plant reflects a ${streak}-day streak; the cat is ${shippedToday ? "awake" : "asleep"}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="450" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${escapeXml(label)}" shape-rendering="crispEdges">
  <defs>
    <clipPath id="room"><rect width="${WIDTH}" height="${HEIGHT}" rx="5"/></clipPath>
    <clipPath id="glass"><rect x="${GLASS.left}" y="${GLASS.top}" width="${GLASS.width}" height="${GLASS.height}"/></clipPath>
    <clipPath id="lines"><rect x="${SCREEN.left}" y="${SCREEN.top + 9}" width="${SCREEN.width}" height="${VISIBLE_LINES * LINE_HEIGHT}"/></clipPath>
    <linearGradient id="lamplight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".3"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient>
    <filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter>
  </defs>
  <style>
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", "PingFang SC", "Microsoft YaHei", monospace; }
    .drift { animation: drift 28s steps(14) infinite alternate; }
    .drift-back { animation: drift 36s steps(14) infinite alternate-reverse; }
    @keyframes drift { to { transform: translateX(14px); } }
    .rain { animation: fall .75s linear infinite; }
    .snow { animation: fall 8s linear infinite; }
    @keyframes fall { to { transform: translateY(${GLASS.height}px); } }
    .twinkle { animation: twinkle 3s steps(2) infinite; }
    @keyframes twinkle { 50% { opacity: .15; } }
    .flash { animation: flash 7s infinite; }
    @keyframes flash { 0%, 91%, 93%, 95%, 100% { opacity: 0; } 92% { opacity: .75; } 94% { opacity: .5; } }
    .neon { animation: flicker 9s infinite; }
    @keyframes flicker { 0%, 90%, 92%, 94%, 96%, 100% { opacity: 1; } 91% { opacity: .3; } 95% { opacity: .55; } }
    .scroll { animation: scroll ${screen.scrollSteps * 2.2}s steps(${screen.scrollSteps}) infinite; }
    @keyframes scroll { to { transform: translateY(-${screen.scrollDistance}px); } }
    .blink { animation: blink 1.1s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    .steam { animation: steam 2.6s linear infinite backwards; }
    @keyframes steam { 0% { opacity: 0; transform: translateY(1px); } 30% { opacity: .8; } 100% { opacity: 0; transform: translateY(-5px); } }
    .zz { animation: zz 3.6s linear infinite backwards; }
    @keyframes zz { 0% { opacity: 0; transform: translate(0, 2px); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(3px, -6px); } }
    .tick { animation: tick 60s steps(60) infinite; }
    @keyframes tick { to { transform: rotate(360deg); } }
    .dash { animation: dash 1.2s linear infinite; }
    @keyframes dash { to { stroke-dashoffset: -3; } }
    .ping { animation: blink 1.4s steps(1) infinite; }
    .bob { animation: bob 3s steps(1) infinite; }
    @keyframes bob { 50% { transform: translateY(1px); } }
    .tail-a { animation: blink 1.8s steps(1) infinite; }
    .tail-b { animation: show 1.8s steps(1) infinite; }
    @keyframes show { 50% { opacity: 1; } }
    .eyelid { animation: eyelid 4.5s steps(1) infinite; }
    @keyframes eyelid { 94% { opacity: 1; } 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <g clip-path="url(#room)">
    ${rect(0, 0, WIDTH, 112, "#191c2c")}${stripes}
    ${rect(0, 112, WIDTH, 3, "#241811")}${rect(0, 115, WIDTH, 35, "#3a2819")}${planks}
    ${poster()}
    ${clock(weather)}
    ${shelf(languages)}
    ${nameSign.plate}
    ${desk()}
    ${monitorBody()}
    ${lampBody()}
    ${plant(streak)}
    ${suitcase()}
    ${pet.body}
    ${night ? rect(0, 0, WIDTH, HEIGHT, "#04050d", 'opacity=".24"') : ""}
    ${windowScene(cities.today, weather)}
    ${nameSign.glow}
    ${screen.markup}
    ${lampShade(weather.isDay)}
    ${posterOverlay(cities)}
    ${pet.overlay}
    ${pixelText(stamp, WIDTH - 5 - textWidth(stamp, { font: "tiny" }), 143, { font: "tiny", fill: "#6b4f38" })}
  </g>
</svg>
`;
}
