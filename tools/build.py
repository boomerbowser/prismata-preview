"""Render the website from the specification it installed.

Every page (the overview, the playground, the motion studies and the ten
specification pages) is generated here and wrapped by `shell.py`. The
specification markdown ships inside `@prismata/core` and is read from the
copy `assemble-site.mjs` places under `website/vendor/@prismata/core/docs/`.
What is hand-authored here is the front page (`tools/home.py`) and the body fragments
under `website/src/pages/`.
"""
from pathlib import Path
import html, json, re, subprocess, sys
import markdown
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import shell

# The library and the website are separate folders at the repository root.
# `ROOT` addresses the repository; `SITE` addresses the website, and every page
# this script writes belongs to the website.
SITE = ROOT / 'website'

# The library is a dependency. Its tokens, its catalogue, its specification
# sections and its theme CSS are built in the library's own repository and ship
# in the package; this repository renders what it installed and builds nothing
# of Prismata's. A token value that looks wrong here is wrong in @prismata/core
# and cannot be corrected from this side.
subprocess.run(['node', 'tools/assemble-site.mjs'], cwd=ROOT, check=True)

# Assets the interactive pages need on top of the shared base. These lists are the
# whole definition of what each page loads, so they are kept beside each other: a page
# that loses one renders without error and stops working. `validate.py` fails on any
# asset under `assets/` that no page references, which catches a dropped entry here.
INTERACTIVE = ['assets/vendor/prismata-engines.js?v=modal-cleanup-1', 'assets/motion-catalog.js',
               # The shared preset module must load before motion.js, which reads it.
               f'{shell.CORE}/assets/core/presets.js', f'{shell.CORE}/assets/motion.js',
               'assets/motion-interactions.js']
PAGE_ASSETS = {
    'playground': {'styles': [f'{shell.CORE}/assets/motion.css'],
                   'scripts': INTERACTIVE + ['assets/site.js']},
    # The motion studies page is the suite: its own layout, the preview player and the
    # suite chrome. Without these three the page renders as unstyled, unplayable markup.
    'motion': {'styles': [f'{shell.CORE}/assets/motion.css', 'assets/motion-suite.css'],
               'scripts': INTERACTIVE + ['assets/motion-preview.js',
                                         'assets/motion-suite.js?v=pill-focus-2']},
}


def fragment(name):
    p = SITE / 'src/pages' / name
    return p.read_text().strip() if p.exists() else ''


# The specification is the library's: it ships inside @prismata/core and the
# site renders the copy it installed. Links in that markdown are written
# relative to the package (`../assets/icons.svg` resolves inside
# @prismata/core wherever it sits), and the site is where they have to become
# site paths, because the package cannot know what a website calls the folder
# it put the library in.
SPEC = SITE / shell.CORE / 'docs'
LIBRARY_RELATIVE = re.compile(r'(?<=\.\./)(assets|tokens|licenses|exports)/')


def render_markdown(path):
    """Markdown to HTML, with tables wrapped so wide ones scroll rather than
    overflow the page. `md_in_html` lets a live specimen be written as plain
    HTML in the markdown source and still contain formatted prose."""
    text = LIBRARY_RELATIVE.sub(lambda m: f'{shell.CORE}/{m.group(1)}/', path.read_text())
    title = text.splitlines()[0].removeprefix('# ')
    body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'toc', 'md_in_html'])
    # Only wrap real document tables. A table inside an example belongs to the
    # example, and wrapping it would change what the example demonstrates.
    # The opening and the closing tag are wrapped together, as one match. The
    # library's catalogue writes its own tables already wrapped, with a class
    # on the tag, and closing every `</table>` separately gave each of those a
    # second `</div>`: it closed the page's layout after the first entry, and
    # the rest of the chapter rendered outside it with no gutter or header.
    body = re.sub(r'<table>((?:(?!</?table\b).)+)</table>',
                  r'<div class="pr-table-scroll"><table class="pr-table">\1</table></div>', body, flags=re.S)
    return title, body


# The version of Prismata this site was built against: the installed package's.
# Every footer states it, so the site never names a version it does not show.
VERSION = json.loads((ROOT / 'node_modules/@prismata/core/package.json').read_text())['version']


def libraries_section():
    """Prismata's component libraries, from the installed registry, with the
    version each has published (resolved by tools/library-versions.mjs)."""
    registry = json.loads((SITE / shell.CORE / 'tokens/libraries.json').read_text())['libraries']
    versions = json.loads((SITE / 'src/library-versions.json').read_text())['packages']
    rows = []
    for lib in registry:
        built = lib['status'] == 'built'
        status = f"Built ({lib['stage']})" if built and lib.get('stage') else ('Built' if built else 'Planned')
        version = versions.get(lib['package']) if lib.get('package') else None
        package = (f'<a href="{html.escape(lib["registry"])}"><code>{html.escape(lib["package"])}</code></a>'
                   if lib.get('package') else 'Not yet published')
        if lib.get('documentation'):
            docs = f'<a href="{html.escape(lib["documentation"])}">Documentation</a>'
        elif lib.get('repository'):
            docs = f'<a href="{html.escape(lib["repository"])}">Repository</a>; no documentation website yet'
        else:
            docs = 'Not yet'
        rows.append(f'<tr><td>{html.escape(lib["framework"])}</td><td>{html.escape(lib.get("name") or "Not yet named")}</td>'
                    f'<td>{status}</td><td>{package}</td><td>{html.escape(version) if version else "Not published"}</td><td>{docs}</td></tr>')
    return ('<h2 id="component-libraries">Component libraries</h2>'
            f'<p>Prismata is implemented for each platform by its own library. This site is built against '
            f'<code>@prismata/core</code> {html.escape(VERSION)}; each version below is the one its package has published. '
            'The list is <code>@prismata/core/libraries</code>.</p>'
            '<div class="pr-table-scroll"><table class="pr-table"><thead><tr><th>Platform</th><th>Library</th><th>Status</th>'
            '<th>Package</th><th>Version</th><th>Documentation</th></tr></thead><tbody>'
            + ''.join(rows) + '</tbody></table></div>')


built = []

# 1. The specification pages.
for p in sorted(SPEC.glob('*.md')):
    title, content = render_markdown(p)
    (SITE / 'docs' / f'{p.stem}.html').write_text(shell.document(
        title=title, path=f'docs/{p.stem}.html', content=content,
        styles=[f'{shell.CORE}/assets/motion.css'], scripts=['assets/docs.js'],
        skip='Skip to specification', version=VERSION,
        footer_link=(f'{shell.CORE}/docs/{p.name}', 'Specification source')))
    built.append(f'docs/{p.stem}.html')

# 2. The front page: Prismata set as a specimen book (tools/home.py). The
# motion plate plays real recipes, so it loads the motion runtime.
import home  # noqa: E402
versions = json.loads((SITE / 'src/library-versions.json').read_text())['packages']
(SITE / 'index.html').write_text(shell.document(
    title='Prismata', path='index.html', content=home.page(VERSION, versions),
    styles=[f'{shell.CORE}/assets/motion.css'], scripts=['assets/docs.js'] + INTERACTIVE,
    # Fragments never reach the server, so an inbound link to the old
    # index.html#playground anchor can only be forwarded in the page.
    head_extra='<script>if(location.hash&&/^#(playground|workbench|palettes|foundations|content-blending|supporting-materials|components|media-and-text|accessibility|adoption|specification)$/.test(location.hash))'
               'location.replace("playground.html"+location.hash);</script>',
    version=VERSION, footer_link=('verification/report.html', 'Verification report')))
built.append('index.html')

# 2b. Platforms: the libraries that implement Prismata, from the installed
# registry, with the version each has published.
platforms = ('<h1>Platforms</h1><p>Prismata is one specification with a library for each platform. '
             'A library takes every token, material and motion recipe from <code>@prismata/core</code> '
             'and defines none of its own; the bar it has to clear is in '
             '<a href="docs/adoption.html">Adoption</a>.</p>' + libraries_section())
(SITE / 'platforms.html').write_text(shell.document(
    title='Platforms', path='platforms.html', content=platforms,
    scripts=['assets/docs.js'], skip='Skip to the platforms', version=VERSION,
    footer_link=(f'{shell.CORE}/tokens/libraries.json', 'Library registry')))
built.append('platforms.html')

# 3. The interactive pages, from hand-authored body fragments.
for name, title in [('playground', 'Playground'), ('motion', 'Motion studies')]:
    (SITE / f'{name}.html').write_text(shell.document(
        title=title, path=f'{name}.html', content=fragment(f'{name}.html'),
        styles=PAGE_ASSETS[name]['styles'], scripts=PAGE_ASSETS[name]['scripts'],
        main_class='site-main', tail=fragment(f'{name}.tail.html'), version=VERSION,
        footer_link=('verification/report.html', 'Verification report')))
    built.append(f'{name}.html')

# 4. The search index: every page and each of its second-level headings, read
# back from the pages just written, so search finds exactly what the site has.
entries = []
titles = dict(shell.UNSECTIONED)
for _, section, pages in shell.SECTIONS:
    for target, label, abstract in pages:
        titles[target] = label
for target in built:
    page_html = (SITE / target).read_text()
    _, section, _ = shell.section_of(target)
    label = titles.get(target, target)
    entries.append({'t': label, 'p': target, 's': section or 'Start', 'k': 'page'})
    main = page_html.split('<main', 1)[-1].split('</main>', 1)[0]
    for ident, text in re.findall(r'<h2 id="([^"]+)"[^>]*>(.*?)</h2>', main, re.S):
        clean = html.unescape(re.sub(r'<[^>]+>', '', text)).strip()
        if clean:
            entries.append({'t': clean, 'p': f'{target}#{ident}', 's': label, 'k': 'section'})
(SITE / 'assets/search-index.js').write_text(
    '/* Generated by tools/build.py from the built pages. Do not edit. */\n'
    'window.PRISMATA_SEARCH=' + json.dumps(entries, separators=(',', ':')) + ';\n')

print(f'Rendered {len(built)} pages through one shell, against the installed library.')
