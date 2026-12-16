#!/bin/sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repo_root"

py=python3
if ! python3 -c 'import sys' >/dev/null 2>&1; then
  py=/usr/bin/python3
fi

for f in \
  LICENSE CONTRIBUTING.md CODE_OF_CONDUCT.md SECURITY.md SUPPORT.md assets/logo.png \
  skills/gildmark/SKILL.md \
  .github/PULL_REQUEST_TEMPLATE.md .github/ISSUE_TEMPLATE/bug_report.yml \
  .github/ISSUE_TEMPLATE/design_report.yml .github/ISSUE_TEMPLATE/config.yml; do
  test -f "$f" || { echo "error: $f is missing" >&2; exit 1; }
done

for f in \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json .codex-plugin/plugin.json \
  .agents/plugins/marketplace.json plugin.json gemini-extension.json \
  skills/gildmark/config/defaults.json skills/gildmark/config/schema.json; do
  "$py" -m json.tool "$f" >/dev/null || { echo "error: $f is not valid JSON" >&2; exit 1; }
done

# every manifest carries the same version
"$py" - <<'PY'
import json, sys
files = [".claude-plugin/plugin.json", ".codex-plugin/plugin.json", "gemini-extension.json"]
versions = {f: json.load(open(f, encoding="utf-8")).get("version") for f in files}
if len(set(versions.values())) != 1:
    sys.exit(f"error: manifest versions differ: {versions}")
PY

"$py" skills/gildmark/scripts/config.py validate skills/gildmark/config/defaults.json >/dev/null
"$py" -m unittest discover -s tests

echo "PASS: Gildmark manifests parse and the skill tests pass."
