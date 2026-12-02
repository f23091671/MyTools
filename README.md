# dsh-agents-tab

Adds a **Conventions** (中文：规范) tab to the **Plugins** page, right of **MCP**.

| Sub-view | What it shows |
|---|---|
| **Global conventions** (全局约定) | `~/.dsh/AGENTS.md`, rendered as Markdown, read-only, with path, size, modification time and line-ending style. |
| **Command recipes** (命令处方) | The Markdown tables of `~/.dsh/command-recipes.md` rendered as real tables, with keyword filtering, match highlighting and a **Copy** button per row (copies the command column). |

## Where it appears

Settings → **Plugins** → tab row → **Conventions**, after the shipped *Installed* tab and the MCP tab.

## Install

The package lives at the repository root, so either path works:

```text
# from a clone on this machine
Settings → Plugins → Add plugin → install a third-party plugin → local directory
  → pick the cloned folder (the one containing package.json)
```

On another machine: `git clone`, then install that folder the same way. The profile
records a link to the folder; the two user documents are never touched.

## Update

```text
git pull
```

- Content changes in `AGENTS.md` / `command-recipes.md` need nothing — the tab reads
  both files on every open.
- Code changes (files in this repository) take effect after **restarting DSH**:
  the Host half is an ES module loaded once per process, and DSH does not hot-replace
  a plugin package's JavaScript.

## Behaviour and limits

- **Read-only.** The tab never writes, never renames and never backs up files; edit both documents in an editor or through a conversation.
- Both files come from the resolved DSH home (`$DSH_HOME`, default `~/.dsh`). The resolved path is shown in the status row.
- Only two fixed document keys exist (`agents`, `recipes`); the browser cannot ask for an arbitrary path.
- A file larger than 512 KiB is refused with a visible error instead of being truncated.
- Markdown is parsed by this plugin and rendered with React elements — no HTML is injected, no third-party Markdown library is loaded.
- Nothing is uploaded and no file content is logged; the text stays in this page.

## Installing outside a profile-linked folder

The Host half loads `@deepseek-ai/dsh-typert-protocol` from the running installation
(bare import first, then `$DSH_INSTALL_DIR` / `process.resourcesPath`) because a
profile-linked package resolves from its own path outside the profile. Nothing needs
to be installed manually for this.

## Turning it off

Disable or remove the bundle in **Plugins**. The tab, the `agentsTab` Remote
namespace and the stylesheet all disappear with it; the two user documents are
untouched.

## Development

```text
node test/check.mjs
```

Checks the document reader against the real `~/.dsh` files plus the table and
Markdown parsers on the real documents.

## License

MIT — see `LICENSE`.
