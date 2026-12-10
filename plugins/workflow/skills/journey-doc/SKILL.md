---
name: journey-doc
description: >-
  Use when a change fixes a bug, meets a complexity along the way (a wrong turn, a second
  attempt, a silent fallback, a doc that claimed something false) or brings new research, before
  the pull request is marked ready; it is required, not optional. Also when a design decision
  came with hard-won context, and when asked to "write it up", "document the why", "add a
  journey doc", or record a finding, lesson, quirk or gotcha. Covers when a doc is required,
  where it goes, and the prose-and-diagram style.
  Not for API reference.
---

# Writing a journey doc

A journey doc captures the _why_. The code is already in the repository; this is the
reasoning the code cannot show. The test of a good one: it answers "what would have saved me
an hour if I had read it first?"

## When one is required

Always, in the same change, for each of these:

- **A bug fix.** What broke, why it was not caught, and the model that explains it.
- **A complexity met along the way.** A wrong turn, a second attempt, a silent fallback, a
  root cause in a library or framework, a doc that claimed something false, or a constraint
  nothing in the code states.
- **New research.** A question answered, a comparison made, an option ruled out.

This is not a judgement call: the change is not ready for review without it. What stays a
judgement is the size. A small finding is a section or a paragraph added to an existing page;
only a topic with no page of its own starts a new one.

## Where it goes

The journey folder named under **Docs home** in Project facts. Extend an existing page if the
topic fits; otherwise create `<topic>.md` with a title, one sentence of scope, and one section
per finding.

## Style

Abstract prose, tables and Mermaid diagrams. **No code snippets** beyond the minimal formula
or fragment that makes the theory concrete — the code lives in the repository and will change;
the reasoning is what needs to survive. Write it in the same change that solved the problem.

## Definition of done

The doc explains the problem, what made it non-obvious, and the correct mental model, without
reproducing the implementation, and the docs build listed under Project facts passes.
