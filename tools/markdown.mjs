/* The specification's markdown, rendered to the HTML the site has always shown.
 *
 * The specification ships inside @prismata/core as markdown and was first
 * rendered by Python-Markdown. Its anchors are linked from the library's own
 * registry, from Prismata React's documentation and from this site's search
 * index, so the renderer changed and the output did not: headings keep
 * Python-Markdown's ids, a document table keeps its scroll wrapper, and an
 * element marked `markdown="1"` still has its contents rendered.
 */
import MarkdownIt from 'markdown-it';

/* Python-Markdown's `toc` slug: compatibility-decompose, drop what is not
   ASCII, drop what is not a word character, a space or a hyphen, then join on
   hyphens. A repeated slug takes `_1`, `_2`. */
function slugger() {
  const seen = new Set();
  return (text) => {
    let slug = text.normalize('NFKD').replace(/[^\x00-\x7f]/g, '')
      .replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[-\s]+/g, '-');
    if (seen.has(slug) || !slug) {
      const base = slug;
      let n = 1;
      const [, stem, count] = /^(.*)_(\d+)$/.exec(base) || [];
      if (stem !== undefined) { slug = stem; n = Number(count) + 1; }
      const root = stem !== undefined ? stem : base;
      while (seen.has(`${root}_${n}`)) n += 1;
      slug = `${root}_${n}`;
    }
    seen.add(slug);
    return slug;
  };
}

function renderer() {
  const md = new MarkdownIt({ html: true, linkify: false, typographer: false });
  /* A heading's id is the slug of its text as rendered, markup removed. */
  md.core.ruler.push('heading-ids', (state) => {
    const slug = state.env.slug;
    state.tokens.forEach((token, i) => {
      if (token.type !== 'heading_open') return;
      const text = state.tokens[i + 1].children
        .filter((child) => child.type === 'text' || child.type === 'code_inline')
        .map((child) => child.content).join('');
      token.attrSet('id', slug(text));
    });
  });
  /* Only a document's own tables scroll. One written as HTML inside an example
     belongs to the example and never reaches these rules. */
  md.renderer.rules.table_open = () => '<div class="pr-table-scroll"><table class="pr-table">\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  return md;
}

/* `md_in_html`: the contents of an element carrying `markdown="1"` are
   markdown. Each such element is rendered on its own and put back, the
   attribute removed, which is what Python-Markdown's extension does. */
const MARKED = /<(\w+)([^>]*?)\smarkdown="(?:1|block)"([^>]*)>/;

function expand(text, md, env) {
  let out = '';
  let rest = text;
  for (;;) {
    const open = MARKED.exec(rest);
    if (!open) return out + rest;
    const [whole, tag, before, after] = open;
    const from = open.index + whole.length;
    /* The matching close, counting nested elements of the same name. */
    const walker = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
    walker.lastIndex = from;
    let depth = 1;
    let close;
    while ((close = walker.exec(rest))) {
      depth += close[1] ? -1 : 1;
      if (depth === 0) break;
    }
    if (!close) return out + rest;
    const inner = expand(rest.slice(from, close.index), md, env);
    const dedented = inner.replace(/^\n+|\s+$/g, '');
    out += `${rest.slice(0, open.index)}<${tag}${before}${after}>\n\n`
      + `${dedented}\n\n</${tag}>`;
    rest = rest.slice(close.index + close[0].length);
  }
}

const LIBRARY_RELATIVE = /(?<=\.\.\/)(?:core\/)?(assets|tokens|licenses|exports)\//g;

/* The package's links are written relative to itself: `../assets/…` from
   `docs/`. One, the icon gallery's manifest, is written `../core/assets/…`,
   relative to the library's repository, and resolves nowhere once installed;
   it is taken to mean the same place. */

/** Render one specification file. `core` is where the site serves the library
 *  from, which is where the package's own relative links have to point. */
export function renderSpecification(source, core) {
  const text = source.replace(LIBRARY_RELATIVE, (_, part) => `${core}/${part}/`);
  const title = text.split('\n', 1)[0].replace(/^# /, '');
  const md = renderer();
  const env = { slug: slugger() };
  return { title, html: md.render(expand(text, md, env), env) };
}
