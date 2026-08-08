// charts.js — лёгкие SVG-графики без внешних библиотек (для офлайн-работы)

const Charts = {

  // Столбчатая диаграмма: data = [{label, value, target}]
  barChart(data, opts = {}) {
    const w = opts.width || 320, h = opts.height || 160;
    const padBottom = 26, padTop = 10;
    const n = data.length || 1;
    const gap = 10;
    const barW = (w - gap * (n + 1)) / n;
    const maxVal = Math.max(1, ...data.map(d => Math.max(d.value, d.target || 0))) * 1.15;

    let bars = '';
    data.forEach((d, i) => {
      const x = gap + i * (barW + gap);
      const barH = (d.value / maxVal) * (h - padBottom - padTop);
      const y = h - padBottom - barH;
      const color = !d.target ? '#c8ff4d'
        : d.value >= d.target ? '#c8ff4d'
        : d.value >= d.target * 0.6 ? '#ffb648' : '#9195a1';
      bars += `<rect x="${x}" y="${y}" width="${barW}" height="${Math.max(barH,2)}" rx="4" fill="${color}"></rect>`;
      if (d.target) {
        const ty = h - padBottom - (d.target / maxVal) * (h - padBottom - padTop);
        bars += `<line x1="${x - 2}" x2="${x + barW + 2}" y1="${ty}" y2="${ty}" stroke="#ff6b6b" stroke-width="1.5" stroke-dasharray="3,2"></line>`;
      }
      bars += `<text x="${x + barW / 2}" y="${h - 8}" text-anchor="middle" font-size="9.5" fill="#9195a1">${escapeXml(d.label)}</text>`;
      bars += `<text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#eef0f3">${d.value}</text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">${bars}</svg>`;
  },

  // Линейный график: points = [{x:index, y:value, label}]
  lineChart(points, opts = {}) {
    const w = opts.width || 320, h = opts.height || 160;
    const padL = 34, padR = 10, padT = 14, padB = 24;
    if (!points.length) return `<div class="hint">Пока нет данных для графика</div>`;

    const values = points.map(p => p.y);
    const minV = Math.min(...values), maxV = Math.max(...values);
    const range = (maxV - minV) || 1;
    const stepX = points.length > 1 ? (w - padL - padR) / (points.length - 1) : 0;

    const coords = points.map((p, i) => {
      const x = padL + i * stepX;
      const y = padT + (h - padT - padB) * (1 - (p.y - minV) / range);
      return { ...p, x, y };
    });

    const path = coords.map((c, i) => (i === 0 ? 'M' : 'L') + c.x.toFixed(1) + ',' + c.y.toFixed(1)).join(' ');
    const area = path + ` L${coords[coords.length-1].x.toFixed(1)},${h-padB} L${coords[0].x.toFixed(1)},${h-padB} Z`;

    let dots = coords.map(c =>
      `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3" fill="#c8ff4d"></circle>`
    ).join('');

    let labels = '';
    const labelEvery = Math.ceil(coords.length / 5) || 1;
    coords.forEach((c, i) => {
      if (i % labelEvery === 0 || i === coords.length - 1) {
        labels += `<text x="${c.x.toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="9" fill="#9195a1">${escapeXml(c.label || '')}</text>`;
      }
    });

    const yTop = `<text x="4" y="${padT+4}" font-size="10" fill="#9195a1">${round1(maxV)}</text>`;
    const yBot = `<text x="4" y="${h-padB}" font-size="10" fill="#9195a1">${round1(minV)}</text>`;

    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">
      <path d="${area}" fill="#c8ff4d" opacity="0.12"></path>
      <path d="${path}" fill="none" stroke="#c8ff4d" stroke-width="2.2"></path>
      ${dots}${labels}${yTop}${yBot}
    </svg>`;
  }
};

function escapeXml(s) {
  return String(s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
}
function round1(v){ return Math.round(v*10)/10; }
