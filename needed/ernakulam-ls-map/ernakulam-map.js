/* Ernakulam Lok Sabha constituency map. Needs Leaflet 1.9 (global L).
 *   const map = await ErnakulamMap.create(element, { dataUrl: '/maps/data/' });
 * See README.md for options, events and methods. */
(function (root) {
  'use strict';
  const COLORS = { 77: '#e3b04b', 78: '#7fb28a', 79: '#6fa8c9', 80: '#d98b7b', 81: '#a894c7', 82: '#4f9c9c', 83: '#c7a27c' };
  const FILES = { ls: 'ls_boundary', ac: 'assembly_constituencies', lsg: 'local_bodies', wards: 'wards', excluded: 'excluded_thiruvankulam' };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9\u0d00-\u0d7f]/g, '');
  const n = v => v.toLocaleString('en-IN');
  // voter lines appear only if the data files carry the figures
  const voters = p => p.voters_total == null ? [] : [n(p.voters_total) + ' registered voters', n(p.voters_female) + ' women, ' + n(p.voters_male) + ' men, ' + n(p.voters_third) + ' third gender (draft roll, Nov 2026)'];
  const votes = (v, whole) => v == null ? [] : [n(v) + ' votes cast in the Dec 2025 local election' + (whole ? ' (' + whole + ')' : '')];
  const km2 = v => v.toLocaleString('en-IN', { maximumFractionDigits: 1 }) + ' km²';

  function inRing(x, y, r) {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  }
  const contains = (f, x, y) => x >= f.bbox[0] && y >= f.bbox[1] && x <= f.bbox[2] && y <= f.bbox[3] &&
    f.geometry.coordinates.some(p => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h)));

  async function create(target, options) {
    const o = Object.assign({ dataUrl: 'data/', data: null, colors: {}, panel: true, onSelect: null,
      basemap: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© OpenStreetMap contributors', maxZoom: 19 } }, options);
    const colors = Object.assign({}, COLORS, o.colors);
    const base = o.dataUrl.replace(/\/?$/, '/');
    const cache = {};
    const load = k => cache[k] || (cache[k] = o.data && o.data[k] ? Promise.resolve(o.data[k]) :
      fetch(base + FILES[k] + '.geojson').then(r => { if (!r.ok) throw new Error(FILES[k] + '.geojson: HTTP ' + r.status); return r.json(); })
        .catch(e => { delete cache[k]; throw e; }));
    const [ls, ac, lsg, excluded] = await Promise.all(['ls', 'ac', 'lsg', 'excluded'].map(load));
    const acBy = new Map(ac.features.map(f => [f.properties.ac_no, f]));
    const segBy = new Map(lsg.features.map(f => [f.id, f]));

    const host = typeof target === 'string' ? document.querySelector(target) : target;
    const wrap = el('div', 'ekm'), side = el('div', 'ekm-side'), mapEl = el('div', 'ekm-map');
    if (!o.panel) wrap.style.gridTemplateColumns = '1fr', wrap.style.gridTemplateRows = '1fr';
    if (o.panel) wrap.append(side);
    wrap.append(mapEl); host.replaceChildren(wrap);
    const searchBox = el('div', 'ekm-search'), input = el('input');
    input.type = 'search'; input.placeholder = 'Search constituency, panchayat or ward'; input.setAttribute('aria-label', input.placeholder);
    searchBox.append(input);
    const crumbs = el('nav', 'ekm-crumbs'), info = el('div', 'ekm-info'), list = el('ul', 'ekm-list');
    crumbs.setAttribute('aria-label', 'Map level'); info.setAttribute('aria-live', 'polite');
    side.append(searchBox, crumbs, info, list);

    const map = L.map(mapEl, { zoomSnap: 0.25, minZoom: 9 });
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('Boundaries: K-SMART / Delimitation Commission Kerala, OpenStreetMap (ODbL), DataMeet');
    if (o.basemap) L.tileLayer(o.basemap.url, Object.assign({ className: 'ekm-tiles', referrerPolicy: 'strict-origin-when-cross-origin' }, o.basemap)).addTo(map);
    map.fitBounds(L.geoJSON(ls).getBounds(), { padding: [12, 12] });
    // Jump without animating: Leaflet 1.9 drops or reorders overlapping animated zooms on quick clicks.
    // If the user's own zoom is still animating, wait for it to end.
    let pending = null;
    const fitTo = b => { pending = map._animatingZoom ? b : null; if (!pending) map.fitBounds(b, { padding: [24, 24], animate: false }); };
    map.on('zoomend', () => { if (pending) fitTo(pending); });

    const state = { ac: null, seg: null, ward: null };
    const groups = { ac: L.layerGroup().addTo(map), detail: L.layerGroup().addTo(map), labels: L.layerGroup().addTo(map) };
    L.geoJSON(excluded, { style: { color: '#6b5a2b', weight: 1.5, dashArray: '4 4', fillColor: '#6b5a2b', fillOpacity: 0.12 } })
      .bindTooltip('Thiruvankulam: part of Thrippunithura Municipality, but votes in Piravom (Kottayam Lok Sabha)', { sticky: true }).addTo(map);
    const outline = L.geoJSON(ls, { interactive: false, style: { color: '#14222a', weight: 3, fill: false } }).addTo(map);

    const big = fs => fs.slice().sort((a, b) => b.properties.area_km2 - a.properties.area_km2);
    const hot = new Map();               // feature id -> {layer, button}
    const label = (f, text, small) => L.tooltip({ permanent: true, direction: 'center', className: 'ekm-label' + (small ? ' sm' : ''), interactive: false })
      .setLatLng([f.properties.label_lat, f.properties.label_lon]).setContent(Object.assign(document.createElement('span'), { textContent: text }).outerHTML).addTo(groups.labels);
    function polygons(features, group, style, tip, click) {
      const layer = L.geoJSON({ type: 'FeatureCollection', features }, {
        style, onEachFeature(f, l) {
          const h = hot.get(f.id) || {}; h.layer = l; h.weight = style(f).weight; h.fill = style(f).fillOpacity; hot.set(f.id, h);
          if (tip) l.bindTooltip(Object.assign(document.createElement('span'), { textContent: tip(f) }).outerHTML, { sticky: true });
          l.on({ click: e => { L.DomEvent.stop(e); click(f); }, mouseover: () => heat(f.id, true), mouseout: () => heat(f.id, false) });
        }
      }).addTo(group);
      return layer;
    }
    function heat(id, on) {
      const h = hot.get(id); if (!h) return;
      if (h.layer) h.layer.setStyle({ weight: on ? h.weight + 1.5 : h.weight, fillOpacity: on ? Math.min(0.85, h.fill + 0.18) : h.fill });
      if (h.button) h.button.classList.toggle('is-hot', on);
    }
    const color = f => colors[f.properties.ac_no];
    const segName = f => f.properties.lsg_name;
    const segMeta = f => f.properties.lsg_type + (f.properties.is_partial ? ' (part)' : '');
    const wardName = f => f.properties.ward_no + '. ' + f.properties.ward_name;

    function row(f, title, meta, swatch, click) {
      const li = el('li'), b = el('button'); b.type = 'button';
      if (swatch) { const i = el('i'); i.style.background = swatch; b.append(i); }
      b.append(el('span', null, title), el('small', null, meta));
      b.addEventListener('click', click);
      b.addEventListener('mouseenter', () => heat(f.id, true)); b.addEventListener('mouseleave', () => heat(f.id, false));
      b.addEventListener('focus', () => heat(f.id, true)); b.addEventListener('blur', () => heat(f.id, false));
      const h = hot.get(f.id) || {}; h.button = b; hot.set(f.id, h);
      li.append(b); list.append(li);
    }
    function heading(title, ml, lines, note) {
      info.replaceChildren(el('h2', null, title));
      if (ml) { const p = el('p', null, ml); p.lang = 'ml'; info.append(p); }
      lines.forEach(t => info.append(el('p', null, t)));
      if (note) info.append(el('p', 'ekm-note', note));
    }
    function crumb(text, fn) { if (crumbs.childNodes.length) crumbs.append(el('span', null, '›')); const b = el('button', null, text); b.type = 'button'; b.addEventListener('click', fn); crumbs.append(b); }

    let token = 0;
    async function render(fit) {
      const t = ++token;
      const A = state.ac && acBy.get(state.ac), S = state.seg && segBy.get(state.seg);
      let wards = [];
      if (S) {
        let w;
        try { w = await load('wards'); }
        catch (e) { if (t === token) heading(segName(S), null, ['Ward boundaries could not be loaded. Check your connection and select this local body again.']); throw e; }
        if (t !== token) return;
        wards = w.features.filter(f => f.properties.lsg_code + '-' + f.properties.ac_no === S.id);
      }
      hot.clear(); Object.values(groups).forEach(g => g.clearLayers()); list.replaceChildren(); crumbs.replaceChildren(); list.scrollTop = 0;

      polygons(ac.features.filter(f => f !== A), groups.ac, f => ({ color: '#fff', weight: 1.5, fillColor: color(f), fillOpacity: A ? 0.18 : 0.6 }),
        f => f.properties.ac_no + ' ' + f.properties.ac_name, f => select({ ac: f.properties.ac_no }));
      if (!A) {
        heading('Ernakulam Lok Sabha', ls.features[0].properties.pc_name_ml, ['7 assembly constituencies, ' + ls.features[0].properties.local_bodies + ' local bodies, ' + km2(ls.features[0].properties.area_km2), ...voters(ls.features[0].properties)]);
        big(ac.features).forEach(f => label(f, f.properties.ac_name));
        ac.features.forEach(f => { row(f, f.properties.ac_no + ' ' + f.properties.ac_name, f.properties.voters_total == null ? f.properties.local_bodies + ' local bodies' : n(f.properties.voters_total) + ' voters', color(f), () => select({ ac: f.properties.ac_no })); });
      } else {
        const segs = lsg.features.filter(f => f.properties.ac_no === state.ac);
        crumb('Ernakulam Lok Sabha', () => select({}));
        polygons(segs.filter(f => f !== S), groups.detail, f => ({ color: '#fff', weight: 1.75, fillColor: color(f), fillOpacity: S ? 0.3 : 0.65 }), f => segName(f) + ', ' + segMeta(f), f => select({ segment: f.id }));
        L.geoJSON(A, { interactive: false, style: { color: '#14222a', weight: 2.25, fill: false } }).addTo(groups.detail);
        if (!S) {
          heading(A.properties.ac_no + ' ' + A.properties.ac_name, A.properties.ac_name_ml, [segs.length + (segs.length === 1 ? ' local body, ' : ' local bodies, ') + km2(A.properties.area_km2), ...voters(A.properties)]);
          big(segs).forEach(f => label(f, segName(f), true));
          segs.forEach(f => { row(f, segName(f), segMeta(f), color(f), () => select({ segment: f.id })); });
        } else {
          crumb(A.properties.ac_no + ' ' + A.properties.ac_name, () => select({ ac: state.ac }));
          const p = S.properties, W = wards.find(f => f.id === state.ward);
          polygons(wards, groups.detail, f => ({ color: f === W ? '#14222a' : '#fff', weight: f === W ? 3 : 1.25, fillColor: color(f), fillOpacity: f === W ? 0.85 : 0.6 }), f => 'Ward ' + wardName(f), f => select({ ward: f.id }));
          if (W) hot.get(W.id).layer.bringToFront();
          L.geoJSON(S, { interactive: false, style: { color: '#14222a', weight: 2, fill: false } }).addTo(groups.detail);
          if (W) {
            crumb(p.lsg_name, () => select({ segment: S.id }));
            heading('Ward ' + wardName(W), null, [p.lsg_name + ' ' + p.lsg_type, W.properties.ac_no + ' ' + W.properties.ac_name + ' constituency', ...votes(W.properties.votes_cast_2025_whole_ward, W.properties.is_split && 'whole ward')],
              W.properties.is_split ? 'This ward straddles an assembly boundary. Only the part in this seat is shown.' : '');
          } else {
            heading(p.lsg_name, p.lsg_name_ml, [segMeta(S) + ', ' + km2(p.area_km2), p.wards_in_segment + (p.is_partial ? ' of ' + p.wards_total : '') + ' wards', ...votes(p.votes_cast_2025_whole_body, p.is_partial && 'whole ' + p.lsg_type.toLowerCase())],
              p.lsg_code === 'M07021' ? 'The Thiruvankulam side of this municipality votes in Piravom (Kottayam Lok Sabha), so it is not included.' :
              p.lsg_code === 'C07003' ? 'Kochi Corporation is shared by four assembly constituencies. This is the ' + A.properties.ac_name + ' part.' : '');
          }
          big(wards).forEach(f => label(f, f.properties.ward_no, true));
          wards.forEach(f => { row(f, wardName(f), f.properties.is_split ? 'Part' : '', null, () => select({ ward: f.id })); if (f === W) hot.get(f.id).button.setAttribute('aria-current', 'true'); });
        }
      }
      outline.bringToFront();
      const focus = S || A || ls;
      if (fit) fitTo(L.geoJSON(focus).getBounds());
      declutter();
    }
    // hide labels that collide; biggest areas are added first so they win
    function declutter() {
      const kept = [];
      groups.labels.eachLayer(t => {
        const n = t.getElement(); if (!n) return; n.style.visibility = '';
        const r = n.getBoundingClientRect();
        if (kept.some(k => r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom && r.bottom > k.top)) n.style.visibility = 'hidden'; else kept.push(r);
      });
    }
    let dt; map.on('zoomend moveend', () => { clearTimeout(dt); dt = setTimeout(declutter, 300); });

    async function select(q) {
      const prev = state.seg || state.ac;
      let props = ls.features[0].properties, level = 'ls';
      const next = { ac: null, seg: null, ward: null };
      if (q && q.ward) {
        const w = (await load('wards')).features.find(f => f.id === q.ward); if (!w) throw new Error('Unknown ward ' + q.ward);
        Object.assign(next, { ac: w.properties.ac_no, seg: w.properties.lsg_code + '-' + w.properties.ac_no, ward: w.id }); props = w.properties; level = 'ward';
      } else if (q && q.segment) {
        const s = segBy.get(q.segment); if (!s) throw new Error('Unknown local body segment ' + q.segment);
        Object.assign(next, { ac: s.properties.ac_no, seg: s.id }); props = s.properties; level = 'local_body';
      } else if (q && q.ac) {
        const a = acBy.get(Number(q.ac)); if (!a) throw new Error('Unknown assembly constituency ' + q.ac);
        next.ac = a.properties.ac_no; props = a.properties; level = 'assembly';
      }
      Object.assign(state, next); input.value = '';
      await render((next.seg || next.ac) !== prev);
      const detail = { level, id: next.ward || next.seg || next.ac || 12, properties: Object.assign({}, props) };
      if (o.onSelect) o.onSelect(detail);
      host.dispatchEvent(new CustomEvent('ekm:select', { detail, bubbles: true }));
      return detail;
    }
    async function locate(lat, lon) {
      const w = (await load('wards')).features.find(f => contains(f, lon, lat));
      return w ? Object.assign({}, w.properties) : null;
    }
    input.addEventListener('input', async () => {
      const q = norm(input.value); if (!q) return render(false);
      let wards = [];
      if (q.length > 1) try { wards = (await load('wards')).features; } catch (e) { /* search the rest */ }
      if (norm(input.value) !== q) return;
      hot.forEach(h => { delete h.button; }); list.replaceChildren();
      const hit = (...s) => s.some(x => norm(x).includes(q));
      ac.features.filter(f => hit(f.properties.ac_name, f.properties.ac_name_ml, f.properties.ac_no)).forEach(f => row(f, f.properties.ac_no + ' ' + f.properties.ac_name, 'Assembly', color(f), () => select({ ac: f.properties.ac_no })));
      lsg.features.filter(f => hit(f.properties.lsg_name, f.properties.lsg_name_ml)).forEach(f => row(f, segName(f), f.properties.is_partial ? f.properties.ac_name + ' part' : f.properties.lsg_type, color(f), () => select({ segment: f.id })));
      wards.filter(f => hit(f.properties.ward_name)).slice(0, 60).forEach(f => row(f, wardName(f), f.properties.lsg_name + (f.properties.is_split ? ', ' + f.properties.ac_name + ' part' : ''), color(f), () => select({ ward: f.id })));
      if (!list.childNodes.length) list.append(el('li', 'ekm-empty', 'Nothing matches that name. Try a shorter spelling.'));
    });
    const ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(mapEl);
    await render(false);
    return { map, select, locate, reset: () => select({}), destroy() { ro.disconnect(); map.remove(); host.replaceChildren(); } };
  }
  root.ErnakulamMap = { create };
})(typeof window !== 'undefined' ? window : globalThis);
