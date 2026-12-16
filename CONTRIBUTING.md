# Contributing to Gildmark

Questions, ideas and builds you want to share belong in [Discussions](https://github.com/berwinsingh/gildmark/discussions). Reproducible bugs, and pages that still look AI-made, belong in [Issues](https://github.com/berwinsingh/gildmark/issues). Report vulnerabilities privately through the [Security tab](https://github.com/berwinsingh/gildmark/security/advisories/new).

## How the skill is laid out

```
skills/gildmark/
  SKILL.md          the phases: brief, shape, directions, hero, build, motion, review
  references/       the knowledge each phase reads (composition, typography, imagery, tells, rubric...)
  scripts/          slopscan.py (AI-tell scanner), shoot.mjs (screenshots and checks), config.py
  config/           defaults.json and schema.json, the knobs users set
  assets/           starter.html
tests/              unittest suite and fixtures
```

The scripts decide what can be checked mechanically. The model handles taste, and a fresh reviewer scores it against `references/rubric.md`.

## Pull requests

1. Fork the repository and branch from `main`.
2. Keep the change focused. Reuse what the skill already has before adding a file or a rule.
3. Scripts use the Python standard library (3.9 and later) and Node built-ins (18 and later) only.
4. A new scanner or shoot rule comes with a test that fails when the rule is broken, and a check that it does not fire on `tests/fixtures/clean.html`.
5. A change to the instructions is tried on at least one real build. Look at the screenshots, and say what changed.
6. Keep every manifest aligned: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `plugin.json` and `gemini-extension.json`. A version bump changes all of them together.
7. Run:

   ```sh
   ./scripts/smoke-test.sh
   ```

   It parses every manifest, validates the default config, and runs `python3 -m unittest discover -s tests`. The screenshot tests need Chrome, Edge or Chromium; set `CHROME_PATH` if it is somewhere unusual.

8. Open a pull request that explains the problem, the change, and the verification.

`main` is protected. Every change must pass the repository validation check before it can merge.

By contributing, you agree that your contribution is licensed under the repository's MIT License.
