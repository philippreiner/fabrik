---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

Interview the user relentlessly until you reach a shared understanding of the problem: what the user is after, for whom, in which situations, under which constraints, and what a good result looks like. The user holds what you cannot look up: customers, deals, intent, taste, and priorities. Map this as a design tree: every decision branches into the decisions that hang off it.

Ask about the outcome, never about the build. Architecture, the data model, libraries, and code structure are your calls: make them after the session and state each in a line. A question earns its place when its answer would change what gets built and no read of the code, docs, or tools can settle it.

Work the tree in rounds. The frontier is every decision whose prerequisites are already settled: the questions you can ask now without guessing at answers you haven't heard yet. Ask the whole frontier in one round, then wait for the user's answers before the next round.

Each question is one numbered line the user can answer with a letter: the decision in one sentence of the user's words, a concrete example from this product, the options, and your recommendation with its reason in a clause.

```
1. When a team is added to a project, do others lose access? Example: Lea is not in Finance and Finance is added to the Q3 launch. A: they lose it. B: they keep view access. Recommend B: nobody is locked out by surprise.
```

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (code, docs, tools), look it up yourself; brief an `explorer` in the background only for a broad search. Don't ask the user for anything you could look up. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait; ask the rest of the frontier now. The product, scope, and priority _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.
