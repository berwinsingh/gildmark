## Problem

What is broken, missing, or still reads as AI-made?

## Change

What is the smallest change that solves it? Which files does it touch (SKILL.md, a reference, a script)?

## Verification

- [ ] `./scripts/smoke-test.sh` passes (manifests parse, `python3 -m unittest discover -s tests` passes)
- [ ] A new or changed scanner or shoot rule has a test, and the test fails when the rule is broken
- [ ] For a change to the instructions: I built at least one page with the changed skill and looked at the screenshots

## Scope

- [ ] No unrelated refactor or dependency (scripts stay Python stdlib and Node built-ins)
- [ ] Every platform manifest stays aligned, and versions changed together
- [ ] Documentation matches the behavior
- [ ] No secrets, private data, or generated screenshots committed
