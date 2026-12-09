# Limbach, Commissioned · Westmere

An interactive microsite prepared for Limbach by Salesforce. The whole story takes place on one fictional job site, **Westmere Regional Medical Center**, where Limbach is building a new central plant. Every Limbach team touches the job:

| Key | Zone | Team | Reel |
|---|---|---|---|
| L | The Lobby (facilities office) | Marketing | Credit Where It's Due |
| 2 | The Roof (rooftop unit RTU-4) | Sales & quoting | Quote by Lunch |
| B | The Mechanical Room (basement central plant) | Service & field service | No Signal |
| C | The Controls Room (Limbach job trailer) | Integration & trust | The Controls Room |

Viewpoint Vista is the foundation under the site. The riser (Salesforce platform + MuleSoft + Data 360) runs through it.

**Live site:** https://ewdalton122-lgtm.github.io/limbach-commissioned-hq/

## Two ways to use it

- **Explore (leave-behind):** orbit the 3D job site, flip between *Today*, *Where work leaks* and *Commissioned*, drag the thermal lens (`T`), X-ray the site (`X`), and open any zone for its reel, figures, calculators, architecture and a clickable demo. Every demo check adds a piece to the new central plant; at 27 of 27 it starts up.
- **Present (demo):** the **Present** button opens a full-screen mode with cinematic scenes and four live demos. Pick a track (Leadership, Marketing, Sales, Service, IT/CTO or Full story) and jump anywhere.

## Presenter keys

| Key | Action |
|---|---|
| → / Space, ← | Next / previous scene |
| 1–9, 0 | Jump to a scene |
| O | Overview of every scene |
| A | Demo autopilot on/off |
| R | Reset the demo |
| S | Presenter console (second window: notes, timer, up next) |
| T / X | Thermal lens / X-ray |
| V | Play this system's reel |
| L / B / F | Spotlight / blackout / full screen |
| Esc | Close or exit |

## Useful links

- Start Present on a track: `#/present?track=leadership` (also `marketing`, `sales`, `service`, `it`, `full`)
- Jump to a scene: `#/present/7`
- Skip the opening: add `?nointro` before the `#`
- Drawing view (no live 3D, for slow or locked-down computers): add `?no3d`, or use the **Live 3D** toggle
- Hidden room for the CTO: open the Controls Room, then the door that isn't on the drawings (`#/cto`)

## Content and figures

All copy and figures live in `src/content/` and carry a source tag (public filing, stated by Limbach in discovery, Limbach estimate, illustrative, Salesforce estimate). Westmere, its people and its records are fictional. Future-state designs are proposals for discussion.

## Run locally

```
npm install
npm run dev        # local preview
npm run build      # production build in dist/
```

To publish: build, copy `dist/` to `docs/`, commit and push. GitHub Pages serves `main` → `/docs`.
