"""The page shell: header, section navigation, on-this-page rail and footer.

Every page renders through `document()`, so the site index below is the only
description of what the site contains. A second copy of this markup drifts,
and the navigation then points at anchors half the site does not have.

The site is organised as a specimen book. The front page sets the system at
full scale, plate by plate; every other page belongs to one section, and a
section is what the header's tabs, the section navigation and the footer all
read from this one list.
"""
import html
import re

# The site index. Paths are relative to the site root; `document()` rewrites
# them for the page being generated. Each section is (key, label, pages), and
# each page is (path, label, abstract). The abstract is one line, written for
# the section navigation's landing cards and the search results.
SECTIONS = [
    ('foundations', 'Foundations', [
        ('docs/principles.html', 'Principles',
         'What the system is for, and the decisions everything else follows from.'),
        ('docs/colors.html', 'Colour',
         'Six authored palettes, contextual colour and the contrast every pair clears.'),
        ('docs/tokens.html', 'Tokens',
         'The DTCG source, its generated forms and every published value.'),
        ('docs/icons.html', 'Icons',
         'About a thousand icons, one stroke, one grid.'),
        ('docs/accessibility.html', 'Accessibility',
         'Focus, forced colours, reduced effects and what the checks do not cover.'),
    ]),
    ('materials', 'Materials', [
        ('docs/materials.html', 'Materials',
         'Plastic, Frost and Resin, and the three specials that sit beside them.'),
    ]),
    ('components', 'Components', [
        ('docs/components.html', 'Components',
         'How each component wears the materials, state by state.'),
        ('docs/catalogue.html', 'Catalogue',
         'Every component Prismata specifies, by category.'),
        ('docs/motion-components.html', 'Component motion',
         'The motion each component plays, and when it plays it.'),
    ]),
    ('motion', 'Motion', [
        ('docs/motion.html', 'Motion',
         'Recipes, springs and the rule that nothing moves at rest.'),
        ('motion.html', 'Motion studies',
         'Every recipe, playable, at your speed.'),
    ]),
    ('platforms', 'Platforms', [
        ('platforms.html', 'Platforms',
         'The component libraries that implement Prismata, and where each stands.'),
        ('docs/adoption.html', 'Adoption',
         'Install, build, theme, and the bar a platform library has to clear.'),
    ]),
    ('evidence', 'Evidence', [
        ('verification/report.html', 'Verification',
         'What was checked, how, and what the checks do not cover.'),
    ]),
]

# Pages that belong to no section: the front page and the Playground, which the
# header offers as its one action.
UNSECTIONED = {'index.html': 'Prismata', 'playground.html': 'Playground'}

# Where the library sits inside the site. The library is its own folder at the
# repository root and is not part of the website, so the build copies it in
# here; `website/vendor/` is generated and ignored.
CORE = 'vendor/@prismata/core'
ICON = CORE + '/assets/icon.svg'
SPRITE = CORE + '/assets/icons.svg'

# Loaded by every page. Order matters: tokens define the theme the rest reads.
BASE_STYLES = [f'{CORE}/assets/prismata-theme.css', f'{CORE}/assets/prismata.css', 'assets/site.css',
               'assets/hub.css']
# `modality.js` starts by itself and sets `data-prismata-modality` on the
# document, which Prismata's focus rings read: a ring for the keyboard, none for
# a click. A page without it draws a ring on every click.
BASE_SCRIPTS = [f'{CORE}/assets/core/modality.js',
                f'{CORE}/assets/tokens.js', f'{CORE}/assets/prismata.js', f'{CORE}/assets/core/state.js',
                f'{CORE}/assets/core/preferences.js', f'{CORE}/assets/core/spring.js',
                'assets/motion-shaders.js', 'assets/menu.js', 'assets/search-index.js', 'assets/hub.js']
# Cache-busted together, because the pill focus recipe spans both files.
CONTROLS = 'v=selection-pill-1'
DESCRIPTION = ('Prismata, the design system for Meridian Digital products: tokens, materials, '
               'motion and components, with the evidence for each.')
REPOSITORY = 'https://github.com/boomerbowser/prismata'
# Prismata React's documentation site. Core's registry records it too, from
# the core release after 3.1.0; the footer links it on every page meanwhile.
REACT_DOCS = 'https://prismata-react.vercel.app'


def prefix_for(path):
    """How many levels up the site root is, from a page at `path`."""
    return '../' * path.count('/')


def rel(prefix, target):
    """Rewrite a site-root-relative path for a page nested at `path`."""
    return prefix + target


def section_of(path):
    for key, label, pages in SECTIONS:
        for target, _, _ in pages:
            if target == path:
                return key, label, pages
    return None, None, []


def flat_pages():
    """Every sectioned page in reading order, for previous and next."""
    return [(target, label) for _, _, pages in SECTIONS for target, label, _ in pages]


# Core's `search` icon (assets/icons/search.svg), inlined: the sprite carries
# only the site's thirteen symbols, and an <img> could not take currentColor.
SEARCH_ICON = ('<svg class="hub-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" '
               'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
               'stroke-linejoin="round"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>')


def wordmark(prefix):
    return (f'<a class="wordmark" href="{rel(prefix, "index.html")}" aria-label="Prismata, home">'
            '<span class="mark" aria-hidden="true"><svg aria-hidden="true" focusable="false" '
            f'viewBox="0 0 24 24"><use href="{rel(prefix, SPRITE)}#prismata"/></svg></span>'
            '<span class="wordmark-name">prismata</span></a>')


def header(path):
    prefix = prefix_for(path)
    current, _, _ = section_of(path)
    tabs = []
    for key, label, pages in SECTIONS:
        mark = ' aria-current="true"' if key == current else ''
        tabs.append(f'<a class="pr-nav-item hub-tab" href="{rel(prefix, pages[0][0])}"{mark}>'
                    f'{html.escape(label)}</a>')
    playground = ' aria-current="page"' if path == 'playground.html' else ''
    return (
        '<header class="hub-header pr-frost">'
        '<div class="hub-header-inner">'
        f'{wordmark(prefix)}'
        '<nav class="hub-tabs pr-scroll-frost pr-scroll-x" aria-label="Sections">' + ''.join(tabs) + '</nav>'
        '<div class="hub-actions">'
        '<button class="pr-nav-item hub-search-open" type="button" data-search-open '
        'aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K">'
        f'{SEARCH_ICON}<span class="hub-search-label">Search</span>'
        '<kbd class="hub-kbd" aria-hidden="true">⌘K</kbd></button>'
        f'<a class="pr-button primary hub-playground" href="{rel(prefix, "playground.html")}"{playground}>'
        'Playground</a>'
        '<button class="pr-control menu-toggle" type="button" id="menu-toggle" '
        'aria-expanded="false" aria-controls="site-menu">Menu</button>'
        '</div></div></header>'
    )


def section_nav(path):
    """The current section's pages, then every other section, so the narrow
    layout's menu (the same element, opened by the toggle) reaches the whole
    site."""
    prefix = prefix_for(path)
    current, _, _ = section_of(path)
    groups = []
    for key, label, pages in SECTIONS:
        items = []
        for target, page_label, _ in pages:
            mark = ' aria-current="page"' if target == path else ''
            items.append(f'<a class="pr-nav-item menu-item" href="{rel(prefix, target)}"{mark}>'
                         f'{html.escape(page_label)}</a>')
        here = ' data-current-section' if key == current else ''
        groups.append(f'<div class="menu-section"{here}>'
                      f'<h2 class="menu-heading" id="menu-{key}">{html.escape(label)}</h2>'
                      f'<div class="menu-group" role="group" aria-labelledby="menu-{key}">'
                      + ''.join(items) + '</div></div>')
    playground = ' aria-current="page"' if path == 'playground.html' else ''
    start = ('<div class="menu-section menu-start"><div class="menu-group">'
             f'<a class="pr-nav-item menu-item" href="{rel(prefix, "index.html")}">Home</a>'
             f'<a class="pr-nav-item menu-item" href="{rel(prefix, "playground.html")}"{playground}>Playground</a>'
             '</div></div>')
    return ('<nav class="site-menu pr-frost pr-scroll-frost" id="site-menu" aria-label="Pages">'
            + start + ''.join(groups) + '</nav>')


HEADING = re.compile(r'<h2 id="([^"]+)">(.*?)</h2>', re.S)


def contents(content):
    """The on-this-page rail, from the page's own second-level headings. A page
    with fewer than three has nothing to navigate and gets no rail."""
    found = [(ident, re.sub(r'<[^>]+>', '', text)) for ident, text in HEADING.findall(content)]
    if len(found) < 3:
        return ''
    items = ''.join(f'<li><a href="#{ident}">{html.escape(html.unescape(text))}</a></li>'
                    for ident, text in found)
    return ('<aside class="hub-rail pr-scroll-frost" aria-labelledby="rail-heading">'
            '<p class="hub-rail-heading" id="rail-heading">On this page</p>'
            f'<ol class="hub-rail-list">{items}</ol></aside>')


def pager(path):
    order = flat_pages()
    targets = [t for t, _ in order]
    if path not in targets:
        return ''
    prefix = prefix_for(path)
    i = targets.index(path)
    links = []
    if i > 0:
        t, label = order[i - 1]
        links.append(f'<a class="hub-pager-link previous" href="{rel(prefix, t)}" rel="prev">'
                     f'<span class="hub-pager-dir">Previous</span><span>{html.escape(label)}</span></a>')
    if i < len(order) - 1:
        t, label = order[i + 1]
        links.append(f'<a class="hub-pager-link next" href="{rel(prefix, t)}" rel="next">'
                     f'<span class="hub-pager-dir">Next</span><span>{html.escape(label)}</span></a>')
    return '<nav class="hub-pager" aria-label="Previous and next pages">' + ''.join(links) + '</nav>'


def footer(path, version, notes):
    prefix = prefix_for(path)
    columns = []
    for key, label, pages in SECTIONS:
        links = ''.join(f'<li><a href="{rel(prefix, t)}">{html.escape(l)}</a></li>' for t, l, _ in pages)
        columns.append(f'<div class="hub-footer-column"><h2 class="hub-footer-heading">{html.escape(label)}</h2>'
                       f'<ul>{links}</ul></div>')
    extra = ''.join(f'<li><a href="{rel(prefix, href) if not href.startswith("http") else href}">'
                    f'{html.escape(label)}</a></li>' for href, label in notes)
    return (
        '<footer class="site-footer hub-footer">'
        '<div class="hub-footer-mast">'
        f'{wordmark(prefix)}'
        '<p>The design system for Meridian Digital products.</p>'
        '</div>'
        '<div class="hub-footer-columns">' + ''.join(columns) + '</div>'
        '<div class="hub-footer-base">'
        f'<p>Built against <code>@prismata/core</code> {html.escape(version)}. Meridian Digital, Inc.</p>'
        f'<ul class="hub-footer-links">{extra}<li><a href="{REACT_DOCS}">Prismata React documentation</a></li><li><a href="{REPOSITORY}">Source on GitHub</a></li></ul>'
        '</div></footer>'
    )


SEARCH_DIALOG = (
    '<dialog class="pr-dialog hub-search" aria-labelledby="hub-search-title" data-search>'
    '<form method="dialog" class="hub-search-form" role="search">'
    '<h2 class="hub-search-title" id="hub-search-title">Search Prismata</h2>'
    '<div class="pr-field-shell hub-search-field">'
    '<input class="pr-input" type="search" id="hub-search-input" name="q" autocomplete="off" '
    'placeholder="A page, a section or a term" aria-describedby="hub-search-hint" '
    'aria-controls="hub-search-results" aria-autocomplete="list">'
    '</div>'
    '<p class="hub-search-hint" id="hub-search-hint">Arrow keys move through the results; Enter opens one.</p>'
    '<ul class="hub-search-results" id="hub-search-results" role="listbox" aria-label="Results"></ul>'
    '<p class="hub-search-empty" hidden>Nothing matches. Try a material, a component or a token name.</p>'
    '</form></dialog>'
)


def document(*, title, path, content, description=DESCRIPTION, styles=(), scripts=(),
             head_extra='', tail='', footer_note=None, footer_link=None,
             main_class='doc-body', skip='Skip to content', version='', layout=None):
    """Render a complete page. `path` is where the page lives under the site root.

    `layout` is 'home' (the specimen book's front page, full width), 'wide' (an
    interactive page that needs the whole container) or, by default, 'doc': the
    section navigation, a reading column and the on-this-page rail.
    """
    prefix = prefix_for(path)
    if layout is None:
        layout = 'home' if path == 'index.html' else ('wide' if main_class == 'site-main' else 'doc')
    css = ''.join(f'<link rel="stylesheet" href="{rel(prefix, s)}">'
                  for s in list(BASE_STYLES) + list(styles))
    js = ''.join(f'<script src="{rel(prefix, s)}" defer></script>'
                 for s in list(BASE_SCRIPTS) + list(scripts))
    notes = []
    if footer_link:
        notes.append(footer_link)
    if not version and footer_note:
        found = re.search(r'Prismata (\d+\.\d+\.\d+)', footer_note)
        version = found.group(1) if found else ''
    page_title = title if title == 'Prismata' else f'{title}, Prismata'

    if layout == 'home':
        body = f'<main id="main" class="{main_class} hub-home">{content}</main>'
    elif layout == 'wide':
        body = (f'<div class="site-layout hub-wide">{section_nav(path)}'
                f'<main id="main" class="{main_class}">{content}</main></div>')
    else:
        rail = contents(content)
        body = (f'<div class="site-layout hub-doc{" has-rail" if rail else ""}">{section_nav(path)}'
                f'<main id="main" class="{main_class}">{content}{pager(path)}</main>{rail}</div>')

    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="color-scheme" content="light dark">'
        f'<meta name="description" content="{html.escape(description)}">'
        f'<title>{html.escape(page_title)}</title>'
        f'<link rel="icon" href="{rel(prefix, ICON)}" type="image/svg+xml">'
        f'{css}'
        f'<link rel="stylesheet" href="{rel(prefix, "assets/controls.css")}?{CONTROLS}">'
        f'{js}'
        f'<script src="{rel(prefix, "assets/controls.js")}?{CONTROLS}" defer></script>'
        f'{head_extra}'
        '</head>'
        f'<body class="hub-body" data-root="{prefix or "./"}" data-layout="{layout}">'
        f'<a class="skip" href="#main">{html.escape(skip)}</a>'
        '<div class="shell">'
        f'{header(path)}'
        f'{body}'
        f'{footer(path, version, notes)}'
        '</div>'
        f'{SEARCH_DIALOG}'
        f'{tail}'
        '</body></html>'
    )
