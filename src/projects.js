// Projects come from the dashboard (one cached file, see data.js). If that has never been published, or can't be reached and this
// browser has no earlier copy, we use content/projects/*.json that shipped with the site.
// A project gets its own page when it has a picture and a summary; otherwise it is just a card on the home page.
import { content } from './data.js';

const files = import.meta.glob('/content/projects/*.json', { eager: true, import: 'default' });
const fromFiles = Object.entries(files).map(([path, p]) => ({ ...p, slug: path.split('/').pop().replace(/\.json$/, ''), sample: true }));

// Nothing published right now: show the sample projects that shipped with the site, but never an old copy of a real project she has hidden or deleted.
if (content && !content.projects.length) for (let i = fromFiles.length; i--;) if (fromFiles[i].real) fromFiles.splice(i, 1);
const fromDb = content && content.projects.length ? content.projects.map((r) => ({ ...(r.data || {}), title: r.title, slug: r.slug, published: r.published, order: r.sort_order })) : null;

export const projects = (fromDb || fromFiles)
  .map((p) => {
    // phones can have their own cover and their own gallery (pictures, order, layout); empty means "same as laptop"
    if (matchMedia('(max-width: 767px)').matches) {
      if (p.cardImageMobile) p = { ...p, cardImage: p.cardImageMobile, coverImage: p.cardImageMobile };
      if (Array.isArray(p.galleryMobile) && p.galleryMobile.length) p = { ...p, gallery: p.galleryMobile };
      if (p.baAfterMobile) p = { ...p, baAfter: p.baAfterMobile };   // place of the before/after on phones; empty means same as laptop
    }
    if (!p.cardImage) {   // no cover chosen: use the first gallery picture instead of an empty box
      const g = Array.isArray(p.gallery) ? p.gallery[0] : null, first = typeof g === 'string' ? g : g && (g.src || g.image);
      if (typeof first === 'string' && first) p = { ...p, cardImage: first };
    }
    const hasPage = true;   // only the name is required; the page leaves out whatever is empty
    return { ...p, hasPage, href: hasPage ? `/project.html?p=${encodeURIComponent(p.slug)}` : '#' };
  })
  .filter((p) => p.published !== false)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
