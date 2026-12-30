"""Guard the published subpath, source tree and counter against host-only builds."""
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class SectionTests(unittest.TestCase):
    def test_section(self):
        source = ROOT / "merged/explainthelight"
        subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests"],
                       cwd=source, check=True)
        subprocess.run([sys.executable, "scripts/build.py"], cwd=ROOT, check=True)
        public = ROOT / "dist/explainthelight"
        home = (public.parent / "index.html").read_text()
        self.assertIn('href="./explainthelight/"', home)
        page = (public / "index.html").read_text()
        self.assertIn('href="https://coolcode.ca/nightfinder/explainthelight/"', page)
        self.assertIn("github.com/jsdyer/nightfinder/tree/main/merged/explainthelight", page)
        self.assertEqual(page.count("/assets/tool-metrics.js"), 1)
        self.assertIn('data-tool-id="explainthelight"', page)
        self.assertIn('id="parent-tool" href="/nightfinder/"', page)
        subprocess.run(["node", "--test", *[str(f) for f in (source / "tests").glob("*.test.mjs")]],
                       cwd=source, check=True)
        for asset in (source / "web").rglob("*"):
            if asset.is_file() and asset.suffix != ".html":
                self.assertEqual((public / asset.relative_to(source / "web")).read_bytes(),
                                 asset.read_bytes(), asset.name)

        study = (public.parent / "explain-the-light/index.html").read_text()
        self.assertIn('href="../explainthelight/?example=manitoba"', study)
        self.assertIn('href="../explain-the-light/"', page)
        self.assertIn("2022 WJ1", study)
        sitemap = (public.parent / "sitemap.xml").read_text()
        for route in ("explainthelight", "explain-the-light"):
            self.assertEqual(sitemap.count(f"/nightfinder/{route}/</loc>"), 1)
