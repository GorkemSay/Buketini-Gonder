const SVG_NS = 'http://www.w3.org/2000/svg';
let crestCounter = 0;

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

/**
 * Fine-line Victorian conservatory dome + botanical lotus crest logo.
 * Generates unique SVG gradient IDs per mount so multiple crests never clash.
 */
export function createCrestLogo({ size = 34, className = 'crest-logo-svg' } = {}) {
  crestCounter += 1;
  const gradArchId = `crestArch_${crestCounter}`;
  const gradBloomId = `crestBloom_${crestCounter}`;

  const svg = svgEl('svg', {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    class: className,
    'aria-hidden': 'true'
  });

  const defs = svgEl('defs');
  const gArch = svgEl('linearGradient', { id: gradArchId, x1: '12', y1: '10', x2: '52', y2: '54', gradientUnits: 'userSpaceOnUse' });
  gArch.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--logo-accent-1, #c99c5a)' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--logo-accent-2, #b86552)' })
  );
  const gBloom = svgEl('linearGradient', { id: gradBloomId, x1: '22', y1: '22', x2: '42', y2: '50', gradientUnits: 'userSpaceOnUse' });
  gBloom.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--logo-accent-2, #b86552)' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--logo-accent-3, #4c6f5b)' })
  );
  defs.append(gArch, gBloom);
  svg.append(defs);

  // Glasshouse arch & ribs
  svg.append(
    svgEl('path', {
      d: 'M14 52V29C14 19.06 22.06 11 32 11C41.94 11 50 19.06 50 29V52M10 52H54',
      stroke: `url(#${gradArchId})`, 'stroke-width': '2.2', 'stroke-linecap': 'round'
    }),
    svgEl('path', {
      d: 'M21 52V30C21 21 26 14 32 11C38 14 43 21 43 30V52',
      stroke: `url(#${gradArchId})`, 'stroke-width': '1.1', opacity: '0.55'
    }),
    svgEl('circle', { cx: '32', cy: '11', r: '2.2', fill: 'var(--logo-accent-1, #c99c5a)' })
  );

  // Stylized botanical lotus / bloom silhouette inside dome
  svg.append(
    svgEl('path', {
      d: 'M32 51V33M32 33C28 28 28.5 22.5 32 19C35.5 22.5 36 28 32 33Z',
      stroke: `url(#${gradBloomId})`, 'stroke-width': '1.9', 'stroke-linejoin': 'round'
    }),
    svgEl('path', {
      d: 'M32 35C26 33.5 22.5 29.5 22 25C26.5 25.5 30 29.5 32 35ZM32 35C38 33.5 41.5 29.5 42 25C37.5 25.5 34 29.5 32 35Z',
      stroke: `url(#${gradBloomId})`, 'stroke-width': '1.7', 'stroke-linejoin': 'round'
    }),
    svgEl('path', {
      d: 'M32 45C28.5 43.5 26 41 25.5 38.5C28.5 38.8 30.8 41.2 32 45ZM32 45C35.5 43.5 38 41 38.5 38.5C35.5 38.8 33.2 41.2 32 45Z',
      stroke: 'var(--logo-accent-3, #4c6f5b)', 'stroke-width': '1.5', 'stroke-linejoin': 'round'
    })
  );

  return svg;
}
