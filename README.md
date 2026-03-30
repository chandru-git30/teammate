# Teammate — Context-Aware Git Scoring Engine

A Claude Code skill that scores and prioritizes your git changes so Claude focuses on what matters.

## Install (30 seconds)

```bash
git clone <repo-url> ~/teammate
ln -s ~/teammate ~/.claude/skills/teammate
```

Done. Open Claude Code in any git repo and run:

```
/teammate analyze
```

## What It Does

Analyzes your current branch vs main and scores every changed file using 7 factors:

| Factor | What it measures |
|--------|-----------------|
| File Weight | How critical this file category is (auth=9, docs=2) |
| Change Size | Lines added + deleted |
| Change Type | Added, modified, deleted, renamed |
| Blast Radius | How many other files depend on this one |
| Entropy | How scattered changes are across directories |
| Churn | How often this file has changed recently |
| Multi-Author | How many people have touched this file |

Output is grouped into HIGH / MEDIUM / LOW impact with actionable focus areas.

## Custom Config (Optional)

Add `.teammate.yml` to any repo root to customize weights:

```yaml
base_branch: main

weights:
  "src/payments/": 10
  "src/auth/": 9
  "tests/": 3

ignore:
  - "*.lock"
  - "node_modules/"
  - "tmp/"
```

## Requirements

- Claude Code
- Node.js (any recent version)
- A git repo with branches
