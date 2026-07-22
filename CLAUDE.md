# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

This is a scratch/practice workspace ("바이브코딩 연습" = "vibe coding practice") for small, self-contained web apps built as single HTML files — no build system, package manager, or dependencies. Each app (e.g. `index.html`, the learning-style diagnostic quiz) is a standalone file with inline `<style>` and `<script>`; there is nothing to install and no compile step.

The repo is pushed to [github.com/kisgun78/vibe-coding-practice](https://github.com/kisgun78/vibe-coding-practice) and deployed on Vercel from that GitHub repo (static, no framework/build step) — pushes to `main` auto-deploy. `index.html` is the deployed root; if a second app is added later, keep `index.html` as the entry point (e.g. a small hub page linking out) rather than renaming it away, or add a `vercel.json` rewrite instead.

## Commands

There is no build, lint, or test tooling in this repo — these are plain static HTML files.

To preview a file:
- Open it directly in a browser (double-click, or `file://` URL), **or**
- Serve it locally so relative paths/fetch work: `npx http-server -p 8791` (Node is available; the system `python` command is a Windows Store stub that does nothing, not a real interpreter — don't rely on it).

There are no automated tests. Verify changes by opening the file in a browser and clicking through the actual flow.

## Architecture

Each HTML file in this repo follows the same single-file pattern (see `index.html` as the reference example):

- **Screens as sections, not routes**: The UI is divided into `<div class="screen">` blocks (e.g. start/quiz/result). Exactly one has the `active` class at a time; JS toggles visibility via `switchScreen(id)` rather than any router.
- **Content data is hardcoded in `<script>`**: Question text, answer options, and result copy live in plain JS objects/arrays at the top of the script block, separate from the rendering functions that consume them. When adding or editing content (questions, result types, copy), edit these data structures rather than the render functions.
- **State is module-level JS variables**, not a framework store (e.g. `currentQuestion`, `scores`, `nickname`). Everything resets via an explicit `restartTest()`-style function.
- **No network calls, no storage**: These apps run entirely client-side with no `localStorage`/`fetch`/backend. Keep new apps consistent with this unless a task explicitly asks for persistence or network access.
- **Mobile-first pastel styling**: CSS uses `:root` custom properties for the color palette and is written for narrow viewports first (max-width card centered on a gradient background).

When creating a new app in this repo, prefer following this same single-file structure (data objects → render functions → event handlers) rather than introducing a build step or splitting into multiple files, unless the user asks for that explicitly.
