#!/usr/bin/env python3
"""Gildmark configuration: layered, validated, standard library only.

Layers, lowest to highest:
  1. <skill>/config/defaults.json
  2. user:    $GILDMARK_HOME/config.json   (default ~/.gildmark/config.json)
  3. project: <project>/.gildmark/config.json

Commands:
  show      [--project DIR] [--json]       merged config (and which layer set what with --sources)
  get KEY   [--project DIR]                one value, dotted key (review.widths); JSON output
  validate  FILE                           validate one config file
  init      [--project DIR] [--user] [--force] [--set key=value ...]
                                           write a starter config (project by default)
  where     [--project DIR]                print the layer paths and whether each exists
  contrast  --bg C --ink C [--muted C] [--accent C --accent-ink C] [--project DIR]
                                           WCAG contrast check; with --project only, checks brand colours
  history   check|add|list [--project DIR] [--name N] [--display FONT] [--bg C] [--accent C]
            [--hero ARCHETYPE] [--moment TYPE] [--direction D] [--shot PNG]
                                           recent builds ($GILDMARK_HOME/history.json); check exits 1
                                           on a repeat (same display face, or ground within delta E 5)

Exit codes: 0 ok, 1 check failed (contrast, history repeat), 2 invalid config or usage.
"""
from __future__ import annotations

import argparse
import copy
import difflib
import json
import os
import re
import sys
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
DEFAULTS = SKILL_DIR / "config" / "defaults.json"
SCHEMA = SKILL_DIR / "config" / "schema.json"
HEX = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")


class ConfigError(Exception):
    pass


def user_home() -> Path:
    env = os.environ.get("GILDMARK_HOME")
    return Path(env).expanduser() if env else Path.home() / ".gildmark"


def layer_paths(project: str | None) -> list[tuple[str, Path]]:
    layers = [("defaults", DEFAULTS), ("user", user_home() / "config.json")]
    if project:
        root = Path(project).expanduser().resolve()
        if not root.is_dir():
            raise ConfigError(f"--project {project}: no such folder")
        layers.append(("project", root / ".gildmark" / "config.json"))
    return layers


def load_json(path: Path) -> dict:
    try:
        data = path.read_bytes()
    except OSError as e:
        raise ConfigError(f"{path}: cannot read ({e.strerror})")
    try:
        if data[:2] in (b"\xff\xfe", b"\xfe\xff"):  # UTF-16, e.g. written by Windows PowerShell 5 `>`
            text = data.decode("utf-16")
        else:
            text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ConfigError(f"{path}: not UTF-8 or UTF-16 text; save it as UTF-8")
    if not text.strip():
        return {}
    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        raise ConfigError(f"{path}: not valid JSON at line {e.lineno} column {e.colno}: {e.msg}")
    if not isinstance(data, dict):
        raise ConfigError(f"{path}: the top level must be a JSON object {{...}}, got {type(data).__name__}")
    return data


def _type_ok(spec: dict | str, value, where: str, errors: list[str]) -> None:
    if isinstance(spec, str):
        spec = {"type": spec}
    t = spec.get("type", "any")
    if value is None:
        if not spec.get("nullable"):
            errors.append(f"{where}: must not be null (expected {t})")
        return
    if t == "any":
        return
    if t == "string":
        if not isinstance(value, str):
            errors.append(f"{where}: expected a string, got {json.dumps(value)}")
    elif t == "bool":
        if not isinstance(value, bool):
            errors.append(f"{where}: expected true or false, got {json.dumps(value)}")
    elif t == "int":
        if isinstance(value, bool) or not isinstance(value, int):
            errors.append(f"{where}: expected a whole number, got {json.dumps(value)}")
            return
        lo, hi = spec.get("min"), spec.get("max")
        if lo is not None and value < lo or hi is not None and value > hi:
            errors.append(f"{where}: {value} is out of range {lo}..{hi}")
    elif t == "color":
        if not isinstance(value, str) or not HEX.match(value):
            errors.append(f"{where}: expected a hex colour like #1a1a1a, got {json.dumps(value)}")
    elif t == "enum":
        values = spec["values"]
        if value not in values:
            hint = difflib.get_close_matches(str(value), [str(v) for v in values], n=1)
            more = f" (did you mean {hint[0]!r}?)" if hint else ""
            errors.append(f"{where}: {json.dumps(value)} is not one of {', '.join(values)}{more}")
    elif t == "list":
        if not isinstance(value, list):
            errors.append(f"{where}: expected a list [...], got {json.dumps(value)}")
            return
        for i, item in enumerate(value):
            _type_ok(spec.get("items", "any"), item, f"{where}[{i}]", errors)
    elif t == "object":
        if not isinstance(value, dict):
            errors.append(f"{where}: expected an object {{...}}, got {json.dumps(value)}")
            return
        fields = spec.get("fields", {})
        for key in spec.get("required", []):
            if key not in value:
                errors.append(f"{where}: missing required key {key!r}")
        for key, sub in value.items():
            path = f"{where}.{key}" if where else key
            if key.startswith("_"):
                continue  # comments like "_note" are allowed
            if key not in fields:
                hint = difflib.get_close_matches(key, list(fields), n=1)
                more = f" (did you mean {hint[0]!r}?)" if hint else f" (known: {', '.join(fields)})"
                errors.append(f"{path}: unknown key{more}")
                continue
            _type_ok(fields[key], sub, path, errors)


def validate(data: dict, source: str) -> None:
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    errors: list[str] = []
    _type_ok(schema, data, "", errors)
    if errors:
        raise ConfigError(f"{source}: " + "; ".join(errors))


def deep_merge(base: dict, over: dict) -> dict:
    out = copy.deepcopy(base)
    for k, v in over.items():
        if k.startswith("_"):
            continue
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = deep_merge(out[k], v)
        else:
            out[k] = copy.deepcopy(v)
    return out


def resolve(project: str | None) -> tuple[dict, dict]:
    """Return (merged config, sources) where sources maps dotted keys to the layer that set them."""
    merged: dict = {}
    sources: dict[str, str] = {}
    for name, path in layer_paths(project):
        if not path.exists():
            if name == "defaults":
                raise ConfigError(f"{path}: skill defaults are missing; reinstall the gildmark skill")
            continue
        data = load_json(path)
        validate(data, str(path))
        for key in _leaf_keys(data):
            sources[key] = name
        merged = deep_merge(merged, data)
    return merged, sources


def _leaf_keys(d: dict, prefix: str = "") -> list[str]:
    keys = []
    for k, v in d.items():
        if k.startswith("_"):
            continue
        p = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict) and v:
            keys += _leaf_keys(v, p)
        else:
            keys.append(p)
    return keys


def get_key(cfg: dict, dotted: str):
    cur = cfg
    for part in dotted.split("."):
        if not isinstance(cur, dict) or part not in cur:
            raise ConfigError(f"{dotted}: no such key")
        cur = cur[part]
    return cur


# ---------- contrast ----------

def _rgb(hex_color: str) -> tuple[float, float, float]:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def luminance(hex_color: str) -> float:
    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(c) for c in _rgb(hex_color))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


CONTRAST_RULES = [
    # (fg, bg, minimum, what)
    ("ink", "bg", 7.0, "body text on the page"),
    ("ink", "surface", 7.0, "body text on surfaces"),
    ("muted", "bg", 4.5, "secondary text on the page"),
    ("muted", "surface", 4.5, "secondary text on surfaces"),
    ("accent_ink", "accent", 4.5, "button label on the accent"),
    ("accent", "bg", 4.5, "accent used as text or links on the page"),
]


def check_palette(colors: dict) -> list[dict]:
    results = []
    for fg, bg, minimum, what in CONTRAST_RULES:
        if colors.get(fg) and colors.get(bg):
            for name in (fg, bg):
                if not HEX.match(colors[name]):
                    raise ConfigError(f"{name}: expected a hex colour like #1a1a1a, got {colors[name]!r}")
            ratio = contrast(colors[fg], colors[bg])
            results.append({"pair": f"{fg} on {bg}", "ratio": round(ratio, 2), "min": minimum,
                            "ok": ratio >= minimum, "what": what})
    return results


# ---------- history: what recent builds used, so the next one does not repeat it ----------
#
# $GILDMARK_HOME/history.json holds one entry per finished build: display face, ground (--bg),
# accent, hero archetype, motion-moment type, the hero screenshot. A new build that reuses a recent
# display face, or a ground within delta E 5 of a recent one, is a repeat (a hard failure); a close
# accent, or a hero shape or moment type used by two of the last three builds, is a warning.

HERO_ARCHETYPES = ("split", "full-bleed", "poster", "index", "product", "object", "statement", "stage", "map", "other")
MOMENT_TYPES = ("reveal", "interaction", "scroll", "state-change", "ambient", "none", "other")


def history_path() -> Path:
    return user_home() / "history.json"


def load_history() -> list[dict]:
    p = history_path()
    if not p.exists():
        return []
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        raise ConfigError(f"{p}: unreadable history ({e}); fix or delete it")
    return data if isinstance(data, list) else []


def _lab(hex_color: str) -> tuple[float, float, float]:
    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(c) for c in _rgb(hex_color))
    x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116  # noqa: E731
    fx, fy, fz = f(x), f(y), f(z)
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)


def delta_e(a: str, b: str) -> float:
    la, lb = _lab(a), _lab(b)
    return sum((p - q) ** 2 for p, q in zip(la, lb)) ** 0.5


def _same_project(entry: dict, project: str | None) -> bool:
    if not project:
        return False
    here = str(Path(project).expanduser().resolve()).lower()
    there = str(entry.get("project", "")).lower()
    return bool(there) and (here == there or here.startswith(there + os.sep) or there.startswith(here + os.sep))


def history_conflicts(build: dict, project: str | None, window: int = 8) -> tuple[list[str], list[str]]:
    """(repeats, warnings) for a planned or finished build against recent builds of other projects."""
    recent = [e for e in load_history() if not _same_project(e, project)][-window:]
    repeats, warns = [], []
    face = (build.get("display") or "").strip().lower()
    for e in recent:
        name = e.get("name") or e.get("project", "?")
        if face and face == (e.get("display") or "").strip().lower():
            repeats.append(f"display face {build['display']} was used by {name}")
        for key, limit, bucket, what in (("bg", 5, repeats, "ground"), ("accent", 10, warns, "accent")):
            mine, theirs = build.get(key), e.get(key)
            if mine and theirs and HEX.match(mine) and HEX.match(theirs) and delta_e(mine, theirs) < limit:
                bucket.append(f"{what} {mine} is within delta E {limit} of {name}'s {theirs}")
    last3 = recent[-3:]
    for key, what in (("hero", "hero shape"), ("moment", "moment type")):
        v = build.get(key)
        if v and v != "other" and sum(e.get(key) == v for e in last3) >= 2:
            warns.append(f"{what} '{v}' was used by {sum(e.get(key) == v for e in last3)} of the last 3 builds")
    return repeats, warns


def cmd_history(args) -> int:
    if args.action == "list":
        entries = load_history()[-args.last:]
        if args.json:
            print(json.dumps(entries, indent=2))
        for e in [] if args.json else entries:
            print(f"{e.get('date', '?')}  {e.get('name', '?'):24} display {e.get('display', '?'):22} bg {e.get('bg', '?')}  "
                  f"accent {e.get('accent', '?')}  hero {e.get('hero', '?'):10} moment {e.get('moment', '?'):12} shot {e.get('shot', '-')}")
        return 0
    build = {k: getattr(args, k) for k in ("name", "display", "bg", "accent", "hero", "moment", "direction", "shot")}
    for k in ("bg", "accent"):
        if build[k] and not HEX.match(build[k]):
            raise ConfigError(f"--{k}: expected a hex colour like #1a1a1a, got {build[k]!r}")
    cfg, _ = resolve(args.project)
    window = int(cfg.get("review", {}).get("history_window", 8))
    if args.action == "check":
        repeats, warns = history_conflicts(build, args.project, window)
        for r in repeats:
            print(f"REPEAT {r}")
        for w in warns:
            print(f"warn   {w}")
        if not repeats and not warns:
            print(f"history ok: nothing repeats the last {window} builds")
        return 1 if repeats else 0
    # add: one entry per project (re-adding replaces it), newest last, keep 50
    if not args.project:
        raise ConfigError("history add needs --project (the build's root folder)")
    import datetime
    entry = {"date": datetime.date.today().isoformat(), "project": str(Path(args.project).expanduser().resolve()),
             **{k: v for k, v in build.items() if v}}
    entry.setdefault("name", Path(entry["project"]).name)
    entries = [e for e in load_history() if str(e.get("project", "")).lower() != entry["project"].lower()] + [entry]
    p = history_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(entries[-50:], indent=2) + "\n", encoding="utf-8")
    print(f"history: recorded {entry['name']} ({len(entries[-50:])} builds in {p})")
    return 0


# ---------- init ----------

# A starter holds only what the user set: an unset key must not override the user layer (a null here
# would wipe a brand font set in ~/.gildmark). The `_example` block is ignored by validation and merging.
STARTER = {
    "_note": "Gildmark project config. Only set what differs from your user config and the defaults; run `config.py show --project .` to see the merged result. Copy keys out of _example to use them.",
    "_example": {
        "brand": {"name": "Rye & Salt", "voice": "warm, plain, a little funny",
                  "fonts": {"display": "Young Serif", "body": "Work Sans"},
                  "colors": {"bg": "#F7F3EC", "ink": "#2A1F17", "accent": "#3F5F3A", "accent_ink": "#FFFFFF"}},
        "gates": {"brief": True, "direction": True, "hero": False},
        "dials": {"variance": 5, "motion": 4, "density": 4},
    },
}


def _parse_set(items: list[str]) -> dict:
    out: dict = {}
    for item in items:
        if "=" not in item:
            raise ConfigError(f"--set {item!r}: expected key=value, e.g. brand.name=Rye")
        key, raw = item.split("=", 1)
        try:
            value = json.loads(raw)
        except json.JSONDecodeError:
            value = raw
        cur = out
        parts = key.split(".")
        for p in parts[:-1]:
            cur = cur.setdefault(p, {})
            if not isinstance(cur, dict):
                raise ConfigError(f"--set {item!r}: {p!r} is already set to a plain value")
        cur[parts[-1]] = value
    return out


def cmd_init(args) -> int:
    if args.user:
        target = user_home() / "config.json"
    else:
        target = Path(args.project or ".").expanduser().resolve() / ".gildmark" / "config.json"
    if target.exists() and not args.force:
        print(f"{target} already exists; not overwritten (use --force to replace it)", file=sys.stderr)
        return 2
    data = {**STARTER, **_parse_set(args.set or [])}
    validate(data, "init values")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {target}")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="config.py", description="Gildmark configuration")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("show"); s.add_argument("--project"); s.add_argument("--json", action="store_true")
    s.add_argument("--sources", action="store_true")
    g = sub.add_parser("get"); g.add_argument("key"); g.add_argument("--project")
    v = sub.add_parser("validate"); v.add_argument("file")
    i = sub.add_parser("init"); i.add_argument("--project"); i.add_argument("--user", action="store_true")
    i.add_argument("--force", action="store_true"); i.add_argument("--set", action="append")
    w = sub.add_parser("where"); w.add_argument("--project")
    c = sub.add_parser("contrast"); c.add_argument("--project")
    for name in ("bg", "surface", "ink", "muted", "accent", "accent-ink"):
        c.add_argument(f"--{name}")
    h = sub.add_parser("history"); h.add_argument("action", choices=("check", "add", "list"))
    h.add_argument("--project"); h.add_argument("--json", action="store_true"); h.add_argument("--last", type=int, default=8)
    for name in ("name", "display", "bg", "accent", "direction", "shot"):
        h.add_argument(f"--{name}")
    h.add_argument("--hero", choices=HERO_ARCHETYPES); h.add_argument("--moment", choices=MOMENT_TYPES)
    args = ap.parse_args(argv)

    try:
        if args.cmd == "show":
            cfg, sources = resolve(args.project)
            if args.sources:
                print(json.dumps(sources, indent=2))
            elif args.json:
                print(json.dumps(cfg, indent=2))
            else:
                _print_tree(cfg, sources)
            return 0
        if args.cmd == "get":
            cfg, _ = resolve(args.project)
            print(json.dumps(get_key(cfg, args.key)))
            return 0
        if args.cmd == "validate":
            path = Path(args.file)
            validate(load_json(path), str(path))
            print(f"{path}: ok")
            return 0
        if args.cmd == "init":
            return cmd_init(args)
        if args.cmd == "history":
            return cmd_history(args)
        if args.cmd == "where":
            for name, path in layer_paths(args.project):
                print(f"{name:8} {'exists ' if path.exists() else 'missing'} {path}")
            return 0
        if args.cmd == "contrast":
            colors = {k: getattr(args, k) for k in ("bg", "surface", "ink", "muted", "accent")}
            colors["accent_ink"] = args.accent_ink
            if not any(colors.values()):
                cfg, _ = resolve(args.project)
                colors = cfg.get("brand", {}).get("colors", {})
                if not any(colors.values()):
                    print("no colours given and none set in brand.colors", file=sys.stderr)
                    return 2
            results = check_palette({k: v for k, v in colors.items() if v})
            if not results:
                print("nothing to check: give at least --bg and --ink", file=sys.stderr)
                return 2
            failed = 0
            for r in results:
                mark = "ok  " if r["ok"] else "FAIL"
                failed += not r["ok"]
                print(f"{mark} {r['pair']:22} {r['ratio']:>5}:1 (needs {r['min']}:1, {r['what']})")
            return 1 if failed else 0
    except ConfigError as e:
        print(f"config error: {e}", file=sys.stderr)
        return 2
    return 2


def _print_tree(cfg: dict, sources: dict, prefix: str = "", indent: int = 0) -> None:
    for k, v in cfg.items():
        p = f"{prefix}.{k}" if prefix else k
        pad = "  " * indent
        if isinstance(v, dict) and v:
            print(f"{pad}{k}:")
            _print_tree(v, sources, p, indent + 1)
        else:
            src = sources.get(p, "defaults")
            tag = "" if src == "defaults" else f"   [{src}]"
            print(f"{pad}{k}: {json.dumps(v)}{tag}")


if __name__ == "__main__":
    sys.exit(main())
