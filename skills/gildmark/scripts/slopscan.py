#!/usr/bin/env python3
"""slopscan: find the tells that make a page look AI-made. Standard library only.

Usage:
  slopscan.py PATH [PATH ...] [--project DIR] [--json] [--strict] [--allow RULE ...] [--list-rules]

PATH: files or folders (.html .htm .css .scss .js .mjs .jsx .ts .tsx .vue .svelte .astro).
--project: read waivers and brand colours from the merged Gildmark config for that project.
Waivers: config `waivers: [{"rule": "...", "reason": "...", "files": ["glob"]}]`, `--allow RULE`, or an
inline comment anywhere in a file: `gildmark-allow: rule-id` (waives that rule for that file).
Elements with data-source="..." or data-standin are trusted for the truth rules; with a brief.md (in the
scanned folder, its parent, <project>/.gildmark/, or --brief) every figure in a data-source="user" element
must appear in it. Recent builds in $GILDMARK_HOME/history.json are checked for a repeated display face or
ground (--no-history skips it).

Exit: 0 no unwaived floor findings, 1 floor findings (or any finding with --strict), 2 usage error.
"""
from __future__ import annotations

import argparse
import bisect
import colorsys
import fnmatch
import json
import os
import re
import sys
from dataclasses import dataclass, asdict
from pathlib import Path

EXTS = {".html", ".htm", ".css", ".scss", ".js", ".mjs", ".jsx", ".ts", ".tsx", ".vue", ".svelte", ".astro"}
MARKUP = {".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".astro"}
SKIP_DIRS = {"node_modules", ".git", ".gildmark", ".oldhand", ".next", ".svelte-kit", "__pycache__"}
I = re.I


@dataclass
class Finding:
    rule: str
    tier: str
    file: str
    line: int
    excerpt: str
    hint: str
    waived: str | None = None


RULES: dict[str, tuple[str, str]] = {
    # id: (tier, fix hint)
    "invented-stat": ("floor", "Remove it, or use the user's real figure and mark the element data-source=\"user\"."),
    "unverified-proof": ("floor", "No social proof the user did not supply: drop the logo wall/stars/testimonials or use real, named ones with data-source."),
    "placeholder-content": ("floor", "Replace placeholder people, text, phones and addresses with real content or a marked stand-in."),
    "slop-gradient": ("floor", "Use flat brand tokens; a gradient only depicts something real (sky, light), two close stops, no purple-to-pink."),
    "gradient-text": ("floor", "Set emphasis with size, weight or position, not gradient-filled text."),
    "default-accent": ("floor", "Tailwind indigo/violet is the default, not a choice: pick the direction's accent (or put the brand colour in brand.colors)."),
    "glow-shadow": ("floor", "Drop coloured glows; elevation is a border or one soft neutral shadow."),
    "sparkle-icon": ("floor", "No sparkles for AI features: name what the feature does in words."),
    "glyph-icon": ("reflex", "Unicode dingbats (check marks, hearts, phones) as icons: use one SVG set, or plain words."),
    "emoji-icon": ("floor", "Use one SVG icon set (aria-hidden, next to a label) or no icon. Never emoji or unicode glyphs as icons."),
    "transition-all": ("floor", "Name the properties: transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out)."),
    "animate-layout": ("floor", "Animate transform/opacity/clip-path only; accordions use grid-template-rows 0fr -> 1fr."),
    "scale-zero": ("floor", "Enter from scale(0.96) + opacity 0, never scale(0)."),
    "no-reduced-motion": ("floor", "Add @media (prefers-reduced-motion: reduce) that removes movement (keep opacity/colour)."),
    "no-focus-style": ("floor", "Focus outline removed with no replacement: add :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px }."),
    "focus-default": ("reflex", "Only the browser's default focus ring: design a :focus-visible style that fits the direction."),
    "no-viewport": ("floor", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">."),
    "img-no-alt": ("floor", "Every <img> needs alt: describe it for this page, or alt=\"\" if decorative."),
    "decorative-blob": ("reflex", "Remove blurred blobs/orbs; use the subject's real material as the visual."),
    "glass-everywhere": ("reflex", "Backdrop blur on one surface at most (e.g. a sticky header over imagery)."),
    "eyebrow-label": ("reflex", "Delete the eyebrow/kicker; let the heading do the work."),
    "tracked-caps": ("reflex", "Small tracked caps labels are a template habit: sentence case, or remove the label."),
    "decorative-numbering": ("reflex", "Numbers only for real sequences (steps, rankings); otherwise drop 01/02/03."),
    "accent-word": ("reflex", "Do not colour/italicise one word of a heading; style the whole line."),
    "template-punctuation": ("reflex", "Drop middle-dot meta strings and arrows glued to link text."),
    "side-stripe": ("reflex", "No thick one-side stripe on rounded boxes: use a full border, a tint, or a leading label."),
    "hard-offset-shadow": ("reflex", "Hard offset shadows belong to a brutalist direction only (waive with that reason)."),
    "default-font": ("reflex", "Pick a display face from the direction; Inter/Roboto/system alone reads as default."),
    "heavy-weight": ("reflex", "900 weight headings shout: use 600-700, or a face designed for heavy display."),
    "off-grid-spacing": ("reflex", "Use the 4px spacing scale tokens (--space-*), no one-off pixel values."),
    "hex-outside-tokens": ("reflex", "Move colours into the seven :root tokens; components use var(--token)."),
    "token-sprawl": ("reflex", "Too many distinct radii/weights: settle on 2-3 radii and 2-3 weights as tokens."),
    "static-badge": ("reflex", "Static New/Beta/Hot pills are filler: say what is new in words, or remove."),
    "default-icons": ("reflex", "Zap/rocket/shield/trending-up feature icons are the default kit: use content, not icons."),
    "entrance-everywhere": ("reflex", "One authored moment, not fade-up on every section."),
    "count-up": ("reflex", "Do not count numbers up from zero on load; show the real value (animate old -> new only)."),
    "decorative-pulse": ("reflex", "No endless pulse/ping on decoration; reserve it for a real live status."),
    "hover-scale": ("reflex", "Cards that grow on hover look templated: lift 2px or change the border instead."),
    "ease-in-ui": ("reflex", "ease-in feels sluggish on UI: use var(--ease-out) = cubic-bezier(0.23, 1, 0.32, 1)."),
    "long-ui-duration": ("reflex", "UI transitions <= 300ms; only the signature moment runs longer."),
    "carousel": ("reflex", "Carousels hide content: show the items as a list/grid, or one strong image."),
    "overflow-hidden-x": ("reflex", "Fix the overflowing element; overflow-x: clip only as a guard, never hidden on html/body."),
    "vw-width": ("reflex", "100vw includes the scrollbar and overflows: use 100% or a container."),
    "img-no-size": ("reflex", "Give images width/height or aspect-ratio to avoid layout shift."),
    "buzzword-copy": ("reflex", "Say the specific thing instead (what, for whom, how)."),
    "generic-copy": ("reflex", "Replace template microcopy with something specific to this product."),
    "vague-button": ("reflex", "Buttons are verb + object: 'Book a table', 'Send message'."),
    "announcement-pill": ("reflex", "Drop the 'New: ... ->' pill above the headline; put real news in its own section."),
    "staccato-slogan": ("reflex", "Three one-word sentences is a slogan template: write one plain sentence."),
    "exclaim-heading": ("reflex", "No exclamation marks in headings."),
    "placeholder-copy": ("floor", "No 'placeholder', 'coming soon', 'to be added', 'this demo' or 'fictional' on the page: use believable sample content marked data-sample (listed in comp.md), or leave the line out."),
    "dead-action": ("floor", "Every action reaches a real end state: no href=\"#\", no javascript:void, no disabled button standing in for a missing number or link."),
    "repeats-recent-build": ("floor", "This build reuses a recent build's display face or ground: pick a face and a ground of its own (config.py history list)."),
    "unbacked-user-source": ("floor", "data-source=\"user\" marks a figure the brief (brief.md) does not contain: use the brief's own figure, or drop the claim."),
    "mono-costume": ("reflex", "Monospace on labels, headings or prices is a 'technical' costume: keep mono for code, keys and data tables."),
    "straight-quotes": ("reflex", "Typeset quotes in headings and buttons: \u2019 and \u201c \u201d, not ' and \"."),
    "pill-on-square": ("reflex", "Pill-shaped chips on a square-cornered system: use the system's radius token."),
    "rotated-stamp": ("reflex", "A rotated stamp or badge is a novelty sticker: show the status in the type and colour system."),
}

STAT_NOUNS = r"(?:customers|users|teams|companies|clients|downloads|developers|businesses|members|people|installs|stores|creators|brands|subscribers|reviews|projects|countries|partners|students|patients)"
INVENTED_STAT = re.compile(
    r"\b\d{1,3}(?:[,.]\d{3})+\+?\s+" + STAT_NOUNS + r"|\b\d{1,3}(?:,\d{3})+\+" +
    r"|\b\d+(?:\.\d+)?\s?[kKmMbB]\+?\s+(?:[A-Za-z]+\s+)?" + STAT_NOUNS +
    r"|\b\d+(?:\.\d+)?\s?(?-i:[kKMB])\+(?!\w)" +   # "10K+" alone (lowercase m+ is an age: "6m+"): the stat-card number with its label in another element
    r"|\b\d{2,}\+\s+" + STAT_NOUNS +
    r"|\b\d{2,3}(?:\.\d+)?\s?%\s+(?:uptime|faster|accuracy|satisfaction(?!\s+guarantee)|of (?:customers|users|teams|clients))"
    r"|(?<![\d/.])[1-5]\.\d\s?/\s?5(?![\d/])|\b(?:rated|rating|stars?)\s*:?\s*[1-5](?:\.\d)?\s?/\s?5(?![\d/])"
    r"|\b\d+(?:\.\d+)?x\s+(?:faster|more|better|cheaper|quicker)\b"
    r"|[★⭐]{3,}", I)
UNVERIFIED = re.compile(r"\btrusted by\b|\bas seen (?:in|on)\s*(?::|(?-i:[A-Z]))|\bused by (?:thousands|millions|teams|over)\b"
                        r"|\bjoin (?:thousands|millions|over \d)|\baward[- ]winning\b|\brated \d", I)
PROOF_CLASS = re.compile(r"class(?:Name)?=[\"'][^\"']*\b(?:testimonials?|logo-?wall|logo-?cloud|client-?logos|trusted-?by)\b", I)
PLACEHOLDER = re.compile(r"lorem ipsum|\bdolor sit amet\b|\bjohn doe\b|\bjane doe\b|\bacme (?:inc|corp|co)\b|\bacme\b"
                         r"|\(555\)\s?\d{3}[- .]\d{4}|\(\d{3}\)\s?555[- .]\d{4}\b|\b\d{3}[-.]555[-.]\d{4}\b"
                         r"|(?<![\d#])(?<!\d[ .-])555[- .]\d{4}\b|\b123 main st|\byour company name\b|\bcompany name here\b", I)
GRADIENT = re.compile(r"(?:linear|radial|conic)-gradient\(((?:[^()]|\([^()]*\))*)\)", I)
TW_GRADIENT = re.compile(r"\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia|pink)-\d{2,3}\b")
GRADIENT_TEXT = re.compile(r"(?:-webkit-)?background-clip\s*:\s*text|\bbg-clip-text\b|-webkit-text-fill-color\s*:\s*transparent", I)
DEFAULT_HEX = {"#4f46e5", "#6366f1", "#4338ca", "#7c3aed", "#8b5cf6", "#a855f7", "#9333ea", "#6d28d9", "#818cf8", "#a78bfa", "#5b21b6"}
HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
TW_DEFAULT = re.compile(r"\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|decoration|shadow)-(?:indigo|violet|purple)-(?:400|500|600|700)\b")
SHADOW_DECL = re.compile(r"(?:box-shadow|filter)\s*:\s*([^;}\"']+)", I)
SPARKLE = re.compile(r"✨|(?:data-lucide|data-icon|icon|name)=[\"'][^\"']*sparkle|<Sparkles?\b|\bi-[\w-]*sparkle|\bsparkles?-icon\b", I)
EMOJI = re.compile("[\U0001F300-\U0001FAFF\U0001F000-\U0001F2FF\u2B50\u2B55\u2728\u2705\u274C\u2764\uFE0F]")
GLYPH = re.compile("[\u2600-\u2604\u2606-\u2727\u2729-\u27BF]")  # dingbats: check marks, hearts, phones, quote marks
TRANSITION_ALL = re.compile(r"transition\s*:\s*all\b|transition-property\s*:\s*all\b|\btransition-all\b|transition\s*:\s*[\d.]+m?s\b", I)
TRANSITION_DECL = re.compile(r"transition(?:-property)?\s*:\s*([^;}\"']+)", I)
LAYOUT_PROPS = re.compile(r"(?<![\w-])(?:width|height|max-height|min-height|top|left|right|bottom|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?)(?![\w-])", I)
KEYFRAMES = re.compile(r"@keyframes\s+[\w-]+\s*\{", I)
SCALE_ZERO = re.compile(r"scale\(\s*0(?:\s*,\s*0)?\s*\)|\bscale\s*:\s*0\s*[,;}]")
MOTION_PRESENT = re.compile(r"@keyframes|\banimation\s*:|animation-name|animation-timeline|\.animate\(|\bgsap\.|ScrollTrigger"
                            r"|transition[^;\"'{}]*\btransform\b|transition\s*:\s*all|\btransition-all\b", I)
FOCUS_STYLE = re.compile(r":focus-visible|:focus(?![\w-])|:focus-within|\bfocus(?:-visible|-within)?:[\w\[-]", I)
OUTLINE_NONE = re.compile(r"outline\s*:\s*(?:none|0)\b|\boutline-none\b", I)
INTERACTIVE = re.compile(r"<(?:a\s[^<>]*href|button|input|select|textarea)\b", I)
IMG_TAG = re.compile(r"<img\b[^<>]*>", I)
BLUR = re.compile(r"(?<!backdrop-)filter\s*:\s*[^;]*blur\(\s*(\d+)px|\bblur-(?:2xl|3xl)\b|\bblur-\[(\d+)px\]", I)
BACKDROP = re.compile(r"backdrop-filter\s*:|\bbackdrop-blur", I)
EYEBROW = re.compile(r"class(?:Name)?=[\"'][^\"']*\b(?:eyebrow|kicker|overline|pre-?title|section-label|super-?title)\b", I)
TW_TRACKED = re.compile(r"class(?:Name)?=[\"'][^\"']*\buppercase\b[^\"']*\btracking-(?:wide|wider|widest|\[)", I)
NUMBERING = re.compile(r">\s*0[1-9]\s*[./]?\s*<")
ACCENT_WORD = re.compile(r"<h[1-3]\b[^<>]*>[^<]{0,120}<(span|em|i|mark|strong)\b[^<>]*>\s*[^<\s]+(?:\s[^<\s]+)?\s*</\1>", I)
MIDDOT = re.compile(r"\s·\s")
ARROW_LINK = re.compile(r"(?:→|->|›|»|&rarr;)\s*</(?:a|button)>", I)
OFFSET_SHADOW = re.compile(r"box-shadow\s*:\s*(?!inset)(-?\d+)px\s+(-?\d+)px\s+0(?:px)?\s", I)
TW_OFFSET = re.compile(r"\bshadow-\[\-?\d+px_\-?\d+px_0")
FONT_FAMILY = re.compile(r"font-family\s*:\s*([^;}\"]+)", I)
DEFAULT_FAMILIES = {"inter", "roboto", "arial", "helvetica", "helvetica neue", "system-ui", "-apple-system",
                    "blinkmacsystemfont", "segoe ui", "sans-serif", "ui-sans-serif", "open sans"}
HEAVY = re.compile(r"font-weight\s*:\s*900\b|\bfont-black\b", I)
SPACING_DECL = re.compile(r"(?<![\w-])(?:margin|padding|gap|row-gap|column-gap|inset)(?:-[a-z]+)*\s*:\s*([^;}\"']+)", I)
PX_VAL = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)px")
TW_ARB = re.compile(r"\b(?:-?m[trblxy]?|p[trblxy]?|gap(?:-[xy])?|space-[xy]|inset|top|left|right|bottom)-\[(\d+(?:\.\d+)?)px\]")
RADIUS = re.compile(r"border-radius\s*:\s*([^;}\"']+)", I)
WEIGHT = re.compile(r"font-weight\s*:\s*(\d{3})", I)
STATIC_BADGE = re.compile(r">\s*(?:New|Beta|Hot|NEW|BETA|HOT)!?\s*<")
DEFAULT_ICONS = re.compile(r"data-lucide=[\"'](?:zap|rocket|shield|shield-check|trending-up|bolt|star|sparkles)[\"']"
                           r"|<(?:Zap|Rocket|ShieldCheck|TrendingUp|Bolt)Icon?\b|(?:icon|name)=[\"'](?:bolt|rocket-launch|shield-check|arrow-trending-up)[\"']", I)
ENTRANCE = re.compile(r"class(?:Name)?=[\"'][^\"']*\b(?:fade-?up|fade-?in(?:-up)?|reveal|animate-on-scroll|slide-?up|scroll-reveal)\b|\bdata-(?:aos|reveal|animate)\b", I)
COUNT_UP = re.compile(r"count-?up|countUp|data-count(?:er|-to)?\b|animateValue|odometer", I)
PULSE = re.compile(r"animation[^;{}]*\b(?:pulse|ping|blink)\b[^;{}]*infinite|\banimate-(?:pulse|ping|bounce)\b", I)
HOVER_SCALE = re.compile(r":hover[^{]*\{[^}]*scale\(\s*(?:1\.(?:0[4-9]|[1-9]\d*)|[2-9])|\bhover:scale-(?:105|110|125|150)\b", I)
EASE_IN = re.compile(r"(?:transition|animation)(?:-timing-function)?\s*:[^;{}]*\bease-in\b(?!-out)|\bease-in\b(?!-out)(?=[\"'\s])", I)
DURATION = re.compile(r"(\d+(?:\.\d+)?)(ms|s)\b", I)
TW_LONG = re.compile(r"\bduration-(?:700|1000)\b")
CAROUSEL = re.compile(r"\b(?:swiper|slick|carousel|splide|flickity|embla)\b", I)
OVERFLOW_X = re.compile(r"(?:^|[},\s])(?:html|body)\b[^{]*\{[^}]*overflow(?:-x)?\s*:\s*hidden", I)
VW = re.compile(r"(?<![\w-])(?:width|min-width)\s*:\s*100vw", I)
BUZZ = re.compile(r"\b(?:seamless(?:ly)?|effortless(?:ly)?|supercharge[sd]?|unlock (?:your|the)|unleash|revolutioni[sz]e[sd]?|game[- ]changer|cutting[- ]edge"
                  r"|next[- ]level|world[- ]class|best[- ]in[- ]class|all[- ]in[- ]one|synergy|elevate your|empower(?:s|ing)? (?:you|your|teams)"
                  r"|transform your|in today'?s fast[- ]paced|loved by (?:thousands|millions|teams|developers|creators|customers))\b", I)
GENERIC = re.compile(r"welcome back!|oops!? something went wrong|click the button below|no credit card required|get started today!?", I)
VAGUE_BTN = re.compile(r"<button\b[^<>]*>\s*(?:Submit|Click here|Click)\s*</button>|<input\b[^<>]*value=[\"']Submit[\"']|>\s*Click here\s*<", I)
LEARN_MORE = re.compile(r">\s*Learn more\s*(?:→|->|&rarr;)?\s*<", I)
ANNOUNCE = re.compile(r"\b(?:New|Introducing|Announcing|Just launched|Now live)\s*[:!\u00b7\u2014-]\s*[^<>\n]{2,60}?(?:\u2192|->|&rarr;|\u203a)"
                      r"|class(?:Name)?=[\"'][^\"']*\b(?:announcement|announce-?pill|hero-?pill|top-?pill)\b", I)
STACCATO = re.compile(r"\b[A-Z][a-z]{2,}\.\s+[A-Z][a-z]{2,}\.\s+[A-Z][a-z]{2,}\.")
EXCLAIM = re.compile(r"<h[1-6]\b[^<>]*>[^<]*!\s*</h[1-6]>", I)
PLACEHOLDER_COPY = re.compile(
    r"\bplaceholder\b|\bcoming soon\b|\bto be (?:added|confirmed|announced)\b|\b(?:details?|links?|photos?|pictures?|address|number|title|hours|prices?|dates?)s? (?:to come|to follow)\b"
    r"|\bnot (?:live|connected|open) yet\b|\b(?:isn't|is not) (?:connected|live) yet\b|\bthis demo\b|\bdemo only\b|\bdesign (?:study|showcase)\b|\bfictional\b"
    r"|\bnothing (?:entered here )?(?:is|was|gets) (?:saved|sent|stored)\b|\bsends nothing\b|\bstand-?in\b|(?-i:\bTB[CDA]\b)", I)
DEAD_HREF = re.compile(r"<a\b[^<>]*\bhref\s*=\s*[\"'](?:#|javascript:[^\"']*)?[\"']", I)
DISABLED_BTN = re.compile(r"<button\b[^<>]*\bdisabled\b[^<>]*>|<(?:a|button)\b[^<>]*\baria-disabled\s*=\s*[\"']true[\"'][^<>]*>", I)
MONO_FAMILY = re.compile(r"font-family\s*:\s*([^;}]*(?:\bmono\b|monospace|courier|consolas|menlo)[^;}]*)", I)
MONO_OK_SEL = re.compile(r"\b(?:code|pre|kbd|samp|var|table|td|th|tbody|thead|time|data|output)\b|\.(?:code|kbd|key|mono|num|figure|data|log|terminal|tabular)\w*|\[class", I)
HEADING_TEXT = re.compile(r"<(h[1-3]|button)\b[^<>]*>(.{0,400}?)</\1>", I | re.S)
ROTATE = re.compile(r"rotate\(\s*-?(?:[1-9]\d*(?:\.\d+)?|0?\.\d*[1-9])\s*deg\s*\)", I)
ROOT_BLOCK = re.compile(r":root\s*\{([^{}]*)\}", I)
ALLOW_INLINE = re.compile(r"gildmark-allow\s*:\s*([\w-]+)")
TRUSTED_OPEN = re.compile(r"<([a-zA-Z][\w-]*)\b[^<>]*\bdata-(?:source|standin)\b[^<>]*>")


# ---------- helpers ----------

class Doc:
    def __init__(self, path: Path, root: Path):
        self.path = path
        self.rel = str(path.relative_to(root)) if path.is_relative_to(root) else str(path)
        self.ext = path.suffix.lower()
        self.raw = path.read_text(encoding="utf-8", errors="replace")
        self._nl = [i for i, ch in enumerate(self.raw) if ch == "\n"]
        self.is_markup = self.ext in MARKUP
        self.text = visible_text(self.raw) if self.is_markup else ""
        self.trusted_text = visible_text(blank_trusted(self.raw)) if self.is_markup else ""
        self.css = css_only(self.raw, self.ext)
        self.allowed = set(ALLOW_INLINE.findall(self.raw))

    def line(self, offset: int) -> int:
        return bisect.bisect_left(self._nl, offset) + 1

    def excerpt(self, offset: int, length: int = 70) -> str:
        start = self.raw.rfind("\n", 0, offset) + 1
        end = self.raw.find("\n", offset)
        line = self.raw[start:end if end != -1 else None]
        if len(line) > length and offset - start > length // 2:
            a = offset - start - length // 3
            return "..." + line[a:a + length].strip() + "..."
        line = line.strip()
        return line[:length] + ("..." if len(line) > length else "")


def _blank(s: str) -> str:
    return re.sub(r"[^\n]", " ", s)


def visible_text(raw: str) -> str:
    """Same length as raw; only visible text stays, everything else becomes spaces (newlines kept)."""
    out = re.sub(r"<script\b.*?(?:</script>|\Z)|<style\b.*?(?:</style>|\Z)|<!--.*?(?:-->|\Z)|\{/\*.*?(?:\*/\}|\Z)", lambda m: _blank(m.group()), raw, flags=re.S | I)
    out = re.sub(r"<[^<>]*>", lambda m: _blank(m.group()), out)
    out = re.sub(r"\{[^{}]*\}", lambda m: _blank(m.group()), out)  # JSX/vue expressions
    return out


def blank_trusted(raw: str) -> str:
    """Blank the content of elements marked data-source / data-standin (user-supplied or stand-in)."""
    out = list(raw)
    for m in TRUSTED_OPEN.finditer(raw):
        tag = m.group(1)
        if tag.lower() in VOID_TAGS or m.group().endswith("/>"):
            continue
        depth = 1
        pat = re.compile(rf"<(/?){re.escape(tag)}\b[^<>]*?(/?)>", I)
        end = len(raw)
        for t in pat.finditer(raw, m.end()):
            if t.group(2):
                continue
            depth += -1 if t.group(1) else 1
            if depth == 0:
                end = t.start()
                break
        for j in range(m.end(), end):
            if out[j] != "\n":
                out[j] = " "
    return "".join(out)


VOID_TAGS = {"img", "input", "br", "hr", "meta", "link", "source", "area", "col", "embed", "track", "wbr", "image"}


def _in_trusted_tag(raw: str, offset: int) -> bool:
    start = raw.rfind("<", 0, offset)
    end = raw.find(">", offset)
    return start != -1 and bool(re.search(r"\bdata-(?:source|standin)\b", raw[start:end if end != -1 else None]))


def css_rules(css: str):
    """(selector, body, offset) for each innermost rule; linear time even on huge, brace-less text."""
    for b in re.finditer(r"\{([^{}]*)\}", css):
        start = max(css.rfind("}", 0, b.start()), css.rfind("{", 0, b.start())) + 1
        sel = css[start:b.start()].strip()
        if len(sel) > 300:
            sel = sel[-300:]
        yield sel, b.group(1), start + (len(css[start:b.start()]) - len(css[start:b.start()].lstrip()))


def css_only(raw: str, ext: str) -> str:
    """Same length as raw; only CSS (files, <style> blocks, style attributes) stays."""
    if ext in {".css", ".scss"}:
        return raw
    out = [" " if ch != "\n" else "\n" for ch in raw]
    for m in re.finditer(r"<style\b[^<>]*>(.*?)</style>", raw, flags=re.S | I):
        out[m.start(1):m.end(1)] = list(m.group(1))
    for m in re.finditer(r"\bstyle=\"([^\"]*)\"", raw):
        out[m.start(1):m.end(1)] = list(m.group(1))
    return "".join(out)


def hue_of(color: str) -> tuple[float, float, float] | None:
    """Return (hue degrees, saturation, lightness) for a hex/rgb/hsl/named colour, else None."""
    c = color.strip().lower()
    named = {"purple": "#800080", "violet": "#ee82ee", "indigo": "#4b0082", "magenta": "#ff00ff", "fuchsia": "#ff00ff",
             "blueviolet": "#8a2be2", "mediumpurple": "#9370db", "darkviolet": "#9400d3", "orchid": "#da70d6",
             "plum": "#dda0dd", "rebeccapurple": "#663399", "hotpink": "#ff69b4", "deeppink": "#ff1493"}
    c = named.get(c, c)
    rgb = None
    if c.startswith("#"):
        h = c[1:]
        if len(h) in (3, 4):
            h = "".join(ch * 2 for ch in h[:3])
        if len(h) >= 6:
            try:
                rgb = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
            except ValueError:
                return None
    elif c.startswith("rgb"):
        nums = re.findall(r"[\d.]+%?", c)
        if len(nums) >= 3:
            rgb = tuple((float(n[:-1]) / 100 if n.endswith("%") else float(n) / 255) for n in nums[:3])
    elif c.startswith("hsl"):
        nums = re.findall(r"[\d.]+", c)
        if len(nums) >= 3:
            return float(nums[0]) % 360, float(nums[1]) / 100, float(nums[2]) / 100
    if rgb is None:
        return None
    hh, ll, ss = colorsys.rgb_to_hls(*rgb)
    return hh * 360, ss, ll


COLOR_TOKEN = re.compile(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:purple|violet|indigo|magenta|fuchsia|blueviolet|mediumpurple|darkviolet|orchid|plum|rebeccapurple|hotpink|deeppink)\b", I)


def is_slop_hue(color: str) -> bool:
    h = hue_of(color)
    if not h:
        return False
    hue, sat, light = h
    return 245 <= hue <= 335 and sat >= 0.3 and 0.15 <= light <= 0.9


def is_glow(color: str) -> bool:
    """A saturated, mid-to-light, fairly opaque colour: a neon glow, not a tinted ambient shadow."""
    h = hue_of(color)
    if not h or h[1] < 0.5 or not (0.3 <= h[2] <= 0.85):
        return False
    alpha = re.search(r"rgba?\([^)]*?[,/]\s*([\d.]+%?)\s*\)$", color.strip()) if color.count(",") >= 3 or "/" in color else None
    if alpha:
        a = alpha.group(1)
        a = float(a[:-1]) / 100 if a.endswith("%") else float(a)
        return a >= 0.25
    if re.fullmatch(r"#[0-9a-fA-F]{8}", color.strip()):
        return int(color.strip()[7:9], 16) / 255 >= 0.25
    return True


# ---------- scan ----------

def scan(docs: list[Doc], brand_colors: set[str], brand_fonts: set[str] = frozenset(), opts: dict | None = None) -> list[Finding]:
    found: list[Finding] = []
    opts = opts or {}

    def add(rule: str, doc: Doc, offset: int, excerpt: str | None = None):
        tier, hint = RULES[rule]
        found.append(Finding(rule, tier, doc.rel, doc.line(offset), excerpt or doc.excerpt(offset), hint))

    def each(rule: str, doc: Doc, pattern: re.Pattern, text: str, limit: int = 5, pred=None):
        n = 0
        for m in pattern.finditer(text):
            if pred and not pred(m):
                continue
            add(rule, doc, m.start())
            n += 1
            if n >= limit:
                break
        return n

    project_text = "".join(d.raw for d in docs)
    any_motion = None
    has_reduced = bool(re.search(r"prefers-reduced-motion|\bmotion-(?:reduce|safe):|useReducedMotion|reducedMotion", project_text))
    has_focus = bool(FOCUS_STYLE.search(project_text))
    has_aspect = "aspect-ratio" in project_text or re.search(r"\baspect-(?:video|square|\[)", project_text)

    for d in docs:
        raw, css = d.raw, d.css
        code = raw  # css-ish rules over raw catch <style>, style="", class names and JS strings

        # truth
        if d.is_markup:
            each("invented-stat", d, INVENTED_STAT, d.trusted_text)
            each("unverified-proof", d, UNVERIFIED, d.trusted_text)
            each("unverified-proof", d, PROOF_CLASS, blank_trusted(raw), limit=2, pred=lambda m, r=raw: not _in_trusted_tag(r, m.start()))
            each("placeholder-content", d, PLACEHOLDER, d.text)
            each("placeholder-copy", d, PLACEHOLDER_COPY, d.text, limit=4)
            each("dead-action", d, DEAD_HREF, raw, limit=3)
            low = raw.lower()
            for m in DISABLED_BTN.finditer(raw):
                label = re.sub(r"<[^<>]*>", "", raw[m.end():m.end() + 200].split("</", 1)[0]).strip().lower()
                pager = re.search(r"pag(?:er|ination|e-)|stepper|\bsteps?\b", low[max(0, m.start() - 300):m.end()])
                if re.fullmatch(r"(?:previous|prev|next|back|older|newer|first|last|[<>\u2039\u203a\u00ab\u00bb\u2190\u2192])(?: page)?", label) or pager:
                    continue  # a disabled 'Previous' on page 1 is a state, not a dead end
                if low.rfind("<form", 0, m.start()) <= low.rfind("</form", 0, m.start()):  # outside a form
                    add("dead-action", d, m.start())
                    break
            for m in HEADING_TEXT.finditer(raw):
                inner = re.sub(r"<[^<>]*>", "", m.group(2))
                if re.search(r"\w'\w|(?:^|\s)'\w|\w'(?:\s|$)|\"", inner):
                    add("straight-quotes", d, m.start())
                    break
            each("emoji-icon", d, EMOJI, d.text, limit=3)
            each("glyph-icon", d, GLYPH, d.text, limit=2)

        # old default
        for m in GRADIENT.finditer(code):
            cols = [c for c in COLOR_TOKEN.findall(m.group(1)) if c.lower() not in brand_colors]
            if any(is_slop_hue(c) for c in cols):
                add("slop-gradient", d, m.start())
        each("slop-gradient", d, TW_GRADIENT, code, limit=2)
        each("gradient-text", d, GRADIENT_TEXT, code, limit=2)
        for m in HEX_RE.finditer(code):
            if m.group().lower() in DEFAULT_HEX and m.group().lower() not in brand_colors:
                add("default-accent", d, m.start())
                break
        each("default-accent", d, TW_DEFAULT, code, limit=2)
        for m in SHADOW_DECL.finditer(code):
            val = m.group(1)
            if re.search(r"(?:^|,|\()\s*0(?:px)?\s+0(?:px)?\s+(\d{2,})px", val) and any(
                    is_glow(c) and c.lower() not in brand_colors for c in COLOR_TOKEN.findall(val)):
                blur = max(int(x) for x in re.findall(r"0(?:px)?\s+0(?:px)?\s+(\d+)px", val) or ["0"])
                if blur >= 12:
                    add("glow-shadow", d, m.start())
        each("glow-shadow", d, re.compile(r"\bshadow-(?:indigo|purple|violet|blue|pink|cyan|fuchsia)-\d{3}(?:/\d+)?\b"), code, limit=1)
        each("sparkle-icon", d, SPARKLE, code, limit=2)

        # motion
        each("transition-all", d, TRANSITION_ALL, code, limit=3)
        for m in TRANSITION_DECL.finditer(code):
            if LAYOUT_PROPS.search(m.group(1)):
                add("animate-layout", d, m.start())
        for m in KEYFRAMES.finditer(code):
            depth, i = 1, m.end()
            while i < len(code) and depth:
                depth += {"{": 1, "}": -1}.get(code[i], 0)
                i += 1
            body = code[m.end():i]
            if re.search(r"(?<![\w-])(?:width|height|top|left|right|bottom|margin|padding)(?:-[a-z]+)?\s*:", body, I):
                add("animate-layout", d, m.start())
        each("scale-zero", d, SCALE_ZERO, code, limit=2)
        mm = MOTION_PRESENT.search(code)
        if mm and any_motion is None:
            any_motion = (d, mm.start())

        # access
        if d.ext in {".html", ".htm"} and re.search(r"<html\b", raw, I) and not re.search(r"name\s*=\s*[\"']?viewport\b", raw, I):
            add("no-viewport", d, 0, "<html> without <meta name=viewport>")
        if d.is_markup:
            for m in IMG_TAG.finditer(raw):
                tag = m.group()
                if not re.search(r"\balt\s*=", tag, I):
                    add("img-no-alt", d, m.start())
                elif not (re.search(r"\bwidth\s*=", tag, I) and re.search(r"\bheight\s*=", tag, I)) and not has_aspect:
                    add("img-no-size", d, m.start())
        if not has_focus:
            for m in OUTLINE_NONE.finditer(code):
                add("no-focus-style", d, m.start(), "outline removed and no :focus-visible style anywhere")
                break

        # new default
        for m in BLUR.finditer(code):
            px = m.group(1) or m.group(2)
            if px is None or int(px) >= 40:
                add("decorative-blob", d, m.start())
                break
        if d.is_markup:
            each("eyebrow-label", d, EYEBROW, raw, limit=2)
            each("tracked-caps", d, TW_TRACKED, raw, limit=2)
            nums = list(NUMBERING.finditer(raw))
            if len(nums) >= 2:
                add("decorative-numbering", d, nums[0].start())
            each("accent-word", d, ACCENT_WORD, raw, limit=2)
            mids = list(MIDDOT.finditer(d.text))
            if len(mids) >= 2:
                add("template-punctuation", d, mids[0].start())
            each("template-punctuation", d, ARROW_LINK, raw, limit=1)
            each("static-badge", d, STATIC_BADGE, raw, limit=2)
            icons = list(DEFAULT_ICONS.finditer(raw))
            if len(icons) >= 2:
                add("default-icons", d, icons[0].start())
            ent = list(ENTRANCE.finditer(raw))
            if len(ent) >= 5:
                add("entrance-everywhere", d, ent[0].start(), f"{len(ent)} elements with entrance-animation classes")
            each("vague-button", d, VAGUE_BTN, raw, limit=2)
            lm = list(LEARN_MORE.finditer(raw))
            if len(lm) >= 3:
                add("vague-button", d, lm[0].start(), f"{len(lm)} identical 'Learn more' links")
            each("exclaim-heading", d, EXCLAIM, raw, limit=2)
            each("buzzword-copy", d, BUZZ, d.text, limit=4)
            each("generic-copy", d, GENERIC, d.text, limit=3)
            each("staccato-slogan", d, STACCATO, d.text, limit=1)
            each("announcement-pill", d, ANNOUNCE, raw, limit=1)
        # CSS rule blocks: tracked caps, side stripe
        for b in re.finditer(r"\{([^{}]*)\}", css):
            body = b.group(1)
            if re.search(r"text-transform\s*:\s*uppercase", body, I):
                ls = re.search(r"letter-spacing\s*:\s*(-?[\d.]+)(em|px|rem)", body, I)
                if ls:
                    v = float(ls.group(1)) * (16 if ls.group(2).lower() != "px" else 1)
                    size = re.search(r"font-size\s*:\s*([\d.]+)(rem|em|px)", body, I)
                    big = size and float(size.group(1)) * (16 if size.group(2).lower() != "px" else 1) >= 28
                    if v >= 1.0 and not big:
                        add("tracked-caps", d, b.start(1))
            bl = re.search(r"border-(?:left|inline-start)\s*:\s*(\d+)px", body, I)
            if bl and int(bl.group(1)) >= 3 and re.search(r"border-radius\s*:\s*(?!0[\s;]|0$)", body, I):
                add("side-stripe", d, b.start(1))
        each("side-stripe", d, re.compile(r"class(?:Name)?=[\"'][^\"']*\bborder-l-(?:4|8|\[\d+px\])\b[^\"']*\brounded"), raw, limit=1)
        for m in OFFSET_SHADOW.finditer(code):
            if m.group(1) != "0" or m.group(2) != "0":
                add("hard-offset-shadow", d, m.start())
                break
        each("hard-offset-shadow", d, TW_OFFSET, code, limit=1)
        each("heavy-weight", d, HEAVY, code, limit=2)
        mono_rules = []
        for sel, body, at in css_rules(css):
            if (MONO_FAMILY.search(body) or re.search(r"font-family\s*:\s*var\(--font-mono\)", body, I)) \
                    and sel and not sel.startswith("@") and ":root" not in sel and not MONO_OK_SEL.search(sel):
                mono_rules.append(at)
        if len(set(mono_rules)) >= 3:
            add("mono-costume", d, min(mono_rules), f"{len(set(mono_rules))} non-code rules set in monospace")
        root = ROOT_BLOCK.search(css)
        rad = re.search(r"--radius[\w-]*\s*:\s*([\d.]+)(px|rem)", root.group(1), I) if root else None
        if rad and float(rad.group(1)) * (16 if rad.group(2).lower() == "rem" else 1) <= 4:
            for m in RADIUS.finditer(css):
                v = re.match(r"\s*([\d.]+)(px|rem|vh|vmax)?", m.group(1))
                if v and (v.group(2) in ("vh", "vmax") or float(v.group(1)) * (16 if v.group(2) == "rem" else 1) >= 99):
                    add("pill-on-square", d, m.start())
                    break
        for sel, body, at in css_rules(css):
            if re.search(r"\b(?:stamp|badge|sticker|seal|tag)\b", sel, I) and ROTATE.search(body):
                add("rotated-stamp", d, at)
                break

        off = []
        for m in SPACING_DECL.finditer(css):
            for px in PX_VAL.findall(m.group(1)):
                v = float(px)
                if v >= 4 and v % 4:
                    off.append(m.start())
        for m in TW_ARB.finditer(raw):
            v = float(m.group(1))
            if v >= 4 and v % 4:
                off.append(m.start())
        if len(off) >= 2:
            add("off-grid-spacing", d, off[0], f"{len(off)} spacing values off the 4px scale")

        no_comments = re.sub(r"/\*.*?(?:\*/|\Z)", lambda m: _blank(m.group()), css, flags=re.S)  # the Picks stamp lives in a comment
        stripped = re.sub(r"(?::root|\[data-theme[^\]]*\]|html(?:\[[^\]]*\])?|\.theme-[\w-]+)\s*\{[^{}]*\}", lambda m: _blank(m.group()), no_comments)
        hexes = [m for m in HEX_RE.finditer(stripped)]
        if len(hexes) >= 3:
            add("hex-outside-tokens", d, hexes[0].start(), f"{len(hexes)} raw hex colours outside :root tokens")

        radii = {v.strip() for v in RADIUS.findall(css) if "var(" not in v and v.strip() not in {"0", "50%", "999px", "9999px", "100%"}}
        weights = set(WEIGHT.findall(css))
        if len(radii) > 4:
            add("token-sprawl", d, css.lower().find("border-radius"), f"{len(radii)} distinct radii: {', '.join(sorted(radii)[:6])}")
        if len(weights) > 4:
            add("token-sprawl", d, css.lower().find("font-weight"), f"{len(weights)} distinct weights: {', '.join(sorted(weights))}")

        each("count-up", d, COUNT_UP, code, limit=1)
        each("decorative-pulse", d, PULSE, code, limit=2)
        each("hover-scale", d, HOVER_SCALE, code, limit=2)
        each("ease-in-ui", d, EASE_IN, code, limit=2)
        for m in TRANSITION_DECL.finditer(code):
            durs = [float(n) * (1 if u.lower() == "ms" else 1000) for n, u in DURATION.findall(m.group(1))]
            if durs and max(durs) > 500:
                add("long-ui-duration", d, m.start())
                break
        each("long-ui-duration", d, TW_LONG, code, limit=1)
        each("carousel", d, CAROUSEL, code, limit=1)
        each("overflow-hidden-x", d, OVERFLOW_X, css, limit=1)
        each("vw-width", d, VW, css, limit=2)

    # project-level
    if any_motion and not has_reduced:
        d, off = any_motion
        tier, hint = RULES["no-reduced-motion"]
        found.append(Finding("no-reduced-motion", tier, d.rel, d.line(off), d.excerpt(off), hint))
    if not has_focus and any(INTERACTIVE.search(d.raw) for d in docs if d.is_markup):
        if not any(f.rule == "no-focus-style" for f in found):  # the browser ring still shows: a reflex, not floor
            d = next(d for d in docs if d.is_markup and INTERACTIVE.search(d.raw))
            off = INTERACTIVE.search(d.raw).start()
            tier, hint = RULES["focus-default"]
            found.append(Finding("focus-default", tier, d.rel, d.line(off), "no focus style of its own anywhere", hint))
    if sum(len(BACKDROP.findall(d.raw)) for d in docs) >= 3:
        d = next(d for d in docs if BACKDROP.search(d.raw))
        off = BACKDROP.search(d.raw).start()
        tier, hint = RULES["glass-everywhere"]
        found.append(Finding("glass-everywhere", tier, d.rel, d.line(off), d.excerpt(off), hint))

    # history: this build against recent builds of other projects
    if opts.get("history") is not None:
        bg = face = None
        bg_at = None
        for d in docs:
            root = ROOT_BLOCK.search(d.css)
            if root and not bg:
                m = re.search(r"--bg\s*:\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b", root.group(1))
                if m:
                    bg, bg_at = m.group(1), (d, root.start())
                f = re.search(r"--font-(?:display|head(?:ing)?)\s*:\s*([^;]+)", root.group(1), I)
                if f and not face:
                    face = f.group(1).split(",")[0].strip().strip("'\"")
        if face or bg:
            repeats, _ = opts["history"]({"display": face, "bg": bg})
            if repeats:
                d, off = bg_at or (docs[0], 0)
                tier, hint = RULES["repeats-recent-build"]
                found.append(Finding("repeats-recent-build", tier, d.rel, d.line(off), "; ".join(repeats)[:160], hint))
    brief = opts.get("brief")
    if brief is not None:
        norm = re.sub(r"[,\s]", "", brief.lower())
        for d in docs:
            if not d.is_markup:
                continue
            for m in re.finditer(r"<([a-zA-Z][\w-]*)\b[^<>]*\bdata-source\s*=\s*[\"']user[\"'][^<>]*>(.*?)</\1>", d.raw, I | re.S):
                text = re.sub(r"<[^<>]*>", " ", m.group(2))
                for num in re.findall(r"\d[\d,]*(?:\.\d+)?\s?[kKmM%+]?", text):
                    n = re.sub(r"[,\s]", "", num.lower())
                    if n.rstrip("+") and n.rstrip("+") not in norm:
                        tier, hint = RULES["unbacked-user-source"]
                        found.append(Finding("unbacked-user-source", tier, d.rel, d.line(m.start()), f"{num.strip()} is not in brief.md", hint))
                        break

    # default font: judged across the project
    families = []
    for d in docs:
        for m in FONT_FAMILY.finditer(d.css):
            first = m.group(1).split(",")[0].strip().strip("'\"").lower()
            if first and not first.startswith("var(") and first not in {"inherit", "initial", "unset", "monospace"}:
                families.append((first, d, m.start()))
    if families and all(f[0] in DEFAULT_FAMILIES and f[0] not in brand_fonts for f in families):
        _, d, off = families[0]
        tier, hint = RULES["default-font"]
        found.append(Finding("default-font", tier, d.rel, d.line(off), d.excerpt(off), hint))
    return found


def collect(paths: list[str]) -> tuple[list[Path], Path]:
    files: list[Path] = []
    roots = []
    for p in paths:
        path = Path(p).resolve()
        if not path.exists():
            print(f"slopscan: {p}: no such file or folder", file=sys.stderr)
            sys.exit(2)
        if path.is_file():
            if path.suffix.lower() in EXTS:
                files.append(path)
            roots.append(path.parent)
        else:
            roots.append(path)
            for dirpath, dirnames, filenames in os.walk(path):
                dirnames[:] = sorted(n for n in dirnames if n not in SKIP_DIRS)
                for name in sorted(filenames):
                    f = Path(dirpath) / name
                    if f.suffix.lower() in EXTS and not name.endswith((".min.js", ".min.css")):
                        files.append(f)
    root = roots[0] if roots else Path.cwd()
    return files, root


def load_config(project: str | None) -> dict:
    if not project:
        return {}
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import config as gildmark_config  # noqa: E402
    try:
        cfg, _ = gildmark_config.resolve(project)
    except gildmark_config.ConfigError as e:
        print(f"slopscan: config error: {e}", file=sys.stderr)
        sys.exit(2)
    return cfg


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="slopscan.py", description="Find AI-look tells in a page or project.")
    ap.add_argument("paths", nargs="*")
    ap.add_argument("--project")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--strict", action="store_true", help="exit 1 on reflex findings too")
    ap.add_argument("--allow", action="append", default=[], help="waive a rule id")
    ap.add_argument("--list-rules", action="store_true")
    ap.add_argument("--brief", help="the brief's facts (default: brief.md in the scanned folder or <project>/.gildmark/brief.md)")
    ap.add_argument("--no-history", action="store_true", help="skip the recent-builds check")
    args = ap.parse_args(argv)

    if args.list_rules:
        for rid, (tier, hint) in RULES.items():
            print(f"{tier:6} {rid:22} {hint}")
        return 0
    if not args.paths:
        ap.error("give at least one file or folder")

    cfg = load_config(args.project)  # a bad config is reported first, even when there is nothing to scan
    files, root = collect(args.paths)
    if not files:
        print("slopscan: no scannable files (.html .css .js .jsx .tsx .vue .svelte .astro)", file=sys.stderr)
        return 2
    brand = cfg.get("brand", {}) or {}
    brand_colors = {v.lower() for v in (brand.get("colors", {}) or {}).values() if isinstance(v, str)}
    brand_fonts = {v.lower() for v in (brand.get("fonts", {}) or {}).values() if isinstance(v, str)}
    waivers = list(cfg.get("waivers", [])) + [{"rule": r, "reason": "--allow"} for r in args.allow]
    unknown = [w["rule"] for w in waivers if w.get("rule") not in RULES]
    if unknown:
        print(f"slopscan: unknown rule id in waivers: {', '.join(unknown)} (see --list-rules)", file=sys.stderr)
        return 2

    docs = [Doc(f, root) for f in files]
    opts: dict = {}
    brief_path = Path(args.brief) if args.brief else next((p for p in (root / "brief.md", root.parent / "brief.md",
                  Path(args.project) / ".gildmark" / "brief.md" if args.project else None) if p and p.exists()), None)
    if brief_path:
        if not brief_path.exists():
            print(f"slopscan: --brief {args.brief}: no such file", file=sys.stderr)
            return 2
        opts["brief"] = brief_path.read_text(encoding="utf-8", errors="replace")
    window = int((cfg.get("review", {}) or {}).get("history_window", 8)) if cfg else 8
    if not args.no_history and window > 0:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import config as gildmark_config  # noqa: E402
        ident = args.project or str(root)
        try:
            if gildmark_config.load_history():
                opts["history"] = lambda b: gildmark_config.history_conflicts(b, ident, window)
        except gildmark_config.ConfigError as e:
            print(f"slopscan: {e}", file=sys.stderr)
    if (cfg.get("copy", {}) or {}).get("missing_facts") == "slot":
        RULES["placeholder-copy"] = ("reflex", RULES["placeholder-copy"][1])
    findings = scan(docs, brand_colors, brand_fonts, opts)
    inline = {d.rel: d.allowed for d in docs}
    for f in findings:
        if f.rule in inline.get(f.file, set()):
            f.waived = "inline gildmark-allow"
            continue
        for w in waivers:
            rel = f.file.replace("\\", "/")
            if w.get("rule") == f.rule and (not w.get("files") or any(
                    fnmatch.fnmatch(rel, g) or fnmatch.fnmatch(rel.rsplit("/", 1)[-1], g) for g in w["files"])):
                f.waived = w.get("reason") or "config waiver"
                break

    seen: dict[tuple, Finding] = {}
    for f in findings:
        key = (f.rule, f.file, f.line)
        if key in seen:
            continue
        seen[key] = f
    findings = list(seen.values())
    order = {"floor": 0, "reflex": 1}
    findings.sort(key=lambda f: (f.waived is not None, order[f.tier], f.file, f.line))
    live = [f for f in findings if not f.waived]
    floor = sum(f.tier == "floor" for f in live)
    reflex = sum(f.tier == "reflex" for f in live)
    summary = {"files": len(docs), "floor": floor, "reflex": reflex, "waived": len(findings) - len(live),
               "verdict": "FAIL" if floor or (args.strict and reflex) else "PASS"}

    if args.json:
        print(json.dumps({"summary": summary, "findings": [asdict(f) for f in findings]}, indent=2, ensure_ascii=False))
    else:
        print(f"slopscan {summary['verdict']}: {floor} floor, {reflex} reflex, {summary['waived']} waived in {len(docs)} files")
        for f in findings:
            tag = "WAIVED" if f.waived else f.tier.upper()
            print(f"{tag:6} {f.rule:22} {f.file}:{f.line}  {f.excerpt}")
            print(f"{'':6} {'':22} -> {f.waived if f.waived else f.hint}")
    return 1 if summary["verdict"] == "FAIL" else 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    except Exception:
        pass
    sys.exit(main())
