const DAY = 86400000;

const REPO_FIELDS = "name nameWithOwner owner{login} description url stargazerCount isPrivate pushedAt primaryLanguage{name color}";
const MY_COMMITS = "defaultBranchRef{target{... on Commit{history(first:8,author:{id:$id}){nodes{messageHeadline committedDate}}}}}";
const CALENDAR = "totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}";
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function graphql(query, variables, token) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-pixel-room" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await response.json();
  if (!response.ok || json.errors) throw new Error(`GitHub API: ${response.status} ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

export async function fetchGitHub(login, token, now = new Date()) {
  const { user: basics } = await graphql("query($login:String!){user(login:$login){id createdAt}}", { login }, token);
  const firstYear = new Date(basics.createdAt).getUTCFullYear();
  const thisYear = now.getUTCFullYear();
  const years = [];
  for (let year = firstYear; year <= thisYear; year++) {
    const to = year === thisYear ? now.toISOString() : `${year}-12-31T23:59:59Z`;
    years.push(`y${year}: contributionsCollection(from:"${year}-01-01T00:00:00Z", to:"${to}"){${CALENDAR}}`);
  }
  const query = `query($login:String!,$id:ID!){user(login:$login){
    login name bio location url twitterUsername avatarUrl(size:16)
    followers{totalCount}
    pullRequests{totalCount}
    pinnedItems(first:6,types:REPOSITORY){nodes{... on Repository{${REPO_FIELDS}}}}
    owned: repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount nodes{${REPO_FIELDS} languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}
    active: repositories(first:10,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{${REPO_FIELDS} ${MY_COMMITS}}}
    contributed: repositoriesContributedTo(first:20,privacy:PUBLIC,includeUserRepositories:false,contributionTypes:[COMMIT,PULL_REQUEST]){
      nodes{${REPO_FIELDS} ${MY_COMMITS}}}
    ${years.join("\n")}
  }}`;
  const { user } = await graphql(query, { login, id: basics.id }, token);

  const days = new Map();
  let commits = 0;
  for (let year = firstYear; year <= thisYear; year++) {
    const collection = user[`y${year}`];
    commits += collection.totalCommitContributions;
    for (const week of collection.contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        days.set(day.date, { date: day.date, count: day.contributionCount, level: LEVELS[day.contributionLevel] });
      }
    }
  }
  const calendar = [...days.values()].sort((first, second) => first.date.localeCompare(second.date));

  const mine = (owner) => owner.toLowerCase() === login.toLowerCase();
  const labelled = (repo) => ({ ...repo, label: mine(repo.owner.login) ? repo.name : repo.nameWithOwner });
  const repos = user.owned.nodes.filter((repo) => !repo.isPrivate).map(labelled);
  const languageSizes = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages.edges) {
      const entry = languageSizes.get(edge.node.name) ?? { name: edge.node.name, color: edge.node.color ?? "#8b949e", size: 0 };
      entry.size += edge.size;
      languageSizes.set(edge.node.name, entry);
    }
  }
  const languages = [...languageSizes.values()].sort((first, second) => second.size - first.size);

  const recentCommits = [];
  const worked = new Map();
  for (const node of [...user.active.nodes, ...user.contributed.nodes]) {
    if (!node || node.isPrivate || (mine(node.owner.login) && mine(node.name))) continue;
    const seen = new Set();
    for (const commit of node.defaultBranchRef?.target?.history?.nodes ?? []) {
      if (/^Merge (pull request|branch|remote-tracking branch) /.test(commit.messageHeadline) || seen.has(commit.messageHeadline)) continue;
      seen.add(commit.messageHeadline);
      recentCommits.push({ repo: node.name, message: commit.messageHeadline, date: commit.committedDate });
      const latest = worked.get(node.nameWithOwner)?.date ?? "";
      if (commit.committedDate > latest) worked.set(node.nameWithOwner, { repo: labelled(node), date: commit.committedDate });
    }
  }
  recentCommits.sort((first, second) => second.date.localeCompare(first.date));
  const recentRepos = [...worked.values()].sort((first, second) => second.date.localeCompare(first.date)).map((entry) => entry.repo);

  let avatar = null;
  try {
    const response = await fetch(user.avatarUrl);
    if (response.ok) {
      const type = response.headers.get("content-type") ?? "image/png";
      avatar = `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
    }
  } catch {
    avatar = null;
  }

  return {
    login: user.login,
    name: user.name ?? user.login,
    bio: user.bio ?? "",
    location: user.location ?? "",
    url: user.url,
    twitter: user.twitterUsername,
    avatar,
    followers: user.followers.totalCount,
    pullRequests: user.pullRequests.totalCount,
    repositoryCount: user.owned.totalCount,
    stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    commits,
    contributionsThisYear: user[`y${thisYear}`].contributionCalendar.totalContributions,
    calendar,
    repos,
    pinned: user.pinnedItems.nodes.filter((repo) => repo && !repo.isPrivate).map(labelled),
    recentRepos,
    languages,
    recentCommits,
  };
}

export function streaks(calendar) {
  let best = 0;
  let run = 0;
  for (const day of calendar) {
    run = day.count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  let index = calendar.length - 1;
  if (index >= 0 && calendar[index].count === 0) index--;
  let current = 0;
  while (index >= 0 && calendar[index].count > 0) {
    current++;
    index--;
  }
  return { current, best };
}

export function pickCity(config, now = new Date()) {
  const cities = config.cities;
  if (config.window?.mode === "pinned") {
    const pinned = cities.find((city) => city.name === config.window.pinned) ?? cities[0];
    return { today: pinned, previous: null, next: null };
  }
  const index = Math.floor(now.getTime() / DAY) % cities.length;
  return {
    today: cities[index],
    previous: cities[(index + cities.length - 1) % cities.length],
    next: cities[(index + 1) % cities.length],
  };
}

const WEATHER_KINDS = [
  [[0], "clear"],
  [[1, 2], "partly"],
  [[3], "cloudy"],
  [[45, 48], "fog"],
  [[51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82], "rain"],
  [[71, 73, 75, 77, 85, 86], "snow"],
  [[95, 96, 99], "storm"],
];

const SYMBOL_KINDS = [
  ["thunder", "storm"],
  ["snow", "snow"],
  ["sleet", "snow"],
  ["rain", "rain"],
  ["fog", "fog"],
  ["partlycloudy", "partly"],
  ["fair", "partly"],
  ["cloudy", "cloudy"],
  ["clearsky", "clear"],
];

const minutesOfDay = (stamp) => Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16));

function zoneOffset(zone, now) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(now);
  const value = (type) => Number(parts.find((part) => part.type === type).value);
  const wall = Date.UTC(value("year"), value("month") - 1, value("day"), value("hour"), value("minute"), value("second"));
  return Math.round((wall - now.getTime()) / 1000);
}

async function getJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": "profile-pixel-room" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} ${response.status}`);
  return response.json();
}

async function openMeteo(city) {
  const json = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=auto`);
  const code = json.current.weather_code;
  return {
    kind: WEATHER_KINDS.find(([codes]) => codes.includes(code))?.[1] ?? "cloudy",
    temperature: Math.round(json.current.temperature_2m),
    isDay: json.current.is_day === 1,
    offset: json.utc_offset_seconds,
    sunrise: minutesOfDay(json.daily.sunrise[0]),
    sunset: minutesOfDay(json.daily.sunset[0]),
  };
}

async function metNorway(city) {
  const json = await getJson(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${city.lat}&lon=${city.lon}`);
  const { data } = json.properties.timeseries[0];
  const symbol = data.next_1_hours?.summary?.symbol_code ?? data.next_6_hours?.summary?.symbol_code ?? "cloudy";
  return {
    kind: SYMBOL_KINDS.find(([fragment]) => symbol.includes(fragment))?.[1] ?? "cloudy",
    temperature: Math.round(data.instant.details.air_temperature),
  };
}

export async function fetchWeather(city, now = new Date()) {
  const offset = city.timezone ? zoneOffset(city.timezone, now) : Math.round(city.lon / 15) * 3600;
  let weather = { kind: "clear", temperature: null, isDay: null, offset, sunrise: 360, sunset: 1080 };
  const attempts = [openMeteo, openMeteo, openMeteo, metNorway];
  for (const [index, source] of attempts.entries()) {
    try {
      weather = { ...weather, ...(await source(city)) };
      break;
    } catch (error) {
      console.warn(`weather attempt ${index + 1} failed for ${city.name}: ${error.message}`);
      if (attempts[index + 1] === source) await new Promise((resolve) => setTimeout(resolve, 3000 * (index + 1)));
    }
  }
  const local = new Date(now.getTime() + weather.offset * 1000);
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  const clock = hour * 60 + minute;
  const twilight = Math.min(Math.abs(clock - weather.sunrise), Math.abs(clock - weather.sunset)) <= 40;
  const isDay = weather.isDay ?? (clock >= weather.sunrise && clock < weather.sunset);
  const dayLength = Math.max(1, weather.sunset - weather.sunrise);
  const sinceSunset = (clock - weather.sunset + 1440) % 1440;
  const progress = isDay ? (clock - weather.sunrise) / dayLength : sinceSunset / (1440 - dayLength);
  return { ...weather, hour, minute, isDay, twilight, progress: Math.min(1, Math.max(0, progress)) };
}
