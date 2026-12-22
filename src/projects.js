// Projects come from the dashboard (one cached file, see data.js). If that has never been published, or can't be reached and this
// browser has no earlier copy, we use content/projects/*.json that shipped with the site.
// A project gets its own page when it has a picture and a summary; otherwise it is just a card on the home page.
import { content } from './data.js';

const files = import.meta.glob('/content/projects/*.json', { eager: true, import: 'default' });
const fromFiles = Object.entries(files).map(([path, p]) => ({ ...p, slug: path.split('/').pop().replace(/\.json$/, '') }));

const fromDb = content ? content.projects.map((r) => ({ ...(r.data || {}), title: r.title, slug: r.slug, published: r.published, order: r.sort_order })) : null;

export const projects = (fromDb || fromFiles)
  .map((p) => {
    const hasPage = !!((p.coverImage || p.cardImage) && p.summary);
    return { ...p, hasPage, href: hasPage ? `/project.html?p=${encodeURIComponent(p.slug)}` : '#' };
  })
  .filter((p) => p.published !== false)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
