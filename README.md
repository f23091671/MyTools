# MyTools

Personal plugins for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

| Tool | What it adds |
|---|---|
| [`dsh-agents-tab`](dsh-agents-tab/README.md) | A **Conventions** tab in the Plugins page: renders `~/.dsh/AGENTS.md` as Markdown and the recipe tables from `~/.dsh/command-recipes.md` with filtering, highlighting and per-row copy. Read-only. |

## Install a tool

Settings → **Plugins** → **Add plugin** → install a third-party plugin → **local directory**,
then pick the tool's folder (the one containing `package.json`).

## Layout

Each tool is a self-contained bundle package in its own directory, so several tools can
live here without interfering.
