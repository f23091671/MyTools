# MyTools

个人用的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（简称 DSH）插件合集。
每个插件都是独立的 bundle，放在自己的目录里，互不影响。

| 插件 | 作用 | 状态 |
|---|---|---|
| [dsh-agents-tab](dsh-agents-tab/README.md) | 在「插件」页新增**「规范」**选项卡：把 `~/.dsh/AGENTS.md` 渲染成 Markdown，把 `~/.dsh/command-recipes.md` 的处方表渲染成真表格，支持关键字过滤、命中高亮、逐行复制命令。**只读**。 | 可用 |

## 安装

前提：本机已安装 DeepSeek Harness（插件在 **0.2.2-rc.5** 上实测通过）。

### 方式 A：直接从 Git 安装（最快）

**设置 → 插件 → 添加插件 → 安装第三方插件 → Git 仓库**，填：

```text
github:f23091671/MyTools#path:/dsh-agents-tab
```

`#path:` 用于多工具仓库里的子目录，本仓库实测可用。装进 profile 的是**副本**，
升级需要重新安装；**换安装来源后必须重启 DSH**。

### 方式 B：本地目录（开发用，`git pull` 直接生效）

```text
git clone https://github.com/f23091671/MyTools
```

**设置 → 插件 → 添加插件 → 安装第三方插件 → 本地目录**，
选中**要装的插件目录**（含 `package.json` 的那一层，例如 `MyTools/dsh-agents-tab`）。
profile 里建立的是指向该目录的链接，所以 `git pull` 之后代码立即是新的。

两种方式都不需要 `npm install`，没有构建步骤，零运行时依赖。
装完刷新页面，插件页选项卡行会多出对应入口（`dsh-agents-tab` 出现的是「规范」，位于 MCP 右侧）。

> 如果之前装过同一个插件、这次换了来源或挪了目录，重启前会报
> `failed to import: ENOENT ... <旧路径>`——DSH 在进程内保留解析路径，**重启一次即可**。

## 升级

- **方式 A（Git 副本）**：重新安装 + 重启 DSH。
- **方式 B（本地链接）**：`git pull` + 重启 DSH。
- 只改 `AGENTS.md` / `command-recipes.md` 这类被读取的文件内容：**不需要**任何操作，插件每次打开都重新读。

## 目录结构

```text
MyTools/
├── README.md                 # 本文件
└── dsh-agents-tab/           # 一个完整的 DSH bundle 包
    ├── package.json          # bundle 清单 + dsh.client 声明
    ├── cordis.patch.yml      # 向 profile 插入插件行
    ├── index.js              # 宿主半：文件读取 + 远程接口
    ├── doc-reader.js         # 纯读取逻辑（不依赖 harness，可单独测试）
    ├── wire.js / typert.js   # 两半共用的调用描述符
    ├── client.js             # 浏览器半：选项卡注册 + 视图
    ├── locale/{zh,en}.json   # 插件页显示的标题与描述
    ├── icon.svg
    └── test/check.mjs        # 纯 node 的自检脚本
```

## 说明

- 插件只读本地文件，**不上传任何内容、不写日志**。
- **`command-recipes.md` 不是 DSH 自带的功能。** 只有当你的 `AGENTS.md` 里写了「执行命令前先查处方表、
  成功后把做法回写」这类规则并按其维护时，这个文件才会存在。插件只是**查看器**，不会创建或整理它；
  文件不存在时「命令处方」子视图会显示带错误码（`E_DOC_MISSING`）的可读错误，而不是白屏。
- `AGENTS.md` 则由 DSH 自身作为指令文件加载，属于 DSH 的既有机制。
- 这两份 md 是你自己的用户数据，**不在本仓库里**，换机器需要自己带过去。
- 每个插件的页面（设置 → 插件 → 点插件名）里都有该插件自己的详细说明。

---

## English

A small collection of personal plugins for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).
Each tool is a self-contained bundle package in its own directory.

`dsh-agents-tab` adds a **Conventions** tab to the Plugins page: it renders `~/.dsh/AGENTS.md`
as Markdown and the recipe tables of `~/.dsh/command-recipes.md` with filtering, highlighting
and per-row copy. Read-only, no uploads, no build step.

Install it either from Git — `github:f23091671/MyTools#path:/dsh-agents-tab` (a copy inside the
profile; reinstall to update; restart DSH after changing the install source) — or from a clone as a
local directory (a link, so `git pull` takes effect). Verified on DSH `0.2.2-rc.5`.

Note that `command-recipes.md` is **not** a DSH feature: it exists only when a person writes a rule
into `AGENTS.md` that requires consulting a recipe table before running commands and recording
verified recipes afterwards. The plugin is a viewer for that file, not a generator.
