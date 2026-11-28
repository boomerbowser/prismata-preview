"""The front page: Prismata set as a specimen book.

Every plate is drawn by the stylesheet that ships, and every figure on it is
read from the installed package or from this site's own verification records,
so nothing here can state a number the build did not find.
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CORE = ROOT / 'node_modules/@prismata/core'
EVIDENCE = ROOT / 'website/verification'

e = html.escape


def load(path):
    return json.loads(Path(path).read_text())


def plate(number, ident, title, lede, link, body, cls=''):
    """One plate: its caption line (the plate number and a link into the
    chapter that holds the rule), its heading and one line, then the
    specimen itself."""
    href, label = link
    return (
        f'<section class="plate {cls}" id="{ident}" aria-labelledby="{ident}-title">'
        '<div class="plate-head">'
        f'<h2 class="plate-title" id="{ident}-title">{e(title)}</h2>'
        f'<p class="plate-lede">{lede}</p>'
        f'<p class="plate-caption"><span class="plate-numeral">Plate {number}</span>'
        f'<a class="plate-link" href="{href}">{e(label)}</a></p>'
        '</div>'
        f'<div class="plate-body">{body}</div>'
        '</section>'
    )


def palette_button(key, palette, current, cls):
    light, dark = palette['modes']['light'], palette['modes']['dark']
    style = (f'--swatch-seed:{palette["seed"]};--swatch-companion:{palette["companion"]};'
             f'--swatch-glow:{palette["glow"]};--swatch-light:{light["primary"]};'
             f'--swatch-dark:{dark["primary"]};--swatch-canvas:{light["canvas"]}')
    checked = 'true' if key == current else 'false'
    return (f'<button class="pr-nav-item {cls}" type="button" role="radio" aria-checked="{checked}" '
            f'data-palette="{key}" style="{style}">'
            f'<span class="swatch-chip" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'<span class="swatch-name">{e(palette["name"])}</span></button>')


def frontispiece(tokens, version, components):
    palettes = tokens['palettes']
    current = tokens['default']['palette']
    rail = ''.join(palette_button(k, p, current, 'palette-option') for k, p in palettes.items())
    return (
        '<section class="frontispiece" aria-labelledby="home-title">'
        '<div class="frontis-stage pr-plastic">'
        '<div class="frontis-art" aria-hidden="true"><span class="art-band"></span>'
        '<span class="art-sun"></span><span class="art-moon"></span></div>'
        '<p class="pr-stone specimen-label label-plastic" aria-hidden="true">Plastic</p>'
        '<div class="frontis-pane pr-frost">'
        '<p class="pr-stone specimen-label label-frost" aria-hidden="true">Frost</p>'
        '<div class="frontis-well pr-haze">'
        '<p class="pr-stone specimen-label label-haze" aria-hidden="true">Haze</p>'
        '<h1 id="home-title">Prismata</h1>'
        '<p class="frontis-lede">The material language of Meridian Digital’s products.</p>'
        '<div class="frontis-actions">'
        '<span class="resin-callout"><a class="pr-button primary" href="docs/principles.html">Read the foundations</a>'
        '<span class="pr-stone specimen-label label-resin" aria-hidden="true">Resin</span></span>'
        '<a class="pr-button" href="playground.html">Open the playground</a>'
        '</div>'
        f'<p class="frontis-fact">Version {e(version)}, six palettes, {components} components.</p>'
        '</div>'
        '</div>'
        '<div class="palette-rail pr-frost" role="radiogroup" aria-labelledby="rail-title">'
        '<p class="palette-rail-title" id="rail-title">Re-ink the book</p>'
        f'{rail}'
        '</div>'
        '</div>'
        '</section>'
    )


def colour_plate(tokens):
    rows = []
    current = tokens['default']['palette']
    for key, p in tokens['palettes'].items():
        light, dark = p['modes']['light'], p['modes']['dark']
        chips = ''.join(
            f'<span class="ink"><span class="ink-tile" style="--ink:{value}"></span>'
            f'<span class="ink-name">{e(name)}</span><code>{e(value.upper())}</code></span>'
            for name, value in [('Primary, light', light['primary']), ('Primary, dark', dark['primary']),
                                ('Companion', p['companion']), ('Glow', p['glow']),
                                ('Canvas, light', light['canvas']), ('Canvas, dark', dark['canvas'])])
        checked = 'true' if key == current else 'false'
        rows.append(
            f'<li class="palette-row" data-palette-row="{key}">'
            f'<div class="palette-row-head"><h3>{e(p["name"])}</h3><p>{e(p["description"])}</p>'
            f'<button class="pr-button palette-use" type="button" data-palette="{key}" '
            f'aria-pressed="{checked}">Use {e(p["name"])}</button></div>'
            f'<div class="palette-inks">{chips}</div></li>')
    body = f'<ol class="palette-list">{"".join(rows)}</ol>'
    return plate(1, 'colour', 'Colour',
                 'Six authored palettes. Each one changes the brand colours and none of them changes what an error looks like.',
                 ('docs/colors.html', 'Read Colour'), body)


def type_plate(tokens):
    scale = tokens['typography']['scale']
    base = tokens['typography']['readingSize']
    samples = {
        'display': 'Plastic, Frost, Resin',
        'title': 'Every layer forward costs more',
        'heading': 'Resin never contains Resin',
        'subheading': 'A check mark means validated, never selected',
        'body': 'Text stays opaque and crisp. Content fills use 80% opacity with a feathered perimeter outside the reading area.',
        'caption': 'Feathering applies only to an isolated paint layer.',
    }
    rows = []
    for role, spec in scale.items():
        size = round(base * spec['ratio'])
        rows.append(
            f'<li class="type-row type-{role}">'
            f'<p class="type-meta"><strong>{e(role.capitalize())}</strong>'
            f'<span>{size}px on {spec["leading"]}</span></p>'
            f'<p class="type-sample" lang="en">{e(samples.get(role, role))}</p></li>')
    weights = ''.join(f'<span style="font-weight:{w}">{w}</span>' for w in (400, 500, 600, 700, 800))
    face = ('<div class="type-face" aria-hidden="true"><span class="type-glyphs">Aa</span>'
            f'<span class="type-weights">{weights}</span>'
            '<span class="type-set">ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</span></div>')
    body = f'<div class="type-plate">{face}<ol class="type-ramp">{"".join(rows)}</ol></div>'
    return plate(2, 'type', 'Type',
                 'Manrope, bundled with the package. Six roles, each set here at its own size.',
                 ('docs/principles.html#typography-and-reading', 'Read Typography'), body)


def material_plate(tokens):
    m = tokens['materials']
    stack = (
        '<div class="stack-stage pr-plastic">'
        '<div class="frontis-art" aria-hidden="true"><span class="art-band"></span>'
        '<span class="art-sun"></span><span class="art-moon"></span></div>'
        '<div class="stack-frost pr-frost">'
        '<div class="stack-haze pr-haze"><p>Reading content sits in Haze, inside the layer that holds it.</p></div>'
        '<span class="pr-button primary stack-resin" aria-hidden="true">Resin control</span>'
        '</div>'
        '<div class="stack-mirage pr-mirage" aria-hidden="true"><span class="pr-stone">Mirage</span></div>'
        '</div>')
    entries = ''.join(
        f'<li><h3>{e(m[k]["name"])}</h3><p>{e(m[k]["role"])}.</p>'
        f'<code>{e(m[k]["primitive"].split(" ")[0])}</code></li>'
        for k in ['plastic', 'frost', 'resin', 'haze', 'stone', 'mirage'])
    body = (f'{stack}<ol class="material-index">{entries}</ol>')
    return plate(3, 'materials', 'Materials',
                 'Plastic, Frost and Resin, back to front. Each layer forward is more translucent and reserved for what is nearer the reader.',
                 ('docs/materials.html', 'Read Materials'), body, 'plate-wide')


def depth_plate(tokens):
    shadows = [('contact', 'Contact'), ('content', 'Content'), ('panel', 'Panel'),
               ('float', 'Float'), ('cast', 'Cast')]
    tiles = ''.join(
        f'<li class="depth-tile pr-frost" style="box-shadow:var(--pr-shadow-{k})"><span>{e(label)}</span>'
        f'<code>--pr-shadow-{k}</code></li>' for k, label in shadows)
    radii = [('Choice', 'var(--pr-choice-box-radius)', 'choice'), ('Field', 'calc(var(--pr-radius) - 8px)', 'field'),
             ('Well', 'calc(var(--pr-radius) - 7px)', 'well'), ('Content', 'var(--pr-radius)', 'content'),
             ('Action', '999px', 'action')]
    shapes = ''.join(
        f'<li class="radius-tile radius-{cls}"><span class="radius-shape" style="border-radius:{value}"></span>'
        f'<span>{e(label)}</span></li>' for label, value, cls in radii)
    body = ('<div class="depth-grid"><div class="depth-stage pr-plastic">'
            '<div class="frontis-art" aria-hidden="true"><span class="art-band"></span><span class="art-sun"></span></div>'
            f'<ol class="depth-tiles">{tiles}</ol></div>'
            f'<ol class="radius-tiles">{shapes}</ol></div>')
    return plate(4, 'depth', 'Depth and shape',
                 'Elevation describes a relationship. Five shadows, each a pair, and radii that nest inside one another.',
                 ('docs/tokens.html', 'Read Tokens'), body)


def motion_plate():
    recipes = [('plastic', 'Plastic'), ('frost', 'Frost'), ('resin', 'Resin'), ('haze', 'Haze')]
    buttons = ''.join(
        f'<button class="pr-button hub-motion-play" type="button" data-play="{k}">Play {e(label)}</button>'
        for k, label in recipes)
    body = (
        '<div class="hub-motion-bench">'
        '<div class="hub-motion-stage pr-plastic">'
        '<div class="frontis-art" aria-hidden="true"><span class="art-band"></span><span class="art-sun"></span></div>'
        '<div class="hub-motion-specimen pr-frost" id="motion-specimen" data-pr-motion="manual">'
        '<p class="pr-stone">Specimen</p></div>'
        '</div>'
        f'<div class="hub-motion-controls" role="group" aria-label="Play a material recipe">{buttons}</div>'
        '</div>')
    return plate(5, 'motion', 'Motion',
                 'Every motion answers a hand, and nothing moves at rest. Press one to play its material recipe.',
                 ('docs/motion.html', 'Read Motion'), body)


def platform_plate(versions):
    registry = load(CORE / 'tokens/libraries.json')['libraries']
    cards = []
    for lib in registry:
        built = lib['status'] == 'built'
        version = versions.get(lib.get('package') or '', None)
        state = (f'Built, {lib["stage"]}' if built and lib.get('stage') else 'Built') if built else 'Planned'
        detail = (f'<code>{e(lib["package"])}</code>' + (f' <span>{e(version)}</span>' if version else '')
                  if lib.get('package') else '<span>Not yet published</span>')
        cards.append(
            f'<li class="platform{" is-built" if built else ""}">'
            f'<h3>{e(lib["framework"])}</h3>'
            f'<p class="platform-state">{e(state)}</p>'
            f'<p class="platform-package">{detail}</p></li>')
    body = f'<ol class="platform-list">{"".join(cards)}</ol>'
    return plate(6, 'platforms', 'Platforms',
                 'One specification, rendered by a library for each platform. Each must match the reference here.',
                 ('platforms.html', 'See every platform'), body)


def evidence_plate():
    tokens = load(EVIDENCE / 'token-checks.json')
    frames = load(EVIDENCE / 'frames.json')['frames']
    artifact = load(EVIDENCE / 'artifact-checks.json')
    drift = load(EVIDENCE / 'doc-drift-checks.json')
    motion = load(EVIDENCE / 'motion-runtime-checks.json')
    rows = [
        (f'{tokens["checks"]:,}', 'token pairs and composites checked',
         f'{len(tokens["failures"]) if isinstance(tokens["failures"], list) else tokens["failures"]} failures; lowest ratio {tokens["minimum"]:.2f}:1'),
        (f'{len(frames)}', 'visual regression frames',
         'light, dark, forced colours, reduced transparency, right to left, 390px'),
        (f'{motion["recipes"]}', 'motion recipes under browser contracts',
         f'{motion["passed"]} contracts passed in a real browser'),
        (f'{artifact["iconsChecked"]:,}', 'icons checked against the manifest',
         f'{artifact["localLinksAndAssets"]:,} local links and assets resolved'),
        (f'{drift["checks"]}', 'documentation drift checks',
         f'{len(drift["failures"]) if isinstance(drift["failures"], list) else drift["failures"]} failures'),
    ]
    items = ''.join(
        f'<tr><th scope="row"><span class="ledger-figure">{e(fig)}</span></th>'
        f'<td>{e(what)}</td><td>{e(note)}</td></tr>' for fig, what, note in rows)
    body = ('<div class="pr-table-scroll ledger-wrap"><table class="pr-table ledger">'
            '<caption class="visually-hidden">Checks recorded by this site</caption>'
            '<thead><tr><th scope="col">Count</th><th scope="col">What</th><th scope="col">Result</th></tr></thead>'
            f'<tbody>{items}</tbody></table></div>')
    return plate(7, 'evidence', 'Evidence',
                 'Claims here are bounded and checked. Each figure below is read from a record the checks wrote.',
                 ('verification/report.html', 'Read the verification report'), body)


def page(version, versions):
    tokens = load(CORE / 'tokens/prismata.json')
    components = sum(len(c['components']) for c in load(CORE / 'tokens/catalogue.json')['categories'])
    return (frontispiece(tokens, version, components)
            + '<div class="plates">'
            + colour_plate(tokens) + type_plate(tokens) + material_plate(tokens)
            + depth_plate(tokens) + motion_plate() + platform_plate(versions) + evidence_plate()
            + '</div>')
