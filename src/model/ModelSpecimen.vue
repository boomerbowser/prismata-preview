<script>
/* One component in one state, drawn from Prismata's component model (5A).
 *
 * The parts, their order, which appear in the state and what the state changes in each come
 * from the published model; how each is drawn on the web comes from web-map.js. Every drawn
 * part carries data-part with its name in the model (and a label or glyph inside a control,
 * data-subpart), so tools/verify-specimens.mjs can
 * compare the page with the model. */
import { h } from 'vue';
import { ROLE, VARIANT_CLASS, PLANE_CLASS, HELD, GLYPHS, content } from './web-map.mjs';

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
      if (g.sprite) return h('svg', { 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 24 24', class: 'a-model-glyph' }, [h('use', { href: `${props.base}vendor/@prismata/core/assets/icons.svg#${g.sprite}` })]);
      return h('span', { 'aria-hidden': 'true', class: 'a-model-glyph', innerHTML: props.icons[g.file] });
    };
    // the state a part is held in: its own change, else the component's family
    const heldFor = (partName, whole) => {
      const ch = changes[partName];
      if (ch && ch.family) return HELD[ch.family];
      if (ch && ch.tint === 'selected') return 'selected';
      if (ch && ch.signal) return 'signal';
      return whole ? HELD[family] : null;
    };
    const signalFor = (partName) => (changes[partName] || {}).signal || null;

    // an instance of the button pattern
    function button(inst, whole, extra) {
      const pat = props.patterns[inst.pattern];
      const kids = [];
      for (const p of pat.parts) {
        if (!p.optional) continue;
        if (!withOn(inst, p.name)) continue;
        const v = content(C.id, inst.name === 'Button' ? p.name : inst.name, st);
        if (p.kind === 'symbol') kids.push(h('span', { 'data-subpart': p.name, class: 'a-model-icon' }, [glyph(inst.name === 'Button' ? v : (content(C.id, inst.name, st)))]));
        if (p.kind === 'label') kids.push(h('span', { 'data-subpart': p.name }, inst.name === 'Button' ? v : content(C.id, inst.name, st)));
      }
      const labelled = kids.some((k) => k.props['data-subpart'] === 'Label');
      const held = heldFor(inst.name, whole);
      const attrs = Object.assign({}, ROLE.action.attrs, {
        class: ['pr-button', VARIANT_CLASS[inst.variant || pat.defaultVariant], labelled ? '' : 'icon-only'].filter(Boolean).join(' '),
        'data-part': inst.name, tabindex: '-1', inert: '',
        'data-prismata-state': held || undefined, 'data-prismata-signal': signalFor(inst.name) || undefined,
        'aria-label': labelled ? undefined : (content(C.id, 'name', st) || C.name),
        style: inst.layout && inst.layout.height ? { minHeight: inst.layout.height + 'px', minWidth: labelled ? undefined : inst.layout.height + 'px' } : undefined,
      }, extra || {});
      // held: core's loading ring, first in the button, with aria-busy (components.md)
      if (held === 'held') { attrs['aria-busy'] = 'true'; return h(ROLE.action.element, attrs, [h('span', { class: 'pr-loading-ring', 'aria-hidden': 'true' }), h('span', { class: 'pr-button-face' }, kids)]); }
      return h(ROLE.action.element, attrs, [h('span', { class: 'pr-button-face' }, kids)]);
    }

    return () => {
      const parts = C.parts.filter(on);
      if (!parts.length) return h('p', { class: 'a-model-hidden', 'data-part': '(not shown)' }, 'Not shown');
      const plane = parts.find((p) => p.name === 'Plane' && p.pattern);
      if (parts.length === 1 && parts[0].pattern) return button(parts[0], true);
      if (plane) {
        // one shared plane: the container draws it, and the hairlines between its controls
        const kids = parts.filter((p) => p !== plane && p.kind !== 'divider').map((p) => {
          if (p.kind === 'segment') {
            const inner = (p.parts || [])[0], held = heldFor(p.name, false);
            const label = inner && inner.kind === 'symbol' ? glyph(content(C.id, p.name, st)) : h('span', { 'data-subpart': 'Label' }, content(C.id, p.name, st));
            return h('button', { type: 'button', class: 'pr-button' + (inner && inner.kind === 'symbol' ? ' icon-only' : ''), 'data-part': p.name, tabindex: '-1', inert: '', 'data-prismata-state': held || undefined, 'aria-label': inner && inner.kind === 'symbol' ? p.name : undefined }, [h('span', { class: 'pr-button-face' }, [label])]);
          }
          return h('span', { class: 'a-model-text', 'data-part': p.name }, content(C.id, p.name, st));
        });
        const held = heldFor('Plane', false) || (HELD[family] === 'quiet' ? 'quiet' : null);
        return h(ROLE.container.element, Object.assign({}, ROLE.container.attrs, { class: PLANE_CLASS, 'data-part': 'Plane', 'aria-label': content(C.id, 'name', st) || C.name, 'data-prismata-state': held || undefined }), kids);
      }
      // a column of instances (the speed dial)
      return h('div', { class: 'a-model-column', 'data-part': '(column)' }, parts.map((p) => (p.pattern ? button(p, !p.when) : null)));
    };
  },
};
</script>
