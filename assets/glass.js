/* Liquid glass: bends what is behind the edge of .lens elements, like a thick drop of glass.
   Only Chromium can run an SVG filter on the backdrop; Safari and Firefox keep the frosted glass in site.css. */
(() => {
  const chromium = navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium');
  const calm = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  if (!chromium || calm || !matchMedia('(pointer: fine)').matches) return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0');
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  let uid = 0;

  // red = sideways shift, green = up/down shift, strongest at the rim and zero in the middle
  function map(w, h, r, rim) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    r = Math.min(r, w / 2, h / 2);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      let nx = 0, ny = 0, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { dist = r - qx; nx = 1; } else { dist = r - qy; ny = 1; }
      const t = Math.max(0, 1 - Math.max(0, dist) / rim);
      const m = 1 - Math.sqrt(1 - t * t);              // circular bevel
      d[i] = 128 - Math.sign(px) * nx * m * 127;
      d[i + 1] = 128 - Math.sign(py) * ny * m * 127;
      d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  const make = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

  function lens(el) {
    const id = 'lens' + uid++;
    const big = el.classList.contains('panel');
    let last = '';
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      if (!w || !h || last === w + 'x' + h) return;
      last = w + 'x' + h;
      svg.querySelector('#' + id)?.remove();
      const f = make('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
      f.append(
        make('feImage', { href: map(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, big ? 34 : 22), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }),
        make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: big ? 9 : 5, result: 'b' }),
        make('feDisplacementMap', { in: 'b', in2: 'm', scale: big ? 90 : 64, xChannelSelector: 'R', yChannelSelector: 'G' }));
      svg.append(f);
      el.style.backdropFilter = `url(#${id}) saturate(1.35) brightness(1.05)`;
    });
    ro.observe(el);
  }
  document.querySelectorAll('.lens').forEach(lens);
})();
