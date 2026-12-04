# pixel

Draws the profile README: an animated pixel-art studio plus the About, Stats, Projects and Activity cards.
Zero dependencies. `.github/workflows/pixel.yml` runs it every day at 10:00 Singapore time and force-pushes the SVGs to the `output` branch.

| In the room | Driven by |
| --- | --- |
| Window, sky, skyline, temperature tag | Today's city: live weather, sunrise/sunset and local time from Open-Meteo, with MET Norway as a fallback |
| Wall map, flight path, `NEXT:` label | Yesterday's, today's and tomorrow's city in `cities` |
| Clock | Local time in today's city when the drawing was made |
| Lamp | On when it is night in today's city |
| Monitor | My latest commits on the default branch of public repositories, my own and the ones I contribute to |
| Shelf | One book per language, taller for more bytes |
| Plant | Current contribution streak: sprout at 0, flowers from 14 days |
| Cat | Awake if there was a contribution today or yesterday, or a public commit in the last 24 hours |

## Tuning

Edit `config.json`:

- `sign`: the neon sign above the monitor.
- `timezone`: the zone and label used for the `UPDATED` stamp.
- `window.mode`: `tour` moves to the next city in `cities` every day (UTC); `pinned` stays on `window.pinned`.
- `cities`: the itinerary, in order. `label` overrides the name on the tag when it is too long. `timezone` keeps the clock right if the weather service is down.
- `projects.repos`: repositories to feature, as `name` or `owner/name`. Empty means pinned repositories, then the ones I committed to most recently. `projects.max` caps the count.
- `shelf.books` and `shelf.skip`: how many languages to shelve and which to leave out.

The words in the profile README are hand-written. Only the block between the `PROJECTS` markers is rewritten.

## Run locally

```sh
GITHUB_TOKEN=$(gh auth token) node pixel/build.mjs
```

Drawings land in `dist/`. A personal token can see private activity, so local numbers may be higher than the published ones.
