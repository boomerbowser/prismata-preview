"""Distances from each text to the edges of the smallest surface holding it, per board.
Reads design/site-a.sketch (a zip of JSON). Layout check for design 5; floors are the record's."""
import zipfile, json, sys, collections
doc = sys.argv[1] if len(sys.argv) > 1 else 'site-a.sketch'
z = zipfile.ZipFile(doc)
SURF = ('Frost', 'Resin', 'Haze raised', 'Haze dipped', 'Haze', 'Stone raised', 'Plastic')
out = collections.defaultdict(list)
for n in z.namelist():
    if not n.startswith('pages/'): continue
    for a in json.loads(z.read(n)).get('layers', []):
        if a.get('_class') not in ('artboard', 'group'): continue  # Sketch 2026 stores frames as top-level groups
        texts, shapes = [], []
        def walk(l, ox, oy):
            f = l.get('frame', {}); x = ox + f.get('x', 0); y = oy + f.get('y', 0)
            if l.get('_class') == 'text': texts.append((l.get('name'), x, y, f['width'], f['height']))
            elif l.get('_class') in ('rectangle', 'shapePath', 'oval') and l.get('name') in SURF: shapes.append((l['name'], x, y, f['width'], f['height']))
            for c in l.get('layers', []) or []: walk(c, x, y)
        walk(a, -a['frame']['x'], -a['frame']['y'])  # board coordinates
        for (tn, x, y, w, h) in texts:
            inside = [s for s in shapes if s[1] <= x and s[2] <= y and x + w <= s[1] + s[3] and y + h <= s[2] + s[4]]
            if not inside: continue
            s = min(inside, key=lambda s: s[3] * s[4])
            d = min(x - s[1], y - s[2], s[1] + s[3] - x - w, s[2] + s[4] - y - h)
            out[a['name']].append((round(d, 1), tn[:28], s[0]))
for b, rows in sorted(out.items()):
    rows.sort()
    print(f"{b}: smallest {rows[0][0]}pt ({rows[0][1]!r} in {rows[0][2]}); under 8pt: {sum(1 for r in rows if r[0] < 8)}")
