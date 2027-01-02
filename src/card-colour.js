// A project card takes its colour from its own picture: average colour as the background, black or white text on top.
export const cardColour = (src) => new Promise((res) => {
  const probe = new Image();
  probe.onerror = () => res(null);
  probe.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 16;
      const g = c.getContext('2d'); g.drawImage(probe, 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gr = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255;   // see-through parts count as light grey, not black
        r += d[i] * a + 238 * (1 - a); gr += d[i + 1] * a + 238 * (1 - a); b += d[i + 2] * a + 238 * (1 - a); }
      const n = d.length / 4; r = Math.round(r / n); gr = Math.round(gr / n); b = Math.round(b / n);
      res({ bg: `rgb(${r}, ${gr}, ${b})`, fg: (0.299 * r + 0.587 * gr + 0.114 * b) > 150 ? '#111111' : '#ffffff' });
    } catch (e) { res(null); }   // keep the white default
  };
  probe.src = src;
});
