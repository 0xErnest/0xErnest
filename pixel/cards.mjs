import { pixelText, textWidth, sprite, rect, escapeXml, truncate, wrap, hash } from "./font.mjs";

const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', monospace`;
const GREEN = "#3fb950";
const INK = "#f0f6fc";
const MUTED = "#7d8590";
const HEAT = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const BASE_STYLE = `
    .sans { font-family: ${SANS}; }
    .mono { font-family: ${MONO}; }
    .blink { animation: blink 1.1s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;

function card(width, height, label, body, { style = "", framed = true } = {}) {
  const frame = framed ? `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="12" fill="#0f131b" stroke="#222a36"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">
  <style>${BASE_STYLE}${style}
  </style>
  ${frame}
  ${body}
</svg>
`;
}

function heading(text, left, top) {
  const label = `> ${text}`;
  const width = textWidth(label, { scale: 2 });
  return `<g shape-rendering="crispEdges">${pixelText(label, left, top, { scale: 2, fill: GREEN })}${rect(left + width + 6, top, 8, 14, GREEN, 'class="blink"')}</g>`;
}

const count = (value) => value.toLocaleString("en-US");

export function renderAbout({ github, focus }) {
  const lines = [truncate(github.bio, 78), focus ? `Working on ${focus.label} right now.` : ""].filter(Boolean);
  const meta = [truncate(github.location, 44), `${count(github.followers)} followers`, `${count(github.repositoryCount)} repositories`].filter(Boolean).join(" · ");
  const avatar = github.avatar
    ? `${rect(712, 36, 96, 96, INK)}${rect(715, 39, 90, 90, "#0f131b")}<image href="${github.avatar}" x="717" y="41" width="86" height="86" preserveAspectRatio="none" style="image-rendering:crisp-edges;image-rendering:pixelated"/>`
    : "";
  const body = `
  ${heading("ABOUT", 28, 26)}
  <text class="sans" x="28" y="82" font-size="28" font-weight="700" fill="${INK}">${escapeXml(github.name)}</text>
  ${lines.map((line, index) => `<text class="sans" x="28" y="${108 + index * 21}" font-size="15" fill="#c9d1d9">${escapeXml(line)}</text>`).join("")}
  <text class="mono" x="28" y="${114 + lines.length * 21}" font-size="12" fill="${MUTED}">${escapeXml(meta)}</text>
  ${avatar}`;
  return card(840, 176, `About ${github.name}: ${github.bio}`, body);
}

export function renderStats({ github, streak }) {
  const stats = [
    [count(github.commits), "COMMITS"],
    [count(github.pullRequests), "PULL REQS"],
    [count(github.stars), "STARS"],
    [count(streak.best), "BEST STREAK", "DAYS"],
  ];
  const body = stats
    .map(([value, label, unit], index) => {
      const left = 32 + index * 200;
      const suffix = unit ? pixelText(unit, left + textWidth(value, { scale: 4 }) + 8, 38, { font: "tiny", scale: 2, fill: MUTED }) : "";
      return `${pixelText(value, left, 20, { scale: 4, fill: INK })}${suffix}${pixelText(label, left, 60, { font: "tiny", scale: 2, fill: MUTED })}`;
    })
    .join("");
  const label = stats.map(([value, name]) => `${value} ${name.toLowerCase()}`).join(", ");
  return card(840, 90, label, `<g shape-rendering="crispEdges">${body}</g>`);
}

export function renderHeader(text) {
  const width = textWidth(`> ${text}`, { scale: 2 });
  const body = `
  <g shape-rendering="crispEdges">${pixelText(`> ${text}`, 4, 14, { scale: 2, fill: GREEN })}</g>
  <line x1="${width + 24}" y1="21" x2="836" y2="21" stroke="#2b3443" stroke-width="2" stroke-dasharray="4 6" class="march"/>`;
  const style = `
    .march { animation: march 1.6s linear infinite; }
    @keyframes march { to { stroke-dashoffset: -10; } }`;
  return card(840, 42, text, body, { style, framed: false });
}

function identicon(name, color, left, top) {
  const seed = hash(name);
  let cells = "";
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 3; column++) {
      if (!((seed >> (row * 3 + column)) & 1)) continue;
      cells += rect(left + 10 + column * 12, top + 10 + row * 12, 12, 12, color);
      if (column < 2) cells += rect(left + 10 + (4 - column) * 12, top + 10 + row * 12, 12, 12, color);
    }
  }
  return `<rect x="${left}" y="${top}" width="80" height="80" rx="8" fill="${color}" opacity=".16"/><g shape-rendering="crispEdges" class="tile">${cells}</g>`;
}

export function renderProject(repo) {
  const color = repo.primaryLanguage?.color ?? "#7ee787";
  const language = repo.primaryLanguage?.name ?? "";
  const lines = wrap(repo.description ?? "No description yet.", 40, 2);
  const languageMark = language
    ? `<circle cx="${394 - language.length * 6.7 - 10}" cy="103" r="4.5" fill="${color}"/><text class="mono" x="394" y="107" font-size="11" fill="${MUTED}" text-anchor="end">${escapeXml(language)}</text>`
    : "";
  const body = `
  ${identicon(repo.nameWithOwner, color, 18, 24)}
  <text class="mono" x="114" y="41" font-size="15" font-weight="700" fill="${INK}">${escapeXml(truncate(repo.label, 30))}</text>
  ${lines.map((line, index) => `<text class="sans" x="114" y="${63 + index * 18}" font-size="12.5" fill="#9da7b3">${escapeXml(line)}</text>`).join("")}
  <path transform="translate(120 103)" d="M0-6.5 1.9-2 6.6-2 2.9 1 4.1 5.6 0 3 -4.1 5.6 -2.9 1 -6.6-2 -1.9-2Z" fill="${GREEN}"/>
  <text class="mono" x="131" y="107" font-size="12" font-weight="700" fill="${GREEN}">${count(repo.stargazerCount)}</text>
  ${languageMark}`;
  const style = `
    .tile { animation: breathe 5s ease-in-out infinite; }
    @keyframes breathe { 50% { opacity: .72; } }`;
  return card(412, 128, `${repo.label}: ${repo.description ?? ""}`, body, { style });
}

export function renderActivity({ github, streak }) {
  const weeksShown = 30;
  const step = 16;
  const size = 13;
  const left = 28;
  const top = 62;
  const calendar = github.calendar;
  const last = calendar.at(-1);
  const lastWeekday = new Date(`${last.date}T00:00:00Z`).getUTCDay();
  const total = (weeksShown - 1) * 7 + lastWeekday + 1;
  const days = calendar.slice(-total);
  let columns = "";
  let months = "";
  let lastLabel = -4;
  for (let week = 0; week < weeksShown; week++) {
    let cells = "";
    for (let weekday = 0; weekday < 7; weekday++) {
      const day = days[week * 7 + weekday - (total - days.length)];
      if (!day) continue;
      const isToday = day === last;
      cells += `<rect x="${left + week * step}" y="${top + weekday * step}" width="${size}" height="${size}" rx="3" fill="${HEAT[day.level]}"${isToday ? ' class="today"' : ""}/>`;
      if (day.date.endsWith("-01") && week - lastLabel >= 3 && week < weeksShown - 1) {
        months += pixelText(MONTHS[Number(day.date.slice(5, 7)) - 1], left + week * step, top - 16, { font: "tiny", scale: 2, fill: "#59636e" });
        lastLabel = week;
      }
    }
    columns += `<g class="column" style="animation-delay:${(week * 0.03).toFixed(2)}s">${cells}</g>`;
  }
  const flame = streak.current >= 3
    ? `<g shape-rendering="crispEdges" class="flame">${sprite(0, 0, ["...o...", "..oo...", "..ooo..", ".ooyoo.", ".oyyyo.", "ooyyyoo", "oyywyyo", ".oywyo.", "..ooo.."], { o: "#f78166", y: "#ffd866", w: "#fff8e1" }, 2)}</g>`
    : "";
  const metrics = [
    ["CURRENT STREAK", `${count(streak.current)} days`],
    ["BEST STREAK", `${count(streak.best)} days`],
    ["THIS YEAR", count(github.contributionsThisYear)],
  ];
  const side = metrics
    .map(([label, value], index) => {
      const baseline = 68 + index * 44;
      return `<text class="mono" x="560" y="${baseline}" font-size="10" letter-spacing="1.5" fill="${MUTED}">${label}</text><text class="sans" x="560" y="${baseline + 23}" font-size="20" font-weight="700" fill="${INK}">${value}</text>`;
    })
    .join("");
  const body = `
  ${heading("ACTIVITY", 28, 26)}
  <g shape-rendering="crispEdges">${months}</g>
  ${columns}
  ${side}
  ${flame ? `<g transform="translate(${568 + metrics[0][1].length * 11} 73)">${flame}</g>` : ""}`;
  const style = `
    .column { animation: rise .5s ease-out both; }
    @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
    .today { animation: pulse 1.8s ease-in-out infinite; }
    @keyframes pulse { 50% { opacity: .35; } }
    .flame { animation: flame .5s steps(1) infinite; }
    @keyframes flame { 50% { transform: translateY(-2px); } }`;
  const label = `${count(github.contributionsThisYear)} contributions this year, current streak ${streak.current} days, best streak ${streak.best} days.`;
  return card(840, 196, label, body, { style });
}
