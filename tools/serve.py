"""Serve the editable preview locally without stale browser caches.

Serves `dist/`, the built site, which is what Vercel deploys: the pages
`tools/build.mjs` rendered, beside a copy of `website/`, the static tree. The
library is reached through `dist/vendor/@prismata/core/`, so a local preview
and a deployment resolve every path identically. Serving the repository root
instead would let a page reach `node_modules/` directly and pass here while
404ing in production.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent / 'dist'
    # Refuse rather than serve a site with no library in it. The copy under
    # vendor/ is generated, so it is absent on a fresh checkout. A site missing
    # it renders, and looks like a design regression: every scroll container
    # loses .pr-scroll-frost, every material loses its recipe, and the failure
    # reported is the symptom rather than the cause.
    if not (root / 'vendor/@prismata/core/assets/prismata.css').exists():
        raise SystemExit(
            'The site is not built: dist/vendor/@prismata/core is missing or '
            'incomplete.\nRun: npm run build')
    handler = partial(PreviewHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 4321), handler) as server:
        print("Prismata preview: http://127.0.0.1:4321/", flush=True)
        server.serve_forever()
