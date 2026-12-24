/* The strip under the header picture: small tiles that change colour now and then. */
const cv = document.querySelector('.mos'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (cv) {
  const BLUES = ['#0061fe', '#0a7dff', '#3d9bfd', '#05a9ff', '#2fb4f3', '#a3ccfd', '#b4d3fb', '#1a6fe8'], WARM = ['#ff8a5c', '#ffd34f', '#f49ae0', '#9b7bf4', '#43d9b4', '#d5f25e'], pick = a => a[Math.random() * a.length | 0], cell = () => [pick(Math.random() < .07 ? WARM : BLUES), Math.random() < .7 ? pick('ooOSSxxd') : '', 1];
  const c = cv.getContext('2d'); let cells = [], cols = 0, s = 24, seen = true; const rows = 3;
  const draw = i => {
    const x = (i % cols) * s, y = (i / cols | 0) * s, [col, g, k] = cells[i], m = s * .27 * k; c.fillStyle = col; c.fillRect(x, y, s, s); if (!g) return;
    c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = s * .085; const X = x + s / 2, Y = y + s / 2; c.beginPath();
    if (g === 'x') { const n = m * .75; c.moveTo(X - n, Y - n); c.lineTo(X + n, Y + n); c.moveTo(X + n, Y - n); c.lineTo(X - n, Y + n); c.stroke(); } else if (g === 's' || g === 'S') { c.strokeRect(X - m, Y - m, m * 2, m * 2); c.fillRect(X - m * .36, Y - m * .36, m * .72, m * .72); } else if (g === 'd') { c.arc(X, Y, m * .4, 0, 7); c.fill(); } else { c.arc(X, Y, m, 0, 7); c.stroke(); if (g === 'O') { c.beginPath(); c.arc(X, Y, m * .38, 0, 7); c.fill(); } }
  };
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 3); s = Math.round(cv.clientHeight * d / rows); if (!s) return; cv.width = cv.clientWidth * d; cv.height = s * rows; cols = Math.ceil(cv.width / s); while (cells.length < cols * rows) cells.push(cell()); for (let i = 0; i < cols * rows; i++) draw(i); };
  new ResizeObserver(fit).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  if (!still) setInterval(() => { if (!seen || document.hidden || !cols) return; for (let n = 0; n < 3; n++) { const i = Math.random() * cols * rows | 0; cells[i] = cell(); const t0 = performance.now(), grow = t => { cells[i][2] = Math.min(1, Math.max(0, t - t0) / 260 + .05); if (i < cols * rows) draw(i); if (cells[i][2] < 1) requestAnimationFrame(grow); }; requestAnimationFrame(grow); } }, 420);
}
