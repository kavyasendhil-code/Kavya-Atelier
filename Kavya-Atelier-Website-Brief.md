# Kavya Atelier — Website Brief

Website for Kavya Atelier, an architecture and interior design studio (new firm started by Narendran's sister, who worked a year at a private firm before this). Built by Narendran.

## Fixed decisions (from Narendran)

| Area | Decision |
|---|---|
| Firm name | **Kavya Atelier** |
| Look and feel | Modern, animated, non-static site modelled on https://dzinrstudio.com/ |
| Intro | A page with **"Ka"** centred, which then **splits open** to reveal the full logo and the site |
| Landing page | Must look just like the SAISEI reference: https://in.pinterest.com/pin/723179652713036688/ |
| Projects section | Must be **exactly like the work section** of dzinrstudio.com |
| 3D | Deferred for now ("leave the 3D part for now"); Three.js can come later |
| Assets supplied | Logo (transparent PNG) and a teal topographic backdrop |

## Reference 1 — Landing page (SAISEI pin, a ~49 second video)

The pin links to saisei-sbj.webflow.io, which now returns a 404, so the video is the only source. What it shows:

1. **Hero:** very dark interior photo, a thin line under a minimal top bar (small logo left, "EST – year" centre/right, menu icon). A huge high-contrast cream serif wordmark sits bottom-left with an open-triangle "A". Right side: a Japanese title, a tiny paragraph and a "SCROLL" label.
2. **Statement section:** background turns warm cream. "THE ART OF INNOVATION" in a large dark serif, with small photos floating around it (parallax).
3. **Split section:** large photo on the left, stacked heading in the middle ("DESIGNS THAT SUSTAIN LIFE"), small paragraph and a brown pill button on the right.
4. **"Every line tells a story":** stacked heading with photos scrolling at different speeds.
5. **Selected projects slider:** full-bleed dark photo, project name in large serif, counter ("2 / 6"), PREV / NEXT, "SEE PROJECT" outline button, centred portrait card with the neighbouring project blurred behind it.
6. **Philosophy section:** full-bleed dark photo, a Japanese phrase, a paragraph bottom-right.
7. **Contact:** "GET IN TOUCH" pill, small photos on cream, dark footer.

Rhythm: dark hero → cream sections → dark project slider → cream → dark footer. Motion: slow parallax, text reveals, smooth scroll.

## Reference 2 — Projects section (dzinrstudio.com work section)

- The section **pins to the screen** and vertical scroll moves the projects **sideways**.
- Each project is one **full-screen card**: image on top (~74% of the height), coloured footer bar below.
- Footer: year in a small outlined pill (left), category (centre), type (right), then the project name in a **huge thin sans-serif**, and a **round arrow button** bottom-right.
- **Every project has its own colour**: the footer takes the brand colour (e.g. navy with white text, cream with orange text).
- Above the cards: a "Projects" heading with a short line and a "See More" link.
- Small fixed controls bottom-right (theme toggle and a ruler-style icon).
- DZ!NR's site text is plain Helvetica-style sans; no GSAP/Three globals were detectable on the page.

## Intro animation (as built in v1)

1. Dark screen, "Ka" (cropped from the logo) rises into the centre.
2. Brief hold.
3. The screen splits into two halves that slide apart; the K and the a drift apart with them.
4. Through the gap the teal backdrop zooms in and the full logo rises into place.
5. Nav fades in, scrolling unlocks.

Notes: `?skip` in the URL skips the intro; it is also skipped for visitors with reduced motion. Panel colour is the `--night` variable in `src/style.css` (change to teal if preferred).

## Website contents (planned)

**Core pages:** Home, Projects, Project detail, About/Studio, Services, Process, Contact.
**Project detail page:** hero image, location, year, area, type, status, her role, concept story, plans/sections/elevations, renders, site photos, "next project" link.
**Nice to have:** journal/blog, testimonials, awards/press, Instagram link, downloadable brochure.
**Quality targets:** fast load (under ~3 s), mobile-first (clients open it from WhatsApp/Instagram), basic local SEO, contact form that emails her.

## Build status — v1 (delivered as `kavya-atelier.zip`)

- Stack: Vite, GSAP (ScrollTrigger), Lenis smooth scroll. Run with `npm install` then `npm run dev`.
- Done: intro split animation, landing hero with the teal backdrop and logo, DZ!NR-style horizontal project cards (5 placeholders), studio section, dark footer.
- Placeholders to replace: project names, colours and images (the `projects` list at the top of `src/main.js`), hero text and email (`index.html`), studio paragraph.

## Still needed from her

1. 4–6 best projects with photos, renders and short write-ups
2. Her bio and photo
3. Contact details, service list, founding year
4. Hero photo (if she wants a photo behind the logo, as in the SAISEI reference)

## Next steps

- Swap in her real project photos and colours
- Project detail pages
- Decide how much of the cream-section rhythm from the SAISEI video to add
- Later: 3D / Three.js layer
