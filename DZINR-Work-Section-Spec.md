# DZ!NR Work Section: Behaviour and Measurements Spec

Companion to `Kavya-Atelier-Website-Brief.md` (Reference 2, "Projects section").
Purpose: let Kavya Atelier's Projects section match the **layout, proportions and motion** of https://dzinrstudio.com/ ("Work" block on the home page), built with our own code, names, colours and images.

> **Scope rule.** This documents *how it behaves and how big things are*. It does not copy DZ!NR's code, images, copy, logo or client work. Use Kavya Atelier's own project names, photos and brand colours. The REA project's disclaimer (`morluto/rea` DISCLAIMER.md) likewise excludes reproducing protected code and assets.

## How this was gathered (read this)

- **Cloned:** `https://github.com/morluto/rea.git`, a reverse-engineering MCP toolkit. Its web guides (`docs/guides/web/`) describe CDP page inspection (`inspect-web-page`, `analyze-web-bundle`).
- **REA was NOT run.** The CLI is only distributed through `npx rea-agents`, and Claude Code's permission classifier denied running it. I did not work around that.
- **Fallback used:** live inspection of dzinrstudio.com through the Chrome automation tools. Everything below was read from the live page's DOM and computed styles, so the numbers are real. Measured at **1310 x 731 viewport (desktop)**, on 2026-12-03.
- **Not measured** (marked below): mobile layout, hover states, easing on hover, light/dark toggle behaviour.

## 1. Tech findings

| Item | Finding |
|---|---|
| Framework | Tailwind-style utility classes (`w-screen`, `lg:block`, `text-9xl`). No `<meta generator>`. |
| Scroll engine | Wrapper class **`pin-spacer`** is the signature of **GSAP ScrollTrigger** pinning. No `gsap` / `ScrollTrigger` globals are exposed (bundled), which is why the brief found none. |
| Our stack | Vite + GSAP ScrollTrigger + Lenis. **Same engine, no change needed.** |
| Desktop only | The pinned track is `hidden lg:block` (shown at >=1024px). A separate `lg:hidden` block renders on smaller screens. |

## 2. Pin and scroll mechanics (measured)

DOM, outside in:

```
div.pin-spacer                      height 7210  (= pinned height 675 + scroll distance 6535)
 └ section (position: fixed while pinned, relative before/after)   100vw x 675
    └ div.container  display:flex, nowrap, width 400%             ← this is what translates
       ├ [0] spacer            135px wide  (left gutter)
       ├ [1..5] project cards  1280px each, NO gap
       └ [6] "See More" panel  1310px wide (full viewport)
```

Measured at scroll offsets from the pin start:

| Scroll past pin start | `translateX` of track |
|---|---|
| 0 | 0 |
| 500 | -500 |
| 1000 | -1000 |
| 3000 | -3000 |
| 6000 | -6000 |
| 6535 and beyond | -6535 (held; section un-pins) |

**Conclusions**

- **Mapping is exactly 1 : 1 and linear.** 1px of vertical scroll = 1px of horizontal travel (`scrub: true`, `ease: 'none'`).
- **Pin start** `top top`. **Scroll distance** = `track.scrollWidth - window.innerWidth` (= 6535 here), so the last panel lands flush against the right edge.
- Pinned section height measured `675` while `innerHeight` reported `731` (likely the browser window had a visible-area difference; I did not confirm the cause). Build it as `100vh` and compare by eye.
- The fixed nav (53px, white, bottom border) sits **on top of** the pinned section; the image runs under it.

Recommended GSAP (our code, equivalent behaviour):

```js
const track = document.querySelector('.work-track');
gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth),
  ease: 'none',
  scrollTrigger: {
    trigger: '.work-section',
    pin: true,
    start: 'top top',
    end: () => '+=' + (track.scrollWidth - window.innerWidth),
    scrub: true,
    invalidateOnRefresh: true,
  },
});
```

With Lenis, call `lenis.on('scroll', ScrollTrigger.update)` and drive Lenis from `gsap.ticker`.

## 3. The intro panel (above the cards)

- Sits in the track before the first card, `h-[50vh]`, `flex items-center`, so the heading is vertically centred in the top half.
- `h2` "Projects": **128px**, weight **500**, `tracking-tight`.
- A short one-line description, and a **"See More"** link (the same link also appears again as the final panel at the end of the track).
- DZ!NR's description reads like "stories of our clients, our work and the impact we made". Write Kavya Atelier's own line.

## 4. Project card (the core component)

Card = `1280 x 675` (full width of the track item, full pinned height). Whole card is one `<a>` (full-card link).

| Zone | Size | Share |
|---|---|---|
| Image | 1280 x **483** | **71.6%** of height (the brief's "~74%" is slightly high; use ~72%) |
| Footer bar | 1280 x **192** | **28.4%** |

- Image: `<img>` with `object-fit: cover`, `pointer-events: none`, `100% x 100%` of its zone. Source is ~2070 x 1146 (about 16:9). No transform on the image at rest (`matrix(1,0,0,1,0,0)`); no parallax detected at rest.
- Footer background = the **project's brand colour**; all text in the footer takes the project's **text colour**.

### Footer layout (padding 20px left/right)

Row 1, `y = 20` from footer top, height 28, `justify-between`:

| Element | Position | Style |
|---|---|---|
| Year | left, x=20 | **pill** 69 x 28, 1px border in the text colour, `16px`, weight 400, square corners in measurement, so treat as a thin outlined box/pill (looks rectangular on the live page). |
| Category | horizontally centred (x~483 in 1280) | `16px`, **uppercase** |
| Type | right, right-aligned to x=1260 | `16px`, **uppercase** |

Row 2, starts `y = 68` from footer top:

- **Project name**: `h1`, **96px**, weight **500**, `letter-spacing -2.4px` (-0.025em), `line-height` about 104px, **uppercase**, Helvetica-style sans (`"Helvetica Neue", sans-serif`). The name is rendered inside nested overflow wrappers (it is duplicated 4x in the DOM, a text-roll-on-hover effect, see section 7).
- **Round arrow button**, bottom-right of the card: outer ring **66 x 66** at x=1194, y=570 (card coordinates); inner filled circle **40 x 40**, white fill; arrow icon is an SVG in a 57 x 57 box with `transition 0.15s`. Fully round (`border-radius: 9999px`).

## 5. Per-project colour pairs (measured)

Every card has its own pair. Names below are DZ!NR's clients, shown only to document the *pattern*. **Replace with Kavya Atelier projects.**

| # | Footer bg | Name / text colour | Pattern |
|---|---|---|---|
| 1 | `rgb(17, 38, 57)` navy | white | dark bg, white text |
| 2 | `rgb(253, 246, 227)` cream | `rgb(238, 104, 19)` orange | light bg, accent text |
| 3 | `rgb(87, 11, 32)` burgundy | white | dark bg, white text |
| 4 | `rgb(255, 251, 242)` off-white | `rgb(248, 124, 71)` coral | light bg, accent text |
| 5 | `rgb(18, 18, 18)` near-black | white | dark bg, white text |

Pattern to copy: alternate dark/light footers, and each project's footer colour is **pulled from that project's own image/brand**, so the image bleeds into the bar. For an architecture and interiors studio, use palette values sampled from each project (clay, sage, ink, sand, the teal from the backdrop).

## 6. Other fixed UI

- **Bottom-right fixed controls**: `fixed bottom-3 right-3 z-[9999] gap-2`, 93 x 40 total: two small round buttons: a ruler/dots icon and a sun (theme toggle).
- **Nav**: fixed, 53px tall, `border-b`, `px-4` mobile / `px-8` at `lg`, logo left, menu icon right. Slide-out `menu-overlay` with bar + footer.

## 7. Details I could not verify (do not assume)

- **Hover states**: the name appearing 4x in the DOM strongly suggests a vertical text-roll on hover (translate by one line height); arrow SVG has a 0.15s transition. Exact easing/duration not captured. Choose `power3.out`, about 0.4s for the roll and test by eye against the live site.
- **Mobile (<1024px)**: the pinned track is hidden and a separate stacked block is shown. Not measured. Recommendation: vertical list of the same cards (image on top, coloured footer under), no pinning, `100vw` wide, name scaled down to about `clamp(40px, 11vw, 96px)`.
- **Theme toggle** behaviour and the ruler-icon function.
- Image loading strategy (lazy / priority).

## 8. Build checklist for Kavya Atelier

1. Track of `[left gutter, N cards, "See More" panel]`, each card `100vw` (minus gutter rule), no gap.
2. Pin + scrub: 1:1 linear, distance = `scrollWidth - innerWidth`, `invalidateOnRefresh`.
3. Card = `~72%` image / `~28%` coloured footer; year pill, category (centre), type (right), giant thin-ish sans name (weight 500, -0.025em), round arrow bottom-right.
4. One brand colour pair per project; alternate dark/light.
5. "Projects" heading (about 128px) + one-line description + "See More" before/after the track.
6. Desktop pinned, mobile stacked.
7. Use only Kavya Atelier's own content; keep fonts to our own licensed/free choice (Helvetica-style sans such as Inter / Neue Montreal alternative).

## 9. Notes on the existing project

- Only `Kavya-Atelier-Website-Brief.md` lives in `E:\KavyaAtelier`. The v1 source is in `C:\Users\Narendran L\Downloads\kavya-atelier\kavya-atelier` (`src/main.js`, `src/style.css`, `index.html`, dated 2026-12-03 13:10). Your already-fixed hero and projects versions were **not** found on disk, so no code was changed. Point me at the current folder and I will compare it against this spec and patch differences.
