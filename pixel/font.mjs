const BIG = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".###./#...#/#..../#..../#..../#...#/.###.",
  D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".###./#...#/#..../#.###/#...#/#...#/.###.",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: ".###./..#../..#../..#../..#../..#../.###.",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/##..#/#.#.#/#..##/#...#/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#",
  X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  0: ".###./#...#/#..##/#.#.#/##..#/#...#/.###.",
  1: "..#../.##../..#../..#../..#../..#../.###.",
  2: ".###./#...#/....#/...#./..#../.#.../#####",
  3: "####./....#/....#/.###./....#/....#/####.",
  4: "...#./..##./.#.#./#..#./#####/...#./...#.",
  5: "#####/#..../####./....#/....#/#...#/.###.",
  6: ".###./#..../#..../####./#...#/#...#/.###.",
  7: "#####/....#/...#./..#../..#../..#../..#..",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###.",
  9: ".###./#...#/#...#/.####/....#/....#/.###.",
  " ": "..../..../..../..../..../..../....",
  ".": "./././././././#",
  ",": "../../../../../.#/.#/#.",
  ":": "././#/././#/.",
  "-": "..../..../..../####/..../..../....",
  "_": "...../...../...../...../...../...../#####",
  "/": "....#/....#/...#./..#../.#.../#..../#....",
  ">": "#.../.#../..#./...#/..#./.#../#...",
  "+": "...../..#../..#../#####/..#../..#../.....",
  "'": "#/#/././././.",
  "!": "#/#/#/#/#/./#",
  "?": ".###./#...#/....#/...#./..#../...../..#..",
  "#": ".#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.",
  "%": "##..#/##..#/...#./..#../.#.../#..##/#..##",
};

const TINY = {
  A: ".#./#.#/###/#.#/#.#",
  B: "##./#.#/##./#.#/##.",
  C: ".##/#../#../#../.##",
  D: "##./#.#/#.#/#.#/##.",
  E: "###/#../##./#../###",
  F: "###/#../##./#../#..",
  G: ".##/#../#.#/#.#/.##",
  H: "#.#/#.#/###/#.#/#.#",
  I: "###/.#./.#./.#./###",
  J: "..#/..#/..#/#.#/.#.",
  K: "#.#/#.#/##./#.#/#.#",
  L: "#../#../#../#../###",
  M: "#.#/###/###/#.#/#.#",
  N: "#.#/###/###/###/#.#",
  O: ".#./#.#/#.#/#.#/.#.",
  P: "##./#.#/##./#../#..",
  Q: ".#./#.#/#.#/###/.##",
  R: "##./#.#/##./#.#/#.#",
  S: ".##/#../.#./..#/##.",
  T: "###/.#./.#./.#./.#.",
  U: "#.#/#.#/#.#/#.#/###",
  V: "#.#/#.#/#.#/#.#/.#.",
  W: "#.#/#.#/###/###/#.#",
  X: "#.#/#.#/.#./#.#/#.#",
  Y: "#.#/#.#/.#./.#./.#.",
  Z: "###/..#/.#./#../###",
  0: "###/#.#/#.#/#.#/###",
  1: ".#./##./.#./.#./###",
  2: "##./..#/.#./#../###",
  3: "##./..#/.#./..#/##.",
  4: "#.#/#.#/###/..#/..#",
  5: "###/#../##./..#/##.",
  6: ".##/#../###/#.#/###",
  7: "###/..#/.#./.#./.#.",
  8: "###/#.#/###/#.#/###",
  9: "###/#.#/###/..#/##.",
  " ": "../../../../..",
  ".": "././././#",
  ",": "../../../.#/#.",
  ":": "./#/./#/.",
  "-": ".../.../###/.../...",
  "/": "..#/..#/.#./#../#..",
  ">": "#../.#./..#/.#./#..",
  "+": ".../.#./###/.#./...",
  "!": "#/#/#/./#",
  "°": "##/##/../../..",
  "·": "././#/./.",
  "'": "#/#/././.",
};

export const FONTS = { big: BIG, tiny: TINY };

const glyphRows = (font, char) => (font[char] ?? font["-"]).split("/");

export function textWidth(text, { font = "big", scale = 1 } = {}) {
  const glyphs = FONTS[font];
  let width = 0;
  for (const char of text.toUpperCase()) width += glyphRows(glyphs, char)[0].length + 1;
  return Math.max(0, width - 1) * scale;
}

export function pixelText(text, left, top, { font = "big", scale = 1, fill = "#fff", extra = "" } = {}) {
  const glyphs = FONTS[font];
  let path = "";
  let cursor = left;
  for (const char of text.toUpperCase()) {
    const rows = glyphRows(glyphs, char);
    rows.forEach((row, rowIndex) => {
      let column = 0;
      while (column < row.length) {
        if (row[column] !== "#") { column++; continue; }
        let run = 1;
        while (row[column + run] === "#") run++;
        path += `M${cursor + column * scale} ${top + rowIndex * scale}h${run * scale}v${scale}h${-run * scale}z`;
        column += run;
      }
    });
    cursor += (rows[0].length + 1) * scale;
  }
  return `<path d="${path}" fill="${fill}"${extra ? " " + extra : ""}/>`;
}

export function sprite(left, top, rows, palette, scale = 1) {
  let out = "";
  rows.forEach((row, rowIndex) => {
    let column = 0;
    while (column < row.length) {
      const key = row[column];
      if (!palette[key]) { column++; continue; }
      let run = 1;
      while (row[column + run] === key) run++;
      out += `<rect x="${left + column * scale}" y="${top + rowIndex * scale}" width="${run * scale}" height="${scale}" fill="${palette[key]}"/>`;
      column += run;
    }
  });
  return out;
}

export const rect = (left, top, width, height, fill, extra = "") =>
  `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${fill}"${extra ? " " + extra : ""}/>`;

export const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export const displayWidth = (text) => {
  let width = 0;
  for (const char of text) width += char.codePointAt(0) > 0x2e7f ? 2 : 1;
  return width;
};

export function truncate(text, limit) {
  if (displayWidth(text) <= limit) return text;
  let out = "";
  let width = 0;
  for (const char of text) {
    const size = char.codePointAt(0) > 0x2e7f ? 2 : 1;
    if (width + size > limit - 1) break;
    out += char;
    width += size;
  }
  return out.trimEnd() + "…";
}

export function wrap(text, limit, maxLines) {
  const tokens = text.match(/[\u2e80-\uffff]|[^\s\u2e80-\uffff]+|\s+/g) ?? [];
  const lines = [];
  let line = "";
  for (const token of tokens) {
    if (displayWidth(line + token) > limit && line.trim()) {
      lines.push(line.trimEnd());
      line = token.trim() ? token : "";
    } else {
      line += token;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncate(kept[maxLines - 1] + "……", limit);
  return kept;
}

export function hash(text) {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.codePointAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
