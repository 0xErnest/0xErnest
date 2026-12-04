import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchGitHub, fetchWeather, pickCity, streaks } from "./data.mjs";
import { renderRoom } from "./room.mjs";
import { renderAbout, renderStats, renderHeader, renderProject, renderActivity } from "./cards.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const config = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
const out = path.resolve(root, process.env.PROFILE_OUT ?? "dist");
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");

const now = new Date();
const login = config.login ?? process.env.GITHUB_REPOSITORY_OWNER;
const github = await fetchGitHub(login, token, now);
const cities = pickCity(config, now);
const weather = await fetchWeather(cities.today, now);
const streak = streaks(github.calendar);
const latestCommit = github.recentCommits[0];
const shippedLately = github.calendar.slice(-2).some((day) => day.count > 0) || (latestCommit && now - new Date(latestCommit.date) < 24 * 3600000);

const zone = config.timezone ?? { name: "UTC", label: "UTC" };
const clockParts = new Intl.DateTimeFormat("en-GB", { timeZone: zone.name, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
const clockPart = (type) => clockParts.find((entry) => entry.type === type).value;
const updatedLabel = `${clockPart("month")}-${clockPart("day")} ${clockPart("hour")}:${clockPart("minute")} ${zone.label}`;

const skipped = new Set(config.shelf?.skip ?? []);
const languages = github.languages.filter((language) => !skipped.has(language.name)).slice(0, config.shelf?.books ?? 8);

const maxProjects = config.projects?.max ?? 4;
const known = [...github.recentRepos, ...github.repos];
const named = (config.projects?.repos ?? []).map((name) => known.find((repo) => repo.name === name || repo.nameWithOwner === name)).filter(Boolean);
const ranked = [...github.repos].filter((repo) => repo.name.toLowerCase() !== login.toLowerCase()).sort((first, second) => second.stargazerCount - first.stargazerCount);
const current = [...github.recentRepos, ...ranked].filter((repo, index, all) => all.findIndex((other) => other.nameWithOwner === repo.nameWithOwner) === index);
let projects = named.length ? named : github.pinned.length ? github.pinned : current;
projects = projects.slice(0, maxProjects);
if (projects.length > 1 && projects.length % 2) projects = projects.slice(0, projects.length - 1);

const focus = github.recentRepos[0] ?? ranked[0];

const files = {
  "room.svg": renderRoom({
    cities,
    weather,
    commits: github.recentCommits,
    languages,
    streak: streak.current,
    shippedLately: Boolean(shippedLately),
    signText: config.sign ?? github.name.split(" ")[0],
    updatedLabel,
  }),
  "about.svg": renderAbout({ github, focus }),
  "stats.svg": renderStats({ github, streak }),
  "projects.svg": renderHeader("PROJECTS"),
  "activity.svg": renderActivity({ github, streak }),
};
projects.forEach((repo, index) => {
  files[`project-${index + 1}.svg`] = renderProject(repo);
});

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(out, name), content);

const readmePath = path.join(root, "README.md");
const base = `https://raw.githubusercontent.com/${login}/${login}/output`;
const cards = projects
  .map((repo, index) => `<a href="${repo.url}"><img src="${base}/project-${index + 1}.svg" width="49.3%" alt="${repo.label}"></a>`)
  .join("\n");
const block = `<!-- PROJECTS:START -->\n<p align="center">\n${cards}\n</p>\n<!-- PROJECTS:END -->`;
const readme = fs.readFileSync(readmePath, "utf8");
const updated = readme.replace(/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/, block);
if (updated !== readme) fs.writeFileSync(readmePath, updated);

console.log(`city=${cities.today.name} weather=${weather.kind} ${weather.temperature}°C day=${weather.isDay} local=${weather.hour}:${String(weather.minute).padStart(2, "0")}`);
console.log(`streak=${streak.current}/${streak.best} shippedLately=${Boolean(shippedLately)} updated=${updatedLabel} commits=${github.commits} prs=${github.pullRequests} stars=${github.stars}`);
console.log(`projects=${projects.map((repo) => repo.label).join(", ")} focus=${focus?.label} languages=${languages.map((language) => language.name).join(", ")}`);
console.log(`wrote ${Object.keys(files).length} files to ${path.relative(root, out)}`);
