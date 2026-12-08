// All projects come from content/projects/*.json (edited through the /admin page, or by hand).
// A project gets its own page when it has a picture and a summary; otherwise it is just a card on the home page.
const files = import.meta.glob('/content/projects/*.json', { eager: true, import: 'default' });

export const projects = Object.entries(files)
  .map(([path, p]) => {
    const slug = path.split('/').pop().replace(/\.json$/, '');
    const hasPage = !!((p.coverImage || p.cardImage) && p.summary);
    return { ...p, slug, hasPage, href: hasPage ? `/project.html?p=${slug}` : '#' };
  })
  .filter((p) => p.published !== false)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
