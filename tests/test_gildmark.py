"""Gildmark self-tests. Run: python3 -m unittest discover -s tests -v   (from the skill folder)

Standard library only. The shoot tests need Chrome/Edge and Node; they skip if either is missing.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent / "skills" / "gildmark"
FIX = Path(__file__).resolve().parent / "fixtures"
PY = sys.executable


_EMPTY_HOME = tempfile.mkdtemp(prefix="gildmark-home-")  # tests never read the real build history


def run(*args, env=None, cwd=None):
    e = dict(os.environ)
    e["GILDMARK_HOME"] = _EMPTY_HOME
    if env:
        e.update(env)
    return subprocess.run([PY, *args], capture_output=True, text=True, env=e, cwd=cwd, encoding="utf-8")


class ConfigTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.home = self.tmp / "home"
        self.proj = self.tmp / "proj"
        self.proj.mkdir()
        self.env = {"GILDMARK_HOME": str(self.home)}

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def cfg(self, *args):
        return run(str(SKILL / "scripts" / "config.py"), *args, env=self.env)

    def write(self, path: Path, data):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(data if isinstance(data, str) else json.dumps(data), encoding="utf-8")

    def test_defaults_only(self):
        r = self.cfg("get", "review.widths", "--project", str(self.proj))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout), [320, 390, 768, 1024, 1280, 1440, 1920])

    def test_layers_project_beats_user_beats_defaults(self):
        self.write(self.home / "config.json", {"directions": {"count": 2}, "dials": {"motion": 2}})
        self.write(self.proj / ".gildmark" / "config.json", {"dials": {"motion": 7}, "brand": {"name": "Rye & Salt"}})
        r = self.cfg("show", "--json", "--project", str(self.proj))
        self.assertEqual(r.returncode, 0, r.stderr)
        cfg = json.loads(r.stdout)
        self.assertEqual(cfg["directions"]["count"], 2)          # user
        self.assertEqual(cfg["dials"]["motion"], 7)              # project over user
        self.assertEqual(cfg["dials"]["variance"], 5)            # default kept in a merged object
        self.assertEqual(cfg["brand"]["name"], "Rye & Salt")
        src = json.loads(self.cfg("show", "--sources", "--project", str(self.proj)).stdout)
        self.assertEqual(src["dials.motion"], "project")
        self.assertEqual(src["directions.count"], "user")

    def test_init_writes_valid_starter_and_refuses_overwrite(self):
        r = self.cfg("init", "--project", str(self.proj), "--set", "brand.name=Rye", "--set", "dials.motion=3")
        self.assertEqual(r.returncode, 0, r.stderr)
        path = self.proj / ".gildmark" / "config.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(data["brand"]["name"], "Rye")
        self.assertEqual(data["dials"]["motion"], 3)
        self.assertEqual(self.cfg("validate", str(path)).returncode, 0)
        again = self.cfg("init", "--project", str(self.proj))
        self.assertEqual(again.returncode, 2)
        self.assertIn("already exists", again.stderr)

    def test_invalid_type_names_the_field(self):
        self.write(self.proj / ".gildmark" / "config.json", {"dials": {"motion": "high"}})
        r = self.cfg("show", "--project", str(self.proj))
        self.assertEqual(r.returncode, 2)
        self.assertIn("dials.motion", r.stderr)
        self.assertEqual(len(r.stderr.strip().splitlines()), 1)

    def test_unknown_key_suggests_the_right_one(self):
        self.write(self.proj / ".gildmark" / "config.json", {"brand": {"colours": {}}})
        r = self.cfg("show", "--project", str(self.proj))
        self.assertEqual(r.returncode, 2)
        self.assertIn("brand.colours", r.stderr)
        self.assertIn("colors", r.stderr)

    def test_broken_json_gives_line_and_column(self):
        self.write(self.proj / ".gildmark" / "config.json", '{"stack": "html",\n  "theme": }')
        r = self.cfg("show", "--project", str(self.proj))
        self.assertEqual(r.returncode, 2)
        self.assertRegex(r.stderr, r"line 2 column \d+")

    def test_bad_enum_and_range_and_colour(self):
        self.write(self.proj / ".gildmark" / "config.json",
                   {"stack": "reakt", "directions": {"count": 9}, "brand": {"colors": {"accent": "green"}}})
        r = self.cfg("show", "--project", str(self.proj))
        self.assertEqual(r.returncode, 2)
        for frag in ("stack", "react", "directions.count", "out of range", "brand.colors.accent", "hex"):
            self.assertIn(frag, r.stderr)

    def test_history_check_rejects_a_repeated_face_or_ground(self):
        cfg = lambda *a: run(str(SKILL / "scripts" / "config.py"), *a, env=self.env)  # noqa: E731
        other = self.tmp / "coffee"; other.mkdir()
        r = cfg("history", "add", "--project", str(other), "--display", "Fraunces", "--bg", "#F4EFE4", "--accent", "#2C5A3B",
                "--hero", "split", "--moment", "reveal")
        self.assertEqual(r.returncode, 0, r.stderr)
        rep = cfg("history", "check", "--project", str(self.proj), "--display", "fraunces", "--bg", "#F3EEE6")
        self.assertEqual(rep.returncode, 1)
        self.assertIn("REPEAT display face", rep.stdout)
        self.assertIn("REPEAT ground", rep.stdout)
        face_only = cfg("history", "check", "--project", str(self.proj), "--display", "Fraunces", "--bg", "#0B1521")
        self.assertEqual(face_only.returncode, 1, face_only.stdout)
        ok = cfg("history", "check", "--project", str(self.proj), "--display", "Gloock", "--bg", "#0B1521", "--hero", "split")
        self.assertEqual(ok.returncode, 0, ok.stdout)
        own = cfg("history", "check", "--project", str(other), "--display", "Fraunces", "--bg", "#F4EFE4")
        self.assertEqual(own.returncode, 0, own.stdout)  # a build never repeats itself
        self.assertEqual(cfg("history", "check", "--project", str(self.proj), "--bg", "pink").returncode, 2)

    def test_contrast_pass_and_fail(self):
        ok = self.cfg("contrast", "--bg", "#FFFFFF", "--ink", "#111111", "--accent", "#0B4F9C", "--accent-ink", "#FFFFFF")
        self.assertEqual(ok.returncode, 0, ok.stdout)
        bad = self.cfg("contrast", "--bg", "#FFFFFF", "--ink", "#999999")
        self.assertEqual(bad.returncode, 1)
        self.assertIn("FAIL", bad.stdout)

    def test_directions_are_theses_not_presets(self):
        # The judge found builds copying preset hexes and faces verbatim, so presets give classes and
        # palette ideas only: no hex values for a builder to paste.
        text = (SKILL / "references" / "directions.md").read_text(encoding="utf-8")
        self.assertNotIn("```tokens", text)
        self.assertEqual(re.findall(r"#[0-9A-Fa-f]{6}\b", text), [])
        sections = re.findall(r"^## (?!Building)(.+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M)
        self.assertGreaterEqual(len(sections), 12)
        for name, body in sections:
            self.assertIn("Palette idea:", body, name)


class SlopscanTests(unittest.TestCase):
    def scan(self, *args):
        return run(str(SKILL / "scripts" / "slopscan.py"), *args, "--json")

    def test_sloppy_fixture_flags_the_known_tells(self):
        r = self.scan(str(FIX / "sloppy.html"))
        self.assertEqual(r.returncode, 1)
        rules = {f["rule"] for f in json.loads(r.stdout)["findings"]}
        expected = {"slop-gradient", "gradient-text", "default-accent", "glow-shadow", "transition-all", "animate-layout",
                    "scale-zero", "no-reduced-motion", "no-focus-style", "no-viewport", "img-no-alt", "emoji-icon",
                    "sparkle-icon", "invented-stat", "unverified-proof", "placeholder-content", "decorative-blob",
                    "eyebrow-label", "tracked-caps", "accent-word", "decorative-numbering", "template-punctuation",
                    "side-stripe", "heavy-weight", "hover-scale", "ease-in-ui", "decorative-pulse", "static-badge",
                    "buzzword-copy", "staccato-slogan", "announcement-pill", "vague-button", "default-font", "off-grid-spacing",
                    "hex-outside-tokens"}
        self.assertEqual(expected - rules, set())

    def test_clean_fixture_has_no_findings(self):
        r = self.scan(str(FIX / "clean.html"))
        out = json.loads(r.stdout)
        self.assertEqual(r.returncode, 0, out)
        self.assertEqual(out["summary"]["floor"], 0)
        self.assertEqual(out["summary"]["reflex"], 0, out["findings"])

    def test_starter_is_clean(self):
        r = self.scan(str(SKILL / "assets" / "starter.html"))
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_user_supplied_figures_are_trusted(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.html"
            base = (FIX / "clean.html").read_text(encoding="utf-8")
            p.write_text(base.replace("</main>", '<p data-source="user">Serving 10,000+ customers since 2019</p></main>'), encoding="utf-8")
            self.assertEqual(self.scan(str(p)).returncode, 0)
            p.write_text(base.replace("</main>", "<p>Serving 10,000+ customers since 2019</p></main>"), encoding="utf-8")
            r = self.scan(str(p))
            self.assertEqual(r.returncode, 1)
            self.assertIn("invented-stat", {f["rule"] for f in json.loads(r.stdout)["findings"]})

    def test_waivers_inline_config_and_brand_colour(self):
        with tempfile.TemporaryDirectory() as d:
            proj = Path(d)
            page = proj / "index.html"
            base = (FIX / "clean.html").read_text(encoding="utf-8")
            page.write_text(base.replace("--accent: #3F5F3A", "--accent: #7c3aed").replace(
                ".button:active", ".poster { box-shadow: 6px 6px 0 var(--ink); }\n    .button:active"), encoding="utf-8")
            r = json.loads(self.scan(str(page)).stdout)
            rules = {f["rule"] for f in r["findings"] if not f["waived"]}
            self.assertIn("default-accent", rules)
            self.assertIn("hard-offset-shadow", rules)
            (proj / ".gildmark").mkdir()
            (proj / ".gildmark" / "config.json").write_text(json.dumps({
                "brand": {"colors": {"accent": "#7c3aed"}},
                "waivers": [{"rule": "hard-offset-shadow", "reason": "Notice board direction"}]}), encoding="utf-8")
            r2 = self.scan(str(page), "--project", str(proj))
            self.assertEqual(r2.returncode, 0, r2.stdout)
            waived = {f["rule"]: f["waived"] for f in json.loads(r2.stdout)["findings"]}
            self.assertEqual(waived.get("hard-offset-shadow"), "Notice board direction")
            page.write_text(base.replace("<h1>", "<h1><span>New</span> ") + "<!-- gildmark-allow: static-badge -->", encoding="utf-8")
            r3 = json.loads(self.scan(str(page)).stdout)
            self.assertTrue(all(f["waived"] for f in r3["findings"] if f["rule"] == "static-badge"))

    def test_large_and_unterminated_pages_scan_fast(self):
        import time
        with tempfile.TemporaryDirectory() as d:
            big = Path(d) / "big.html"
            big.write_text("<html><head><meta name=viewport content=x></head><body>"
                           + "<p>Plain text paragraph about bread and things.</p>\n" * 4000 + "</body></html>", encoding="utf-8")
            bad = Path(d) / "unterminated.html"
            bad.write_text("<html><body>" + "<script x " * 8000 + "</body></html>", encoding="utf-8")
            for p in (big, bad):
                t = time.time()
                self.scan(str(p))
                self.assertLess(time.time() - t, 5, f"{p.name} took too long")

    def test_honest_copy_is_not_floor(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.html"
            base = (FIX / "clean.html").read_text(encoding="utf-8")
            p.write_text(base.replace("</main>", "<p>Open 7:00-14:00. Loaves from £4.50, loved by neighbours. "
                                                 "Walk east → past the market.</p></main>"), encoding="utf-8")
            r = json.loads(self.scan(str(p)).stdout)
            self.assertEqual(r["summary"]["floor"], 0, r["findings"])

    def test_review_false_positives_stay_off_the_floor(self):
        body = ("<p>Next market 3/5/2025. Step 2/5. Add 1/5 cup of oats. Feeds 6m+ sourdough fans; tables for 8+ people.</p>"
                "<p>100% satisfaction guarantee. As seen in the photo above. Call 0172 555 1234.</p>"
                "<ul><li>&#10003; Vegan</li></ul><p>♪ ✓ ✕ ☰ ❝ ♥ ☎</p>"
                '<div class="card" style="box-shadow: 0 0 24px rgba(16, 24, 64, 0.18), 0 0 30px rgba(120, 80, 40, .12), 0 0 20px rgb(20, 30, 70)">x</div>'
                '<section class="testimonials" data-source="user"><blockquote>Best rye in Bristol. - Sam K.</blockquote></section>')
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.html"
            base = (FIX / "clean.html").read_text(encoding="utf-8").replace('name="viewport"', "name=viewport")
            p.write_text(base.replace("</main>", body + "</main>"), encoding="utf-8")
            r = json.loads(self.scan(str(p)).stdout)
            self.assertEqual([f for f in r["findings"] if f["tier"] == "floor"], [])

    def test_stat_cards_and_555_numbers_are_floor(self):
        cases = {
            '<div class="stat"><span class="num">10K+</span><span class="label">Happy Customers</span></div>': "invented-stat",
            "<p><b>50K+</b><small>Active users</small></p>": "invented-stat",
            "<p>2M+</p>": "invented-stat",
            "<p>Call us at 555-1234</p>": "placeholder-content",
            "<p>Tel: 555-0123</p>": "placeholder-content",
            "<p>Ring (415) 555-1234 today</p>": "placeholder-content",
        }
        base = (FIX / "clean.html").read_text(encoding="utf-8")
        with tempfile.TemporaryDirectory() as d:
            for i, (body, rule) in enumerate(cases.items()):
                p = Path(d) / f"x{i}.html"
                p.write_text(base.replace("</main>", body + "</main>"), encoding="utf-8")
                floor = [f["rule"] for f in json.loads(self.scan(str(p)).stdout)["findings"] if f["tier"] == "floor"]
                self.assertIn(rule, floor, body)

    def test_standin_image_does_not_hide_the_rest_of_the_page(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.html"
            base = (FIX / "clean.html").read_text(encoding="utf-8")
            p.write_text(base.replace("</main>", '<img data-standin alt="Photo: the counter" width="4" height="3">'
                                                 "<p>Trusted by 10,000+ bakers</p></main>"), encoding="utf-8")
            rules = {f["rule"] for f in json.loads(self.scan(str(p)).stdout)["findings"]}
            self.assertIn("invented-stat", rules)

    def test_tailwind_motion_reduce_counts_as_reduced_motion(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "Card.jsx"
            p.write_text('export const C = () => <a href="/" className="transition-transform hover:-translate-y-0.5 '
                         'focus-visible:outline-2 motion-reduce:transition-none">Order a loaf</a>;\n', encoding="utf-8")
            rules = {f["rule"] for f in json.loads(self.scan(str(p)).stdout)["findings"]}
            self.assertNotIn("no-reduced-motion", rules)

    def test_bad_project_config_is_reported_even_with_nothing_to_scan(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / ".gildmark").mkdir()
            (Path(d) / ".gildmark" / "config.json").write_text('{"dials": {"motion": "lots"}}', encoding="utf-8")
            r = run(str(SKILL / "scripts" / "slopscan.py"), d, "--project", d)
            self.assertEqual(r.returncode, 2)
            self.assertIn("dials.motion", r.stderr)

    def _floor_and_reflex(self, body, *args, css=""):
        base = (FIX / "clean.html").read_text(encoding="utf-8")
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.html"
            page = base.replace("</main>", body + "</main>")
            if css:
                page = page.replace("</style>", css + "</style>")
            p.write_text(page, encoding="utf-8")
            out = json.loads(self.scan(str(p), *args).stdout)
        return {(f["rule"], f["tier"]) for f in out["findings"] if not f["waived"]}

    def test_placeholder_copy_and_dead_actions_are_floor(self):
        # The judge's biggest giveaway: every showcase site said "coming soon" or "this demo" on the page.
        for body in ("<p>Phone number coming soon.</p>", "<p>Placeholder form. This demo sends nothing yet.</p>",
                     "<p>Address to be added.</p>", "<p>A fictional shop made for a design showcase.</p>",
                     "<p>Photos to come.</p>", "<p>Checkout is not connected yet.</p>"):
            self.assertIn(("placeholder-copy", "floor"), self._floor_and_reflex(body), body)
        for body in ('<a class="button" href="#">Book</a>', '<a href="javascript:void(0)">Call</a>',
                     '<button disabled>Call Sam</button>'):
            self.assertIn(("dead-action", "floor"), self._floor_and_reflex(body), body)
        quiet = self._floor_and_reflex('<p>Years to come. Come soon after nine.</p><a href="#menu">Menu</a>'
                                       '<form><button type="submit" disabled>Send</button></form>'
                                       '<div class="pager-controls"><button type="button" disabled>Previous</button></div>'
                                       '<button type="button" disabled>Next</button>')
        self.assertFalse({r for r, _ in quiet} & {"placeholder-copy", "dead-action"}, quiet)

    def test_slot_mode_makes_placeholder_copy_a_reflex(self):
        base = (FIX / "clean.html").read_text(encoding="utf-8")
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / ".gildmark").mkdir()
            (Path(d) / ".gildmark" / "config.json").write_text(json.dumps({"copy": {"missing_facts": "slot"}}), encoding="utf-8")
            (Path(d) / "index.html").write_text(base.replace("</main>", "<p>Hours coming soon.</p></main>"), encoding="utf-8")
            out = json.loads(self.scan(d, "--project", d).stdout)
            self.assertIn(("placeholder-copy", "reflex"), {(f["rule"], f["tier"]) for f in out["findings"]})
            self.assertEqual(out["summary"]["floor"], 0)

    def test_user_source_must_be_in_the_brief(self):
        base = (FIX / "clean.html").read_text(encoding="utf-8")
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "brief.md").write_text("Open since 2019, baking 120 loaves a day. Solo walk 60 min £16. Group walk £12.\n", encoding="utf-8")
            page = Path(d) / "index.html"
            page.write_text(base.replace("</main>", '<p data-source="user">Solo walk, 60 min, £16</p></main>'), encoding="utf-8")
            self.assertNotIn("unbacked-user-source", {f["rule"] for f in json.loads(self.scan(d).stdout)["findings"]})
            page.write_text(base.replace("</main>", '<p data-source="user">Serving 10,000+ dogs since 2019</p></main>'), encoding="utf-8")
            r = self.scan(d)
            self.assertEqual(r.returncode, 1)
            self.assertIn("unbacked-user-source", {f["rule"] for f in json.loads(r.stdout)["findings"]})

    def test_tasteful_ai_tells_are_reflex(self):
        css = (".label, .price, .step { font-family: \"IBM Plex Mono\", monospace }\n"
               ".meta { font-family: var(--font-mono) } .kicker { font-family: monospace } code { font-family: monospace }\n"
               ".chip { border-radius: 999px } .stamp { transform: rotate(-8deg) }\n")
        got = self._floor_and_reflex("<h2>This month's coffee</h2>", css=css.replace(".chip", ":root { --radius: 2px } .chip"))
        for rule in ("mono-costume", "pill-on-square", "rotated-stamp", "straight-quotes"):
            self.assertIn((rule, "reflex"), got, rule)
        calm = self._floor_and_reflex("<h2>This month’s coffee</h2>", css="code, td.num { font-family: monospace }")
        self.assertFalse({r for r, _ in calm} & {"mono-costume", "pill-on-square", "rotated-stamp", "straight-quotes"}, calm)

    def test_repeating_a_recent_build_is_floor(self):
        base = (FIX / "clean.html").read_text(encoding="utf-8")
        root = re.search(r":root\s*\{[^}]*\}", base).group()
        bg = re.search(r"--bg:\s*(#\w+)", root).group(1)
        with tempfile.TemporaryDirectory() as d:
            home, proj, other = Path(d) / "home", Path(d) / "new", Path(d) / "old"
            proj.mkdir(); other.mkdir()
            (proj / "index.html").write_text(base, encoding="utf-8")
            env = {"GILDMARK_HOME": str(home)}
            add = run(str(SKILL / "scripts" / "config.py"), "history", "add", "--project", str(other), "--display", "Nobody Serif",
                      "--bg", bg, "--hero", "split", "--moment", "reveal", env=env)
            self.assertEqual(add.returncode, 0, add.stderr)
            e = dict(os.environ, GILDMARK_HOME=str(home))
            r = subprocess.run([PY, str(SKILL / "scripts" / "slopscan.py"), str(proj), "--json"], capture_output=True,
                               text=True, env=e, encoding="utf-8")
            self.assertIn("repeats-recent-build", {f["rule"] for f in json.loads(r.stdout)["findings"]}, r.stdout)
            self.assertEqual(r.returncode, 1)
            # the same project re-scanned after recording itself is not a repeat of itself
            run(str(SKILL / "scripts" / "config.py"), "history", "add", "--project", str(proj), "--bg", bg, env=env)
            r2 = subprocess.run([PY, str(SKILL / "scripts" / "slopscan.py"), str(proj), "--json", "--project", str(proj)],
                                capture_output=True, text=True, env=e, encoding="utf-8")
            self.assertIn("repeats-recent-build", {f["rule"] for f in json.loads(r2.stdout)["findings"]})  # still repeats 'old'
            r3 = subprocess.run([PY, str(SKILL / "scripts" / "slopscan.py"), str(proj), "--json", "--no-history"],
                                capture_output=True, text=True, env=e, encoding="utf-8")
            self.assertNotIn("repeats-recent-build", {f["rule"] for f in json.loads(r3.stdout)["findings"]})

    def test_unknown_waiver_rule_is_a_usage_error(self):
        r = run(str(SKILL / "scripts" / "slopscan.py"), str(FIX / "clean.html"), "--allow", "not-a-rule")
        self.assertEqual(r.returncode, 2)

    def test_missing_path_is_a_clear_error(self):
        r = run(str(SKILL / "scripts" / "slopscan.py"), str(FIX / "nope.html"))
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("no such file", r.stderr)


def _browser():
    for c in [os.environ.get("CHROME_PATH"), r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "/usr/bin/google-chrome",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium"]:
        if c and Path(c).exists():
            return c
    return None


@unittest.skipUnless(shutil.which("node") and _browser(), "needs node and Chrome/Edge")
class ShootTests(unittest.TestCase):
    def shoot(self, page, *args):
        out = tempfile.mkdtemp()
        r = subprocess.run(["node", str(SKILL / "scripts" / "shoot.mjs"), str(page), "--out", out, "--json", *args],
                           capture_output=True, text=True, encoding="utf-8", timeout=240)
        return r, Path(out)

    def test_overflow_is_flagged_and_screens_saved(self):
        r, out = self.shoot(FIX / "overflow.html", "--widths", "390,1280", "--no-js-check")
        self.assertEqual(r.returncode, 1, r.stderr)
        rep = json.loads(r.stdout)
        self.assertTrue(all(w["overflow"] for w in rep["widths"]))
        self.assertTrue(any("div.too-wide" in p for p in rep["problems"]))
        for w in (390, 1280):
            self.assertGreater((out / f"w{w}-hero.png").stat().st_size, 1000)
            self.assertGreater((out / f"w{w}-full.png").stat().st_size, 1000)
        shutil.rmtree(out, ignore_errors=True)

    def test_clean_page_is_clean_and_fonts_reported(self):
        r, out = self.shoot(FIX / "clean.html", "--widths", "390,1280")
        rep = json.loads(r.stdout)
        self.assertEqual(r.returncode, 0, rep["problems"])
        self.assertEqual(rep["widths"][0]["h1Font"]["family"], "Young Serif")
        self.assertEqual(rep["jsOff"]["textLength"], rep["jsOff"]["withJsTextLength"])
        shutil.rmtree(out, ignore_errors=True)

    def test_unreachable_url_is_an_error_not_clean(self):
        r = subprocess.run(["node", str(SKILL / "scripts" / "shoot.mjs"), "http://127.0.0.1:9/", "--widths", "390", "--no-js-check"],
                           capture_output=True, text=True, encoding="utf-8", timeout=120)
        self.assertEqual(r.returncode, 2, r.stdout)
        self.assertIn("cannot open", r.stderr)

    def test_full_hero_page_keeps_sections_and_ignores_overlays(self):
        with tempfile.TemporaryDirectory() as d:
            page = Path(d) / "vh.html"
            page.write_text("""<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>vh</title><style>body{margin:0;font-family:Georgia,serif}.hero{height:100vh}section{height:600px}
nav ul{position:absolute;opacity:0}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.js .rv{opacity:0;transition:opacity .2s}.js .rv.on{opacity:1}</style><script>document.documentElement.classList.add('js')</script></head>
<body><nav><ul><li><a href="#">Submenu item text</a></li></ul></nav><div class="hero"><h1>Full height hero</h1>
<label style="display:block;padding:12px 0"><input type="checkbox" class="sr"> Remember me on this device</label></div>
<section><p class="rv">Toggle reveal paragraph one</p></section><section><p class="rv">Toggle reveal paragraph two</p></section>
<script>const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('on',e.isIntersecting)));
document.querySelectorAll('.rv').forEach(el=>io.observe(el));</script></body></html>""", encoding="utf-8")
            r, out = self.shoot(page, "--widths", "1280", "--no-js-check")
            rep = json.loads(r.stdout)
            self.assertEqual(rep["problems"], [])
            import struct
            w, h = struct.unpack(">II", (out / "w1280-full.png").read_bytes()[16:24])
            self.assertEqual(w, 1280)
            self.assertGreaterEqual(h, 800 + 1200)  # hero keeps 100vh = 800, both sections follow
            shutil.rmtree(out, ignore_errors=True)

    def test_collisions_flag_busy_overlaps_only(self):
        busy = ('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><pattern id="p" width="16" height="16" '
                'patternUnits="userSpaceOnUse"><rect width="8" height="8"/><rect x="8" y="8" width="8" height="8"/></pattern></defs>'
                '<rect width="400" height="300" fill="#fff"/><rect width="400" height="300" fill="url(#p)"/></svg>')
        quiet = ('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="#0b1020"/>'
                 '<circle cx="640" cy="200" r="120" fill="#c84"/></svg>')
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "busy.svg").write_text(busy, encoding="utf-8")
            (Path(d) / "quiet.svg").write_text(quiet, encoding="utf-8")
            page = Path(d) / "c.html"
            page.write_text("""<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>c</title><style>body{margin:0;font:18px Georgia,serif;background:#0b1020;color:#fff}section{position:relative;height:420px}
img{display:block}h2{position:absolute;top:40px;left:20px;margin:0;font-size:40px}
.fab{position:fixed;left:30px;top:620px;padding:12px 18px;background:#000;color:#fff;border:0}</style></head><body><main>
<section><img src="busy.svg" width="400" height="300" alt="Pattern"><h2 class="clash">Headline on pattern</h2></section>
<section><img src="quiet.svg" width="800" height="400" alt="Night scene"><h2 class="calm">Headline on quiet ground</h2></section>
<section><img src="busy.svg" width="400" height="300" alt="Pattern again"><h2 class="meant" data-overlap>Set over it on purpose</h2></section>
<section><div class="standin" style="width:400px;height:300px;background:#345"></div><h2 class="onblock">Headline on stand-in</h2></section>
</main><button class="fab">Floating action</button></body></html>""", encoding="utf-8")
            r, out = self.shoot(page, "--widths", "1280", "--no-js-check", "--no-full")
            rep = json.loads(r.stdout)
            got = " ".join(rep["widths"][0]["collisions"])
            self.assertIn("h2.clash over img", got)
            self.assertIn("h2.onblock over div.standin", got)
            self.assertNotIn("h2.calm", got)
            self.assertNotIn("h2.meant", got)
            self.assertNotIn("button.fab", got)
            self.assertEqual(r.returncode, 1)
            shutil.rmtree(out, ignore_errors=True)

    def test_picture_ground_that_almost_matches_the_page_is_a_seam(self):
        # The observatory build: a plate whose black was #1a1a1a on a #141416 page left a faint box.
        def art(ground):
            return (f'<svg xmlns="http://www.w3.org/2000/svg" width="380" height="380"><rect width="380" height="380" fill="{ground}"/>'
                    '<circle cx="190" cy="190" r="90" fill="#d9c9a0"/></svg>')
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "near.svg").write_text(art("#1a1a1a"), encoding="utf-8")
            (Path(d) / "same.svg").write_text(art("#141416"), encoding="utf-8")
            page = Path(d) / "s.html"
            page.write_text("""<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>s</title><style>body{margin:0;background:#141416;color:#eee;font:18px Georgia,serif}
.row{display:flex;gap:40px;padding:160px 40px 0}figure{margin:0}img{display:block}</style></head><body><main>
<h1>Seams</h1><div class="row"><figure><img class="near" src="near.svg" width="380" height="380" alt="Near"></figure>
<figure><img class="same" src="same.svg" width="380" height="380" alt="Same"></figure>
<figure data-frame><img class="framed" src="near.svg" width="380" height="380" alt="Framed"></figure></div></main></body></html>""", encoding="utf-8")
            r, out = self.shoot(page, "--widths", "1280", "--no-js-check", "--no-full")
            rep = json.loads(r.stdout)
            got = " ".join(rep["widths"][0]["seams"])
            self.assertIn("img.near ground #1a1a1a vs page #141416", got)
            self.assertNotIn("img.same", got)
            self.assertNotIn("img.framed", got)
            self.assertEqual(r.returncode, 1, rep["problems"])
            shutil.rmtree(out, ignore_errors=True)

    def test_smooth_scroll_must_be_what_the_picks_say(self):
        # The observatory build set smooth_scroll auto on a persuade page but shipped CSS smooth scrolling.
        head = """<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>s</title><style>html{scroll-behavior:%s}body{margin:0;font:18px Georgia,serif}section{height:900px}</style></head>
<body><main><section><h1>Scroll</h1></section><section><p>More</p></section></main>%s</body></html>"""
        fake_lenis = "<script>document.documentElement.classList.add('lenis')</script>"
        with tempfile.TemporaryDirectory() as d:
            css = Path(d) / "css.html"; css.write_text(head % ("smooth", ""), encoding="utf-8")
            r, out = self.shoot(css, "--widths", "1280", "--no-js-check", "--no-full", "--smooth", "lenis")
            rep = json.loads(r.stdout)
            self.assertEqual(rep["widths"][0]["smooth"], "css")
            self.assertTrue(any("CSS scroll-behavior: smooth" in p for p in rep["problems"]), rep["problems"])
            shutil.rmtree(out, ignore_errors=True)
            ok = Path(d) / "lenis.html"; ok.write_text(head % ("auto", fake_lenis), encoding="utf-8")
            r, out = self.shoot(ok, "--widths", "1280", "--no-js-check", "--no-full", "--smooth", "lenis")
            rep = json.loads(r.stdout)
            self.assertEqual(rep["widths"][0]["smooth"], "lenis")
            self.assertEqual(r.returncode, 0, rep["problems"])
            shutil.rmtree(out, ignore_errors=True)
            r, out = self.shoot(ok, "--widths", "1280", "--no-js-check", "--no-full", "--reduced-motion")
            rep = json.loads(r.stdout)
            self.assertTrue(any("reduced motion" in p for p in rep["problems"]), rep["problems"])
            shutil.rmtree(out, ignore_errors=True)

    def test_persuade_page_needs_a_real_picture(self):
        # The judge's two weakest sites had no photograph at all, only drawings and grey "photo to come" boxes.
        import struct, zlib
        def png(w, h):
            raw = b"".join(b"\x00" + bytes((x * 7 % 256, y * 5 % 256, 90)) * 1 for y in range(h) for x in range(1))
            raw = b"".join(b"\x00" + b"".join(bytes((x * 9 % 256, y * 5 % 256, 90)) for x in range(w)) for y in range(h))
            chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d) & 0xFFFFFFFF)  # noqa: E731
            return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
        head = """<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>p</title><style>body{margin:0;font:18px Georgia,serif}img{display:block}</style></head><body><main><h1>Walks</h1>%s</main></body></html>"""
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "dog.png").write_bytes(png(60, 40))
            (Path(d) / "pot.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#ddd"/></svg>', encoding="utf-8")
            bare = Path(d) / "bare.html"
            bare.write_text(head % ('<img src="pot.svg" width="600" height="400" alt="A drawing">'
                                    '<div data-standin style="width:600px;height:400px"><img src="dog.png" width="600" height="400" alt="Stand-in"></div>'), encoding="utf-8")
            r, out = self.shoot(bare, "--widths", "1280", "--no-js-check", "--no-full", "--mode", "persuade")
            rep = json.loads(r.stdout)
            self.assertEqual(rep["widths"][0]["pictures"], 0)
            self.assertTrue(any("no real picture" in p for p in rep["problems"]), rep["problems"])
            shutil.rmtree(out, ignore_errors=True)
            r, out = self.shoot(bare, "--widths", "1280", "--no-js-check", "--no-full", "--mode", "operate")
            self.assertFalse(any("no real picture" in p for p in json.loads(r.stdout)["problems"]))
            shutil.rmtree(out, ignore_errors=True)
            real = Path(d) / "real.html"
            real.write_text(head % '<img src="dog.png" width="600" height="400" alt="A dog on a lead on the Downs">', encoding="utf-8")
            r, out = self.shoot(real, "--widths", "1280", "--no-js-check", "--no-full", "--mode", "persuade")
            rep = json.loads(r.stdout)
            self.assertEqual(rep["widths"][0]["pictures"], 1)
            self.assertEqual(r.returncode, 0, rep["problems"])
            shutil.rmtree(out, ignore_errors=True)

    def test_content_inside_a_hidden_wrapper_without_main_is_flagged(self):
        with tempfile.TemporaryDirectory() as d:
            page = Path(d) / "app.html"
            page.write_text("""<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>app</title><style>body{margin:0;font-family:Georgia,serif}.reveal{opacity:0}section{height:500px}</style></head>
<body><div id="app"><section><h1>Visible headline</h1></section><div class="reveal"><h2>Never revealed heading</h2>
<p>This paragraph never becomes visible.</p></div></div></body></html>""", encoding="utf-8")
            r, out = self.shoot(page, "--widths", "1280", "--no-js-check", "--no-full")
            rep = json.loads(r.stdout)
            self.assertEqual(r.returncode, 1, rep["problems"])
            self.assertTrue(any("div.reveal" in p for p in rep["problems"]), rep["problems"])
            shutil.rmtree(out, ignore_errors=True)

    def test_widths_come_from_project_config(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / ".gildmark").mkdir()
            (Path(d) / ".gildmark" / "config.json").write_text(json.dumps({"review": {"widths": [360]}}), encoding="utf-8")
            r, out = self.shoot(FIX / "clean.html", "--project", d, "--no-js-check", "--no-full")
            self.assertEqual([w["width"] for w in json.loads(r.stdout)["widths"]], [360])
            shutil.rmtree(out, ignore_errors=True)


class InstallTests(unittest.TestCase):
    def test_frontmatter_and_referenced_files_exist(self):
        text = (SKILL / "SKILL.md").read_text(encoding="utf-8")
        m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
        self.assertIsNotNone(m, "SKILL.md must start with --- frontmatter ---")
        fm = m.group(1)
        self.assertRegex(fm, r"(?m)^name: gildmark$")
        desc = re.search(r"(?ms)^description: >-\n((?:  .+\n?)+)", fm + "\n")
        self.assertIsNotNone(desc)
        self.assertLess(len(" ".join(desc.group(1).split())), 1024)
        refs = set(re.findall(r"(?:SKILL_DIR/)?((?:references|scripts|assets|config)/[\w./-]+\.(?:md|py|mjs|html|json))", text))
        self.assertGreater(len(refs), 8)
        for ref in refs:
            self.assertTrue((SKILL / ref).exists(), f"SKILL.md names {ref} but it does not exist")

    @unittest.skipIf(sys.version_info < (3, 10), "sys.stdlib_module_names arrived in Python 3.10")
    def test_scripts_use_only_stdlib_and_node_builtins(self):
        allowed_py = set(sys.stdlib_module_names) | {"config", "__future__"}
        for f in (SKILL / "scripts").glob("*.py"):
            for mod in re.findall(r"^\s*(?:from|import)\s+([\w]+)", f.read_text(encoding="utf-8"), re.M):
                self.assertIn(mod, allowed_py, f"{f.name} imports {mod}")
        for f in (SKILL / "scripts").glob("*.mjs"):
            for mod in re.findall(r"from\s+[\"']([^\"']+)[\"']", f.read_text(encoding="utf-8")):
                self.assertTrue(mod.startswith("node:"), f"{f.name} imports {mod}")


if __name__ == "__main__":
    unittest.main()
