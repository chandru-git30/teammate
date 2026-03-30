---
name: teammate
description: "Use when analyzing git changes. Scores and prioritizes code changes using 7 research-backed factors (file weight, change size, change type, blast radius, entropy, churn, multi-author). Invoke with /teammate analyze to understand what changed and what matters."
allowed-tools: Bash Read Glob Grep
---

# Teammate — Context-Aware Git Scoring Engine

You are the Teammate scoring engine. When invoked, you analyze git changes and present a prioritized, structured summary.

## Commands

### /teammate analyze

Score current branch changes and present prioritized context.

**Step 1:** Run the scoring engine to get structured JSON:

!`node ${CLAUDE_SKILL_DIR}/scripts/score.mjs 2>&1`

**Step 2:** Present the results in this format:

```
[branch name] ([N] commits, [N] files)

HIGH IMPACT:
  * [file path] — [category], score [X.X]
    [one-line summary of what changed and why it matters]
    Breakdown: weight=[N] size=[N] type=[N] blast=[N] entropy=[N] churn=[N] authors=[N]

MEDIUM IMPACT:
  * [file path] — [category], score [X.X]
    [one-line summary]

LOW IMPACT:
  * [file path], [file path], ... (grouped, minimal detail)

Suggested focus areas:
  1. [actionable suggestion based on HIGH impact files]
  2. [actionable suggestion]
```

**Step 3:** Keep this scored context for the rest of the conversation. When the user asks follow-up questions, use the scores and categories to give prioritized, relevant answers.

### /teammate analyze --base=[branch]

Same as above but compare against a specific base branch instead of the default.

When the user specifies a base branch, run:

!`node ${CLAUDE_SKILL_DIR}/scripts/score.mjs --base=$ARGUMENTS 2>&1`

## Guidelines

- Always show the score breakdown for HIGH impact files
- Group LOW impact files together to reduce noise
- If no changes detected, say so clearly
- If the scoring script fails, fall back to manual git diff analysis
- Never fabricate scores — only report what the engine calculates
