<script>
/* One component in one state, drawn from Prismata's component model (5A).
 *
 * The parts, their order, which appear in the state and what the state changes in each come
 * from the published model; how each is drawn on the web comes from web-map.js. Every drawn
 * part carries data-part with its name in the model (and a label or glyph inside a control,
 * data-subpart), so tools/verify-specimens.mjs can
 * compare the page with the model. */
import { h } from 'vue';
import CHART_GEO from './chart-geometry.json';
import { ROLE, VARIANT_CLASS, PLANE_CLASS, HELD, GLYPHS, FRAME_CLASS, PLACE, STAND_IN, NATIVE, DRAWN_AS, METER, SHELL_AS, shareOf, content, showsPlaceholder } from './web-map.mjs';

export default {
  name: 'ModelSpecimen',
  props: {
    component: { type: Object, required: true },
    patterns: { type: Object, required: true },
    state: { type: String, required: true },
    icons: { type: Object, required: true },
    base: { type: String, default: '' },
  },
  setup(props) {
    const C = props.component, st = props.state, family = C.states[st].family;
    const changes = (C.states[st] && C.states[st].parts) || {};
    const on = (p) => !p.when || p.when.includes(st);
    const withOn = (inst, name) => { const w = (inst.with || {})[name]; return w === true || (Array.isArray(w) && w.includes(st)); };

    const glyph = (name) => {
      const g = GLYPHS[name];
      if (!g) return null;
      if (g.path) return h('svg', { 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 24 24', class: 'a-model-glyph', fill: g.fill ? 'currentColor' : 'none', stroke: g.fill ? 'none' : 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [h('path', { d: g.path })]);
      if (g.sprite) return h('svg', { 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 24 24', class: 'a-model-glyph' }, [h('use', { href: `${props.base}vendor/@prismata/core/assets/icons.svg#${g.sprite}` })]);
      return h('span', { 'aria-hidden': 'true', class: 'a-model-glyph', innerHTML: props.icons[g.file] });
    };
    // the state a part is held in: its own change, else the component's family
    const heldFor = (partName, whole) => {
      const ch = changes[partName];
      if (ch && ch.tint === 'selected') return 'selected'; // dipped with R-31's tint: core's selected
      if (ch && ch.family) return HELD[ch.family];
      if (ch && ch.signal) return 'signal';
      if (!whole) return null;
      // the whole state's family, unless the state names other parts for it
      const own = [...parent.keys()].find((q) => q.name === partName);
      return !own || familyAt(own) ? HELD[family] : null;
    };
    const signalFor = (partName) => (changes[partName] || {}).signal || null;
    // Where the state's family lands: on the part the state names, or on its descendants (a
    // held ring in the one field or button the board draws it in, a focus ring on the one
    // option). A state that names no part for its family holds the whole component.
    const familyAt = (p) => {
      const named = Object.keys(changes).filter((k) => (HELD[changes[k].family] && HELD[changes[k].family] === HELD[family]) || (HELD[family] === 'signal' && changes[k].signal));
      if (!HELD[family]) return false;
      if (!named.length) return true;
      for (let q = p; q; q = parent.get(q)) if (named.includes(q.name)) return true;
      return false;
    };

    // a state that draws skeleton bones sweeps them as core's skeleton group does
    const bonesOn = (ps) => (ps || []).some((q) => (!q.when || q.when.includes(st)) && (((q.drawnAs || q.name) === 'Bone') || bonesOn(q.parts)));
    // an instance of the button pattern
    function button(inst, whole, extra) {
      const pat = props.patterns[inst.pattern];
      const kids = [];
      for (const p of pat.parts) {
        if (!p.optional) continue;
        if (!withOn(inst, p.name)) continue;
        const v = content(C.id, inst.name === 'Button' ? p.name : inst.name, st);
        if (p.kind === 'symbol') kids.push(h('span', { 'data-subpart': p.name, class: 'a-model-icon' }, [glyph(inst.name === 'Button' ? v : (content(C.id, inst.name + ' icon', st) ?? content(C.id, inst.name, st)))]));
        if (p.kind === 'label') kids.push(h('span', { 'data-subpart': p.name }, inst.name === 'Button' ? v : content(C.id, inst.name, st)));
      }
      const labelled = kids.some((k) => k.props['data-subpart'] === 'Label');
      let held = heldFor(inst.name, whole);
      if (held && held === HELD[family] && !familyAt(inst)) held = null;
      const attrs = Object.assign({}, ROLE.action.attrs, {
        class: ['pr-button', VARIANT_CLASS[inst.variant || pat.defaultVariant], labelled ? '' : 'icon-only'].filter(Boolean).join(' '),
        'data-part': inst.name, tabindex: '-1', inert: '',
        'data-prismata-state': held || undefined, 'data-prismata-signal': signalFor(inst.name) || undefined,
        'aria-label': labelled ? undefined : (content(C.id, inst.name + ' name', st) || content(C.id, 'name', st) || C.name),
        // a control drawn at the smallest target (geometry.height: control.minTarget) is that tall, and
        // square only if it never carries a label (a held button keeps its width while it loads)
        style: inst.geometry && inst.geometry.height === 'control.minTarget' ? { blockSize: '44px', minHeight: '44px', paddingBlock: 0, ...(labelled || (inst.with || {}).Label ? {} : { inlineSize: '44px', minWidth: '44px', paddingInline: 0 }) } : inst.layout && inst.layout.height ? { minHeight: inst.layout.height + 'px', minWidth: labelled ? undefined : inst.layout.height + 'px' } : undefined,
      }, extra || {});
      // held: core's loading ring, first in the button, with aria-busy (components.md)
      if (held === 'held') { attrs['aria-busy'] = 'true'; return h(ROLE.action.element, attrs, [h('span', { class: 'pr-loading-ring', 'aria-hidden': 'true' }), h('span', { class: 'pr-button-face' }, kids)]); }
      return h(ROLE.action.element, attrs, [h('span', { class: 'pr-button-face' }, kids)]);
    }

    // the general case: any part, by its kind, surface and form, with what it holds
    const parent = new Map();
    (function walk(ps, up) { for (const q of ps || []) { parent.set(q, up); walk(q.parts, q); } })(C.parts, null);
    const parentOf = (p) => (parent.get(p) || {}).name;
    const kidsOf = (p) => (p.parts || []).filter(on).flatMap(draw);

    // Native controls (web-map NATIVE): the part a control stands at, and the parts it draws
    // with it. A part another element draws is not drawn again.
    const anchors = new Map(), skip = new Set();
    const subtree = (p, out) => { for (const q of (p.parts || []).filter(on)) { const n = typeof q.repeats === 'number' ? q.repeats : 1; for (let k = 0; k < n; k++) out.push(q); subtree(q, out); } return out; };
    (function walk(ps) {
      const live = (ps || []).filter(on);
      for (const rule of NATIVE[C.id] || []) {
        if (rule.whole) { for (const p of live) if (p.name === rule.at) { const c = subtree(p, []); anchors.set(p, { rule, carried: c }); c.forEach((q) => skip.add(q)); } continue; }
        const names = [rule.at].concat(rule.with || []), group = live.filter((p) => names.includes(p.name));
        if (!group.some((p) => p.name === rule.at || p.name === 'Flat well')) continue;
        anchors.set(group[0], { rule, carried: group.slice(1) }); group.slice(1).forEach((q) => skip.add(q));
      }
      for (const p of live) walk(p.parts);
    })(C.parts);
    // Parts core draws as one element (web-map DRAWN_AS): the element stands at the first, carries
    // the others, and holds the siblings that stand inside it.
    const merged = new Map();
    (function walk(ps, up) {
      const live = (ps || []).filter(on);
      for (const rule of DRAWN_AS[C.id] || []) {
        if (rule.within && rule.within !== up) continue; // a rule for one holder's parts (the app shell's sidebar, not its dock)
        const p = live.find((q) => rule.at.includes(q.name)); if (!p) continue;
        const own = subtree(p, []), carried = own.concat(live.filter((q) => q !== p)).filter((q) => rule.with.includes(q.name));
        const held = live.filter((q) => q !== p && (rule.holds || []).includes(q.name));
        merged.set(p, { rule, carried, held }); carried.concat(held).forEach((q) => skip.add(q));
      }
      for (const p of live) walk(p.parts, p.name);
    })(C.parts, null);
    function oneElement(p, { rule, carried, held }) {
      const names = [p.name].concat(carried.map((q) => q.name)), sig = names.map((n) => (changes[n] || {}).signal).find(Boolean);
      const share = rule.role === 'progressbar' ? shareOf(st) : null;
      const attrs = Object.assign({ class: rule.cls, 'data-part': names.join(' + '), 'data-prismata-state': heldFor(p.name, false) || (rule.element && !Object.keys(changes).length ? HELD[family] : null) || undefined, 'data-prismata-signal': sig || undefined }, rule.attrs || {});
      if (rule.role) { attrs.role = rule.role; attrs['aria-label'] = content(C.id, 'name', st) || C.name; } else if (!rule.element) attrs['aria-hidden'] = 'true';
      // a link core draws as one element (the nav link): current and disabled are its attributes
      if ((rule.current || []).includes(st)) attrs['aria-current'] = 'page';
      if ((rule.selected || []).includes(st)) attrs['aria-selected'] = 'true';
      if (rule.pressed) attrs['aria-pressed'] = String(rule.pressed.includes(st));
      if (rule.clsIn && rule.clsIn[st]) attrs.class = `${rule.cls} ${rule.clsIn[st]}`;
      if ((rule.disabled || []).includes(st)) attrs['aria-disabled'] = 'true';
      if (share != null) { attrs['aria-valuenow'] = share; attrs['aria-valuemin'] = 0; attrs['aria-valuemax'] = 100; attrs.style = { '--pr-progress-value': share + '%' }; }
      held.forEach((q) => skip.delete(q));
      // the part the element stands at is drawn inside it when it is one it holds (the nav link's glyph)
      const self = !(rule.holds || []).includes(p.name) ? [] : p.kind === 'symbol' ? [h('span', { class: 'a-model-icon', 'data-subpart': p.name, 'aria-hidden': 'true' }, [glyph(content(C.id, p.name, st) ?? p.drawnAs)])] : p.kind === 'label' ? [words(p, 0)] : [];
      // the words of a label the element carries (the first page's number, inside its shell)
      const said = carried.filter((q) => q.kind === 'label').map((q) => words(q, 0));
      let inside = self.concat(said, held.flatMap(draw), p.parts ? (p.parts.filter((q) => on(q) && !skip.has(q))).flatMap(draw) : []);
      // an element that holds nothing else says its own words (a marked run, gradient text)
      if (!inside.length && content(C.id, p.name, st) != null) inside = [content(C.id, p.name, st)];
      held.forEach((q) => skip.add(q));
      // a button of core's wears its face around what it holds
      if (/\bpr-button\b/.test(rule.cls)) return h(rule.element || 'button', attrs, [h('span', { class: 'pr-button-face' }, inside.filter(Boolean))]);
      return h(rule.element || 'div', attrs, inside.filter(Boolean));
    }
    // A holder draws the faces it begins with (a raised option, a dipped cell, a tag's Haze)
    const FACE = { 'Haze raised': { cls: 'pr-haze raised' }, 'Haze dipped': { cls: 'pr-haze dipped', held: 'dipped' }, Dipped: { held: 'dipped' }, 'Selected tint': { held: 'selected' }, Haze: { cls: 'pr-haze' } };
    function leadingFaces(p) {
      const out = [];
      for (const q of (p.parts || []).filter(on)) { if (q.kind !== 'face' || anchors.has(q)) break; out.push(q); }
      return out;
    }
    const num = (n) => { const m = / (\d+)$/.exec(n || ''); return m ? +m[1] - 1 : 0; };
    const base = (n) => (n || '').replace(/ \d+$/, '');
    function words(p, k) {
      const up = parent.get(p), pn = up && up.name, gp = up && parent.get(up) && parent.get(up).name;
      if (pn && / \d+$/.test(pn)) {
        const col = gp && / \d+$/.test(gp) && /^Column/.test(gp) ? num(gp) * 2 : 0;
        const v = content(C.id, `${gp ? base(gp) + ' ' : ''}${base(pn)}`, st, num(pn) + col) ?? content(C.id, base(pn), st, num(pn) + col);
        // a numbered holder's words may be a list (a row's cells, by repeat) or named by part (a row's monogram and label)
        if (Array.isArray(v)) return v[k || 0];
        if (v && typeof v === 'object') return v[p.name];
        if (v != null) return v;
      }
      // words held one level further out (a key's cap, a tile's caption band, a node's fill)
      if (gp) { const g = content(C.id, base(gp), st, num(gp)); if (g && typeof g === 'object' && !Array.isArray(g) && g[p.name] != null) return g[p.name]; }
      if (pn && content(C.id, `${pn} ${p.name}`, st, k) != null) return content(C.id, `${pn} ${p.name}`, st, k);
      return content(C.id, p.name, st, k) ?? content(C.id, pn, st, k);
    }
    function native(p, info) {
      const { rule, carried } = info, names = [p.name].concat(carried.map((q) => q.name)), has = (n) => names.includes(n);
      const attrs = Object.assign({}, rule.attrs, C.id === 'password-input' && st === 'revealed' ? { type: 'text' } : {}, { 'data-part': names.join(' + '), tabindex: '-1', 'aria-label': content(C.id, 'name', st) || C.name });
      if (HELD[family] === 'quiet') attrs.disabled = '';
      const own = heldFor(p.name, false);
      if (own) attrs['data-prismata-state'] = own;
      if (has('Flat well')) attrs.readonly = '';
      const sig = (changes.Well || changes.Digits || {}).signal;
      if (sig === 'danger') attrs['aria-invalid'] = 'true';
      let kids;
      if (rule.element === 'input' && /checkbox|radio/.test(rule.attrs.type)) {
        const onNow = has('Check') || has('Dot') || has('Tint') || has('Dash') || (rule.attrs.role === 'switch' && st === 'on');
        if (onNow) attrs.checked = '';
        if (has('Dash')) { attrs['aria-checked'] = 'mixed'; attrs.indeterminate = true; }
        // focus rings the part the state names, not a control inside it (the board rings the
        // option, never its radio); convex reaches the control inside the named part
        if (HELD[family] === 'convex' && familyAt(p)) attrs['data-prismata-state'] = 'convex';
        if (HELD[family] === 'focus' && (familyAt(p) && (!Object.keys(changes).some((k) => changes[k].family) || names.some((n) => (changes[n] || {}).family)))) attrs['data-prismata-state'] = 'focus';
      } else if (rule.attrs.type === 'range') {
        const v = p.name === 'End' ? (st === 'collapsed' ? 50 : 75) : C.id === 'range-slider' ? (st === 'collapsed' ? 50 : 30) : C.id === 'color-slider' ? 60 : 60;
        attrs.value = v; attrs.min = 0; attrs.max = 100;
        attrs.style = { '--pr-range-progress': v + '%' };
        // a range: one track, the fill between its two thumbs (build.js sliderCell)
        if (C.id === 'range-slider' && p.name !== 'End') Object.assign(attrs.style, { '--a-lo': (st === 'collapsed' ? 50 : 30) + '%', '--a-hi': (st === 'collapsed' ? 50 : 75) + '%' });
        // the thumb holds the component's family (hover raised, focus ringed) unless a part names its own
        if (!own && HELD[family] && HELD[family] !== 'quiet' && !(C.id === 'range-slider' && family === 'dipped')) attrs['data-prismata-state'] = HELD[family];
      } else if (rule.element === 'button') {
        attrs['aria-pressed'] = String(carried.some((q) => q.name === 'Ring'));
        attrs.style = { '--a-swatch': C.id === 'variant-selector' ? ['#2F3A56', '#C8A27A', '#7A9E87'][num(p.name)] : ['#6E5BFFB3', '#6E5BFF', '#00A3A3', '#F25F5C', '#F2C14ECC'][C.id === 'color-swatch' ? 0 : num(p.name) + 1] };
      } else if (C.id === 'pin-input') {
        attrs.value = has('Text') ? content(C.id, 'Digit', st, num(parentOf(p))) : '';
      } else {
        // the value's words, found as a label's are (a form's second field holds its own)
        const vp = carried.find((q) => q.name === 'Value' || q.name === 'Quantity'), v = vp ? words(vp, 0) ?? '' : '';
        if (showsPlaceholder(C.id, st)) { attrs.placeholder = v; attrs.value = ''; } else attrs.value = v;
        if (rule.element === 'textarea' || rule.element === 'div') { kids = attrs.value ? [attrs.value] : []; delete attrs.value; if (has('Selection')) { const t = kids[0] || '', w = content(C.id, 'Selected', st) || '', i = t.indexOf(w); kids = i < 0 ? [h('mark', { class: 'a-model-selection' }, t)] : [t.slice(0, i), h('mark', { class: 'a-model-selection' }, w), t.slice(i + w.length)]; } }
        if (rule.element === 'select') { kids = [h('option', null, attrs.value || attrs.placeholder)]; delete attrs.value; delete attrs.placeholder; }
      }
      const el = h(rule.element, attrs, kids);
      // a held switch: the baseline's ring between the switch and its label
      if (rule.attrs.role === 'switch' && HELD[family] === 'held') return [el, h('span', { class: 'pr-loading-ring a-model-ring', 'aria-hidden': 'true' })];
      return el;
    }
    function draw(p) {
      if (skip.has(p)) return [];
      const n = typeof p.repeats === 'number' ? p.repeats : 1, out = [];
      for (let k = 0; k < n; k++) out.push(one(p, k));
      return out;
    }
    function one(p, k) {
      if (anchors.has(p)) return native(p, anchors.get(p));
      if (merged.has(p)) return oneElement(p, merged.get(p));
      const faces = p.parts && !p.pattern && p.kind !== 'frame' ? leadingFaces(p) : [];
      faces.forEach((q) => skip.add(q));
      let held = heldFor(p.name, false);
      const extra = faces.map((q) => FACE[q.drawnAs] || {});
      if (!held && faces.some((q) => q.drawnAs === 'Selected tint' || (changes[q.name] || {}).tint === 'selected')) held = 'selected';
      for (const x of extra) if (x.held && !held) held = x.held;
      const place = (PLACE[C.id] || {})[p.name], cls = extra.map((x) => x.cls).filter(Boolean).join(' ');
      const base = { 'data-part': [p.name].concat(faces.map((q) => q.name)).join(' + '), 'data-place': place, 'data-prismata-state': held || undefined, 'data-prismata-signal': (changes[p.name] || {}).signal || undefined, 'data-at': (changes[p.name] || {}).at || undefined };
      // a tour's target and the ring around it: the ring is placed on the target (core's .pr-target-highlight)
      if (p.name === 'Target' && p.pattern && C.parts.some((q) => q.name === 'Highlight')) {
        const hl = C.parts.find((q) => q.name === 'Highlight'); skip.add(hl);
        return h('span', { class: 'a-model-target' }, [button(p, false), h('span', { class: 'pr-target-highlight', 'data-part': hl.name, 'aria-hidden': 'true' })]);
      }
      if (p.pattern) return button(p, false);
      if (p.standIn === 'scene' || p.standIn === 'page') {
        const s = STAND_IN.scene;
        // the page: the scene with no control on it (an open palette covers it; an affix's page has none)
        if (p.standIn === 'page') return h('div', Object.assign({ class: 'a-model-scene pr-plastic' }, base), [h('div', { class: 'pr-resin a-model-scene-card' }, [h('div', { class: 'pr-haze' }, [h('strong', null, s.title), h('span', null, s.body)])])]);
        return h('div', Object.assign({ class: 'a-model-scene pr-plastic' }, base), [h('div', { class: 'pr-resin a-model-scene-card' }, [h('div', { class: 'pr-haze' }, [h('strong', null, s.title), h('span', null, s.body)])]), h('button', { type: 'button', class: 'pr-button primary a-model-scene-action', tabindex: '-1', inert: '', 'aria-hidden': 'true' }, [h('span', { class: 'pr-button-face' }, s.action)])]);
      }
      if (p.standIn === 'anchor') return h('a', Object.assign({ href: '#', class: 'a-model-anchor', tabindex: '-1' }, base), STAND_IN.anchor.text);
      switch (p.kind) {
        case 'scrim': return h('div', Object.assign({ class: 'pr-overlay a-model-scrim', 'aria-hidden': 'true' }, base));
        case 'frame': {
          // a layout component's outline (07 Layout: "Region / Cell") and the viewport it sits in:
          // no material, a dashed outline that shows the layout
          if (/^Region \//.test(p.drawnAs || '') || (p.name === 'Viewport' && p.surface !== 'frost')) return h('div', Object.assign({ class: `a-model-outline a-model-${p.name === 'Viewport' ? 'viewport' : p.drawnAs.slice(9).toLowerCase().replace(/[^a-z]+/g, '-')}` }, base), kidsOf(p).filter(Boolean));
          // a frame drawn only to clip what it holds, with no material of its own (a collapse part-way)
          if (p.drawnAs === 'Clip' && !p.surface) { const cring = heldFor(p.name, false) === 'held' ? [h('span', { class: 'pr-loading-ring a-model-frame-ring', 'aria-hidden': 'true' })] : []; return h('div', Object.assign({ class: 'a-model-clip', 'aria-busy': cring.length ? 'true' : undefined }, base), kidsOf(p).filter(Boolean).concat(cring)); }
          const cells = (p.parts || []).some((q) => /^Cell /.test(q.name)) ? ' a-model-cells' : '';
          const fc = p.surface === 'resin' ? 'pr-resin panel' : FRAME_CLASS[p.surface] || 'pr-frost';
          // a frame the held state names (a status bar syncing) carries core's ring, shown because it is busy
          const fring = heldFor(p.name, false) === 'held' ? [h('span', { class: 'pr-loading-ring a-model-frame-ring', 'aria-hidden': 'true' })] : [];
          return h('div', Object.assign({ class: `${fc} a-model-frame${cells} ${cls}`.trim(), 'aria-busy': fring.length ? 'true' : undefined }, base), kidsOf(p).filter(Boolean).concat(fring));
        }
        // a dialog's Haze is core's own reading surface, which keeps the dialog from drawing a second one
        case 'pad': if ((parent.get(p) || {}).surface === 'dialog') return h('div', Object.assign({ class: 'pr-dialog-reading a-model-fill' }, base), kidsOf(p));
          // a fill the held state names carries core's loading ring (a filter group while it loads)
          return h('div', Object.assign({ class: (p.surface === 'stone' ? 'pr-stone' : p.surface === 'bubble' ? 'pr-bubble own' : 'pr-haze') + ' a-model-fill' + (p.form === 'raised' ? ' raised' : p.form === 'dipped' ? ' dipped' : '') }, base), kidsOf(p).concat((changes[p.name] || {}).family === 'held' ? [h('span', { class: 'pr-loading-ring a-model-ring', 'aria-hidden': 'true' })] : []));
        case 'label':
          // a held file row: core's ring before the name (build.js fileRow)
          if (p.name === 'Name' && HELD[family] === 'held' && familyAt(p)) return h('span', Object.assign({ class: 'a-model-label a-model-file' }, base), [h('span', { class: 'pr-loading-ring a-model-ring', 'aria-hidden': 'true' }), words(p, k)]);
          // a held row (the tree's loading child): core's ring before its words
          if ((changes[parentOf(p)] || {}).family === 'held' && (parent.get(p) || {}).kind === 'segment') return h('span', Object.assign({ class: 'a-model-label a-model-file' }, base), [h('span', { class: 'pr-loading-ring a-model-ring', 'aria-hidden': 'true' }), words(p, k)]);
          return h(p.type === 'label' ? 'strong' : 'span', Object.assign({ class: ['a-model-label'].concat(((n) => (n === 'item' ? [] : ['a-model-' + n]))((p.drawnAs || p.name).toLowerCase().replace(/[^a-z]+/g, '-'))).join(' ') }, base), words(p, k));
        case 'symbol': return h('span', Object.assign({ class: 'a-model-icon' }, base), [glyph(content(C.id, p.name, st) ?? p.drawnAs)]);
        case 'mark':
          if (p.name === 'Unread mark') return h('span', Object.assign({ class: 'pr-unread-mark', role: 'img', 'aria-label': 'Unread' }, base));
          if ((p.drawnAs || p.name) === 'Bone') return h('span', Object.assign({ class: 'pr-skeleton-item a-model-bone', 'aria-hidden': 'true' }, base));
          if (METER[p.name] && C.id === 'meter-group') return h('span', Object.assign({ class: 'pr-meter-segment', style: { '--pr-meter-value': METER[p.name] + '%' } }, base));
          if (p.drawnAs === 'Mark / star') {
            // as build.js ratingCell draws it: the first n filled in the primary, a half star after
            // them when partial or read only, the hover face or the dipped patch under the fourth
            const n = { empty: 0, hover: 4, pressed: 4, filled: 4 }[st] ?? 3, half = (st === 'partial' || st === 'read-only') && k === n;
            const under = (st === 'hover' || st === 'pressed') && k === 3 ? (st === 'hover' ? 'convex' : 'dipped') : undefined;
            return h('span', Object.assign({}, base, { class: 'a-model-star', 'data-on': half ? 'half' : String(k < n), 'data-under': under, 'data-prismata-state': under }), half ? [glyph('star'), h('span', { class: 'a-model-star-half' }, [glyph('star')])] : [glyph('star')]);
          }
          // A held ring is core's loading ring, not a drawing of one: the arc part holds a
          // .pr-loading-ring and is busy, so core's [aria-busy=true] > .pr-loading-ring shows and
          // turns it with its own comet and track. The track part stays as the ring's footprint.
          if (p.name === 'Progress arc') return h('span', Object.assign({ class: 'a-model-mark a-model-progress-arc', 'aria-hidden': 'true', 'aria-busy': 'true' }, base), [h('span', { class: 'pr-loading-ring' })]);
          return h('span', Object.assign({ class: p.name === 'Arrow' ? 'pr-overlay-arrow a-model-arrow' : `a-model-mark a-model-${p.name.toLowerCase().replace(/\s+/g, '-')}`, 'aria-hidden': 'true' }, base));
        case 'segment': {
          const hold = (p.parts || []).some((q) => anchors.has(q) && anchors.get(q).rule.hold) ? (p.parts.find((q) => anchors.has(q)) && anchors.get(p.parts.find((q) => anchors.has(q))).rule.hold) : null;
          const inner = kidsOf(p).filter(Boolean);
          // a digit is a field of its own: core's shell, the native control its well
          if (hold) return h(hold, Object.assign({}, base, { class: hold === 'label' ? 'a-model-choice' : 'pr-field-shell a-model-digit', 'data-prismata-signal': (changes.Digits || {}).signal || undefined }), inner);
          if (/^Tag/.test(p.name)) return h('span', Object.assign({}, base, { class: `${cls} a-model-tag`.trim() }), inner);
          // a segment of a plane is one of core's buttons in its .pr-group
          // the dock's destinations are core's dock buttons: plain, pressed when selected
          if (C.id === 'dock' || ((parent.get(p) || {}).parts || []).some((q) => q.drawnAs === 'Stone')) return h('button', Object.assign({ type: 'button', tabindex: '-1', inert: '', 'aria-pressed': String(base['data-prismata-state'] === 'selected') }, base), inner);
          if ((parentOf(p) === undefined || parentOf(p) === 'Plane') && C.parts[0] && C.parts[0].name === 'Plane') {
            // the model gives a drawn segment's width (Button group: three 68pt cells, the label centred)
            const w = (p.layout || {}).width;
            return h('button', Object.assign({ type: 'button', class: 'pr-button a-model-segment', tabindex: '-1', inert: '', role: 'radio', 'aria-checked': String(base['data-prismata-state'] === 'selected') }, base, w ? { style: Object.assign({}, base.style, { inlineSize: `${w}px`, minInlineSize: `${w}px`, paddingInline: 0 }) } : {}), [h('span', { class: 'pr-button-face' }, inner)]);
          }
          return h('button', Object.assign({ type: 'button', class: `pr-bare a-model-item ${cls}`.trim(), tabindex: '-1', inert: '' }, base), inner.length ? inner : content(C.id, p.name, st, k));
        }
        case 'shell': {
          // a shell with a Stone backing is core's dock (the app shell's, when narrow)
          const stone = (p.parts || []).find((q) => q.drawnAs === 'Stone');
          if (stone) return h('div', Object.assign({}, base, { class: 'pr-dock', 'data-part': [p.name].concat((p.parts || []).filter((q) => q.kind === 'sheen').map((q) => q.name)).join(' + '), role: 'group', 'aria-label': content(C.id, 'name', st) || C.name }), [h('div', { class: 'pr-dock-inner', 'data-part': stone.name }, (p.parts || []).filter((q) => on(q) && q !== stone && q.kind !== 'sheen').flatMap(draw).filter(Boolean))]);
          // data display's shells (06): a shell with its light is core's button (a badge's host, a
          // calendar's arrows, a code block's copy); a status shell is core's status; any other
          // shell outside a field is core's Resin control (a badge, a handle, a marker)
          if (SHELL_AS.has(C.id) && !(p.surface === 'field')) {
            const lit = (p.parts || []).filter((q) => q.kind === 'sheen' || (q.kind === 'pad' && q.name === 'Pad'));
            const rest = (p.parts || []).filter((q) => on(q) && !lit.includes(q)).flatMap(draw).filter(Boolean);
            const dp = [base['data-part']].concat(lit.map((q) => q.name)).join(' + ');
            // a tool's own shell inside a plane's segment: the segment is already core's button
            if ((parent.get(p) || {}).kind === 'segment') return h('span', Object.assign({}, base, { class: 'a-model-tool-shell', 'data-part': dp }), rest);
            if (lit.some((q) => q.kind === 'sheen')) return h('button', Object.assign({}, base, { type: 'button', class: `pr-button ${(p.parts || []).some((q) => q.kind === 'label') ? '' : 'icon-only'} a-model-shell`.trim(), 'data-part': dp, tabindex: '-1', inert: '', 'aria-label': p.name }), [h('span', { class: 'pr-button-face' }, rest)]);
            return h('span', Object.assign({}, base, { class: `${p.surface === 'status' ? 'pr-status' : 'pr-control'} a-model-shell`, 'data-part': dp }), rest);
          }
          // the overflow list's trigger while its menu is open: core's quiet button, dipped
          if (p.name === 'Open trigger') return h('button', Object.assign({}, base, { type: 'button', class: 'pr-button quiet', tabindex: '-1', inert: '', 'aria-expanded': 'true', 'data-prismata-state': 'dipped' }), [h('span', { class: 'pr-button-face' }, kidsOf(p).filter(Boolean))]);
          const whole = heldFor(p.name, false) || (familyAt(p) ? HELD[family] : undefined) || undefined, sig = (changes.Well || {}).signal;
          const kind = C.id === 'chip' ? 'pr-resin-haze a-model-chip' : ['angle-slider', 'knob'].includes(C.id) ? 'pr-field-shell a-model-dial' : 'pr-field-shell block';
          // The well spans the shell, as the baseline draws it: a glyph before the value and the
          // parts after it (a stepper, a chevron, the eye) sit over the native control's ends.
          let kids = kidsOf(p).filter(Boolean);
          const at = kids.findIndex((v) => /(^| )(Well|Flat well|Postcode well)( |$)/.test(String((v.props || {})['data-part'] || '')) && (v.type !== 'div' || /pr-editor/.test(String(v.props.class || ''))));
          if (at >= 0) {
            const leads = ['Search', 'Swatch'], after = kids.slice(at + 1), trail = after.filter((v) => !leads.includes(v.props['data-part']));
            // held: core's loading ring where the leading glyph stands (the baseline's held field)
            const lead = HELD[family] === 'held' && familyAt(p) ? [h('span', { class: 'pr-loading-ring', 'aria-hidden': 'true' })] : after.filter((v) => leads.includes(v.props['data-part']));
            // the caret the model draws in focus, at the start of the value (a native caret shows only with real focus)
            const caret = /(^| )Caret( |$)/.test(kids[at].props['data-part'] || '') ? [h('span', { class: 'a-model-caret', 'aria-hidden': 'true' })] : [];
            if (caret.length) lead.push(...caret);
            kids = kids.slice(0, at).concat(h('span', { class: 'a-model-wellbox', style: { '--a-lead': lead.length, '--a-trail': trail.filter((v) => v.props['data-part'] && !/Divider/.test(v.props['data-part'])).length } }, [kids[at]].concat(lead.length ? [h('span', { class: 'a-model-lead' }, lead)] : [], trail.length ? [h('span', { class: 'a-model-trail' }, trail)] : [])));
          }
          return h('span', Object.assign({}, base, { class: `${kind} ${cls}`.trim(), 'aria-busy': whole === 'held' ? 'true' : undefined, 'data-prismata-state': base['data-prismata-state'] || (whole === 'signal' ? undefined : whole), 'data-prismata-signal': sig || undefined }), kids);
        }
        case 'well': {
          if (p.name === 'Symbol well') return h('span', Object.assign({ class: 'pr-symbol-well' }, base), kidsOf(p).filter(Boolean));
          // held: core's loading ring first (components.md); a signal marks the well's edge
          // a Haze dipped well (the model's surface and level) is core's dipped Haze, as the boards draw it
          const sig = (changes[p.name] || {}).signal, ring = HELD[family] === 'held' && familyAt(p) ? [h('span', { class: 'pr-loading-ring', 'aria-hidden': 'true' })] : [];
          return h('div', Object.assign({ class: `${p.surface === 'haze' && p.level === 'dipped' ? 'pr-haze dipped' : 'pr-well'} a-model-well a-model-${C.id}-well`, 'aria-busy': ring.length ? 'true' : undefined, 'data-prismata-signal': sig || undefined }, base), ring.concat(kidsOf(p).filter(Boolean)));
        }
        case 'track': return h('div', Object.assign({ class: 'a-model-track' }, base), kidsOf(p).filter(Boolean));
        case 'thumb': return h('span', Object.assign({ class: 'a-model-thumb', 'aria-hidden': 'true' }, base));
        case 'face': return h('div', Object.assign({ class: (FACE[p.drawnAs] || {}).cls || 'pr-haze' }, base));
        case 'divider': return h('hr', Object.assign({ class: 'a-model-divider' }, base));
        default: {
          // the helper line: its glyph beside its words, in the signal's ink when the state names one
          const sig = p.name === 'Helper' ? Object.values(changes).map((x) => x.signal).find(Boolean) : null;
          return h('div', Object.assign({ class: `a-model-region a-model-${p.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, style: sig ? { color: `var(--pr-${sig}-ink)` } : (changes[p.name] || {}).at === 'end' ? { order: 9 } : undefined }, base), kidsOf(p).filter(Boolean));
        }
      }
    }

    // A chart is a drawing: its parts stand where the board draws them (tools/chart-geometry.mjs
    // reads 08 Charts), each part one element in the model's order, wearing core's materials
    // (Resin, Haze, Frost) and core's tokens for its ink. Each paint is given for both modes as
    // the boards draw them (--bl/--bd background, --kl/--kd stroke, --il/--id ink, --cl/--cd a
    // gradient stop); hub.css picks the mode's. A hover face or a focus ring the board draws is
    // drawn where it stands, on the part the state names.
    function chartFlat(G, D) {
      const LEAF = ['frame', 'shell', 'pad', 'face', 'sheen', 'well', 'track', 'thumb', 'mark', 'label', 'symbol', 'divider', 'scrim'];
      const geo = G.leaves.slice(), dark = D && D.leaves.length === geo.length ? D.leaves : geo, items = [];
      let gi = 0, gid = 0;
      const box = (g) => ({ position: 'absolute', left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px', opacity: g.opacity });
      const radius = (g) => (g.r === 'round' ? '50%' : g.r ? g.r + 'px' : undefined);
      const pair = (style, v, l, d) => { if (l == null) return style; style['--' + v + 'l'] = l; if (d != null && d !== l) style['--' + v + 'd'] = d; return style; };
      const linear = (gr, deg) => gr && `linear-gradient(${deg}deg, ${gr.stops.map(([o, c]) => `${c} ${o}%`).join(', ')})`;
      // an angular gradient, as Sketch draws one: clockwise from nine o'clock
      const conic = (gr) => gr && `conic-gradient(from -90deg, ${gr.stops.map(([o, c]) => `${c} ${o}%`).join(', ')})`;
      const svg = (g, d) => {
        const id = `a-g-${C.id}-${st}-${gid++}`, kids = [];
        if (g.gradient) kids.push(h('defs', null, [h('linearGradient', { id, x1: g.gradient.from[0], y1: g.gradient.from[1], x2: g.gradient.to[0], y2: g.gradient.to[1] }, g.gradient.stops.map(([o, c], k) => h('stop', { offset: o + '%', style: pair({}, 'c', c, d.gradient && d.gradient.stops[k] ? d.gradient.stops[k][1] : c) })))]));
        const style = {};
        if (g.gradient) style.fill = `url(#${id})`; else pair(style, 'f', g.fill || 'none', d.fill || 'none');
        if (g.stroke) pair(style, 'k', g.stroke[0], d.stroke && d.stroke[0]);
        kids.push(h('path', { d: g.d, style, 'stroke-width': g.stroke ? g.stroke[1] : undefined, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        return h('svg', { width: g.w, height: g.h, viewBox: `0 0 ${g.w || 1} ${g.h || 1}`, overflow: 'visible', 'aria-hidden': 'true' }, kids);
      };
      const deco = (g, d) => {
        const style = Object.assign(box(g), { borderRadius: radius(g), pointerEvents: 'none' });
        if (g.name === 'Focus core') Object.assign(style, { border: 'var(--pr-focus-core-width, 2px) solid var(--pr-focus-core, var(--pr-primary))' });
        else if (g.name === 'Focus halo') Object.assign(style, { boxShadow: 'var(--pr-focus-ring)' });
        // a raised Haze the hover draws is core's raised Haze
        else if (g.name === 'Haze raised') return h('span', { class: 'pr-haze raised a-chart-layer', 'aria-hidden': 'true', style });
        else { pair(style, 'b', g.gradient ? linear(g.gradient, 180) : g.fill, d.gradient ? linear(d.gradient, 180) : d.fill); pair(style, 's', g.shadow, d.shadow); }
        return h('span', { class: `a-chart-layer a-chart-${g.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, 'aria-hidden': 'true', style });
      };
      const leaf = (p, g, d) => {
        const base = { 'data-part': p.name, 'data-prismata-state': heldFor(p.name, false) || undefined };
        if (!g) return h('span', Object.assign({ class: 'a-chart-missing' }, base));
        const style = Object.assign(box(g), { borderRadius: radius(g) });
        const mat = g.name === 'Resin' ? 'pr-resin panel' : g.name === 'Frost' ? 'pr-frost' : /^Haze/.test(g.name) ? 'pr-haze' : '';
        if (mat) return h('div', Object.assign({ class: `${mat} a-chart-material`, style }, base));
        if (g.text != null) return h('span', Object.assign({ class: 'a-chart-text', style: pair(Object.assign(style, { fontSize: g.size + 'px', fontWeight: g.weight, textAlign: g.align, lineHeight: g.h + 'px', whiteSpace: 'nowrap' }), 'i', g.ink, d.ink) }, base), g.text);
        if (g.d) return h('span', Object.assign({ class: 'a-chart-shape', style }, base), [svg(g, d)]);
        if (g.gradient) pair(style, 'b', linear(g.gradient, 90), d.gradient ? linear(d.gradient, 90) : undefined);
        else if (g.fill) pair(style, 'b', g.fill, d.fill);
        // a stroke drawn inside the shape (Sketch's inside border); an angular gradient's ring is a
        // conic paint masked to the stroke's width
        if (g.strokeGradient) { pair(style, 'b', conic(g.strokeGradient), d.strokeGradient && conic(d.strokeGradient)); style['--ring'] = g.stroke[1] + 'px'; return h('span', Object.assign({ class: 'a-chart-mark a-chart-ring', style, 'aria-hidden': 'true' }, base)); }
        if (g.stroke) { pair(style, 'k', g.stroke[0], d.stroke && d.stroke[0]); style['--kw'] = g.stroke[1] + 'px'; }
        return h('span', Object.assign({ class: 'a-chart-mark', style, 'aria-hidden': 'true' }, base));
      };
      const take = () => { while (gi < geo.length && geo[gi].layer) { items.push(deco(geo[gi], dark[gi])); gi++; } return gi < geo.length ? [geo[gi], dark[gi++]] : []; };
      (function walk(ps) {
        for (const p of ps || []) {
          if (!on(p)) continue;
          const n = typeof p.repeats === 'number' ? p.repeats : 1;
          for (let k = 0; k < n; k++) {
            if (LEAF.includes(p.kind)) { const [g, d] = take(); items.push(leaf(p, g, d)); }
            else items.push(h('span', { class: 'a-chart-group', 'data-part': p.name, 'data-prismata-state': heldFor(p.name, false) || undefined, hidden: '' }));
            walk(p.parts);
          }
        }
      })(C.parts);
      while (gi < geo.length) { if (geo[gi].layer) items.push(deco(geo[gi], dark[gi])); gi++; }
      return h('div', { class: 'a-chart', 'data-component': C.id, 'data-state': st, 'data-held': HELD[family] || undefined, role: 'img', 'aria-label': (items.find((v) => v.props && v.props['data-part'] === 'Chart title') || {}).children || C.name, style: { position: 'relative', width: G.w + 'px', height: G.h + 'px' } }, items);
    }

    return () => {
      const G = (CHART_GEO[C.id] || {})[st];
      if (G && G.light) return chartFlat(G.light, G.dark);
      const parts = C.parts.filter(on);
      if (!C.parts.length) return h('p', { class: 'a-model-hidden', 'data-part': '(nothing drawn)' }, 'Nothing of its own is drawn');
      if (!parts.length) return h('p', { class: 'a-model-hidden', 'data-part': '(not shown)' }, 'Not shown');
      const plane = parts.find((p) => p.name === 'Plane' && p.pattern);
      const shellPlane = parts[0] && parts[0].name === 'Plane' && parts[0].kind === 'shell' ? parts[0] : null;
      if (shellPlane) {
        // core's .pr-group draws the plane, its light and the hairlines between its segments
        // a plane that holds its destinations (the dock, bottom navigation) draws them the same way
        const inside = (shellPlane.parts || []).filter(on), all = inside.concat(parts.slice(1));
        const rest = all.filter((p) => p.kind !== 'sheen');
        // a plane with a Stone backing is core's dock: the backing holds the destinations
        const backing = rest.find((p) => p.drawnAs === 'Stone');
        // a panel the strip opens (the tabs' Frost panel) stands below the plane, not in it
        const below = rest.filter((p) => p.kind === 'frame' && !inside.includes(p));
        if (below.length) {
          const strip = rest.filter((p) => !below.includes(p));
          return h('div', { class: 'a-model-column' }, [h('div', { class: 'pr-group a-model-plane', 'data-part': ['Plane'].concat(all.filter((p) => p.kind === 'sheen').map((p) => p.name)).join(' + '), role: 'tablist', 'aria-label': content(C.id, 'name', st) || C.name }, strip.flatMap(draw).filter(Boolean))].concat(below.flatMap(draw).filter(Boolean)));
        }
        // destinations core draws as its own entries (bottom navigation) stand on a plain Resin plane
        if (DRAWN_AS[C.id]) return h('div', { class: 'pr-resin a-model-plane', 'data-part': ['Plane'].concat(all.filter((p) => p.kind === 'sheen').map((p) => p.name)).join(' + '), role: 'group', 'aria-label': content(C.id, 'name', st) || C.name }, rest.flatMap(draw).filter(Boolean));
        if (backing) return h('div', { class: 'pr-dock', 'data-part': ['Plane'].concat(all.filter((p) => p.kind === 'sheen').map((p) => p.name)).join(' + '), role: 'group', 'aria-label': content(C.id, 'name', st) || C.name }, [h('div', { class: 'pr-dock-inner', 'data-part': backing.name }, rest.filter((p) => p !== backing).flatMap(draw).filter(Boolean))]);
        return h('div', { class: 'pr-group a-model-plane', 'data-part': ['Plane'].concat(all.filter((p) => p.kind === 'sheen').map((p) => p.name)).join(' + '), role: 'radiogroup', 'aria-label': content(C.id, 'name', st) || C.name, 'data-quiet': HELD[family] === 'quiet' ? '' : undefined }, rest.flatMap(draw).filter(Boolean));
      }
      if (parts.length === 1 && parts[0].pattern) return button(parts[0], true);
      if (plane) {
        // one shared plane: the container draws it, and the hairlines between its controls
        const kids = parts.filter((p) => p !== plane && p.kind !== 'divider').map((p) => {
          if (p.kind === 'segment') {
            const inner = (p.parts || [])[0], held = heldFor(p.name, false);
            const label = inner && inner.kind === 'symbol' ? glyph(content(C.id, p.name, st)) : h('span', { 'data-subpart': 'Label' }, content(C.id, p.name, st));
            // a labelled segment takes the width the model gives it (Button group: three 68pt cells; the split button's action, 120)
            const w = !(inner && inner.kind === 'symbol') && (p.layout || {}).width;
            return h('button', { type: 'button', class: 'pr-button' + (inner && inner.kind === 'symbol' ? ' icon-only' : ''), 'data-part': p.name, tabindex: '-1', inert: '', style: w ? { inlineSize: `${w}px`, minInlineSize: `${w}px`, paddingInline: 0 } : undefined, 'data-prismata-state': held || undefined, 'aria-label': inner && inner.kind === 'symbol' ? p.name : undefined }, [h('span', { class: 'pr-button-face' }, [label])]);
          }
          return h('span', { class: 'a-model-text', 'data-part': p.name }, content(C.id, p.name, st));
        });
        const held = heldFor('Plane', false) || (HELD[family] === 'quiet' ? 'quiet' : null);
        return h(ROLE.container.element, Object.assign({}, ROLE.container.attrs, { class: PLANE_CLASS, 'data-part': 'Plane', 'aria-label': content(C.id, 'name', st) || C.name, 'data-prismata-state': held || undefined }), kids);
      }
      // a column of instances (the speed dial)
      if (parts.every((p) => p.pattern)) return h('div', { class: 'a-model-column', 'data-part': '(column)' }, parts.map((p) => button(p, !p.when)));
      const signal = Object.values(changes).map((x) => x.signal).find(Boolean);
      // anything else, laid out as the model says: layered over the first part, or in a column
      return h('div', { class: [`a-model-${C.layout.direction}`, (C.id === 'skeleton' && st === 'loading') || bonesOn(C.parts) ? 'pr-skeleton' : ''].filter(Boolean).join(' '), style: C.role === 'status' && signal ? { '--a-signal-ink': `var(--pr-${signal}-ink)` } : undefined, 'data-component': C.id, 'data-state': st, 'data-held': HELD[family] || undefined, 'data-empty': showsPlaceholder(C.id, st) ? '' : undefined, 'data-quiet': HELD[family] === 'quiet' && !Object.values(changes).some((x) => x.family === 'quiet') ? '' : undefined, role: (ROLE[C.role] || {}).attrs?.role, 'aria-label': content(C.id, 'name', st) || C.name }, parts.flatMap(draw).filter(Boolean));
    };
  },
};
</script>
