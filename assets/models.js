// Model guide: renders data/models.json, with the cars on the list matched by make + model.
(async function () {
  const NOW = new Date().getFullYear();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '$' + Math.round(n).toLocaleString();
  const lc = s => String(s || '').toLowerCase();
  const nums = s => String(s).match(/\d+/g)?.map(Number) || [];
  const mid = s => { const n = nums(s); return n.length ? (Math.min(...n) + Math.max(...n)) / 2 : 0; };
  const hrs = h => h >= 48 ? `${Math.round(h / 24 * 10) / 10} days` : `${Math.round(h)} h`;

  const [models, listings] = await Promise.all([
    fetch('data/models.json', { cache: 'no-cache' }).then(r => r.json()),
    fetch('data/listings.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => []),
  ]);

  const active = listings.filter(v => !['passed', 'sold'].includes(v.status));
  for (const m of models) {
    m.cars = active.filter(v => m.match.some(([mk, md]) => lc(mk) === lc(v.make) && lc(md) === lc(v.model)))
      .sort((a, b) => a.price - b.price);
    m.from = m.cars.length ? m.cars[0].price : Infinity;
  }
  models.sort((a, b) => a.from - b.from || a.make.localeCompare(b.make));

  const id = m => (m.make + '-' + m.model).toLowerCase().replace(/[^a-z0-9]+/g, '-');

  document.getElementById('jump').innerHTML = models.map(m =>
    `<a class="chip" href="#${id(m)}">${esc(m.make)} ${esc(m.model)}${m.cars.length ? ` <span class="chip-n">${m.cars.length}</span>` : ''}</a>`).join('');

  function charging(t) {
    const rng = mid(t.range), kwh = t.kwh;
    const out = [`<span><b>Battery</b> ~${kwh} kWh usable</span>`];
    if (rng && kwh) {
      const mph = 1.2 * rng / kwh;
      out.push(`<span><b>Level 1</b> ~${Math.round(mph)} mi per hour (12 h overnight ≈ ${Math.round(mph * 12)} mi); empty→full ~${hrs(kwh / 1.2)}</span>`);
      const l2 = kwh / (t.obc * 0.9);
      out.push(`<span><b>Level 2</b> empty→full ~${hrs(l2)} (car max ${t.obc} kW)${t.obc > 7.7 ? `; ~${hrs(kwh / (7.7 * 0.9))} on a 40-amp charger` : ''}</span>`);
    }
    out.push(t.dc ? `<span><b>DC fast</b> up to ${t.dc} kW, 10→80% ~${t.dcMin} min</span>`
                  : `<span class="bad"><b>DC fast</b> none</span>`);
    return out.join('');
  }

  function warrantyFor(v, w) {
    const battEnd = v.year + w.battYrs;   // first sale is usually during the model year
    const basicEnd = v.year + w.basicYrs;
    const batt = (battEnd < NOW || v.miles > w.battMi)
      ? `battery warranty probably over`
      : `battery covered until about ${battEnd} or ${(w.battMi / 1000)}k mi`;
    const basic = (basicEnd < NOW || v.miles > w.basicMi) ? `basic warranty over`
      : basicEnd === NOW ? `basic warranty ending about now, if not already`
      : `basic warranty maybe until ~${basicEnd} or ${(w.basicMi / 1000)}k mi`;
    return `${batt}; ${basic}` + (w.recallPack ? `. ${w.recallPack}` : '');
  }

  const list = (items, cls) => items.length ? `<ul class="${cls}">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';

  document.getElementById('models').innerHTML = models.map(m => `
    <section class="panel model" id="${id(m)}">
      <div class="panel-head">
        <h2>${esc(m.make)} ${esc(m.model)}</h2>
        <span class="muted">${esc(m.body)}</span>
      </div>
      <p>${esc(m.summary)}</p>

      ${m.cars.length ? `<div class="onlist"><b>On your list (${m.cars.length}):</b><ul>${m.cars.map(v =>
        `<li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${v.year} ${esc(v.trim || '')}</a> — ${money(v.price)}, ${Math.round(v.miles / 1000)}k mi, ${esc(v.dealer || '')}<br><span class="muted">${esc(warrantyFor(v, m.warranty))}</span></li>`).join('')}</ul></div>`
        : `<p class="muted">None on your list right now.</p>`}

      <h3>Years and trims</h3>
      ${m.trims.map(t => `
        <div class="trim">
          <div class="trim-head"><b>${esc(t.years)} · ${esc(t.trim)}</b> <span class="muted">${esc(t.drive.toUpperCase())} · ${esc(t.range)} mi range</span></div>
          <div class="facts">${charging(t)}</div>
          <div class="has">${esc(t.has)}</div>
        </div>`).join('')}

      <p class="cooling"><b>Battery cooling:</b> ${esc(m.cooling)}</p>
      <p class="warr"><b>Warranty:</b> ${esc(m.warranty.text)}</p>

      <div class="procon">
        <div><h3 class="good">Pros</h3>${list(m.pros, 'pros')}</div>
        <div><h3 class="bad">Cons</h3>${list(m.cons, 'cons')}</div>
      </div>
      ${m.check.length ? `<h3>Check before buying</h3>${list(m.check, 'checks-list')}` : ''}
    </section>`).join('');
})();
