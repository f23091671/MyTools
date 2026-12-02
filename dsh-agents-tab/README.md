# dsh-agents-tab —— 「规范」选项卡

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（简称 DSH）的「插件」页加一个**只读**选项卡，
把散在 `~/.dsh/` 里的两份文档摆到界面上：

- `~/.dsh/AGENTS.md` —— 全局工作约定（每次都要遵守的那几条）
- `~/.dsh/command-recipes.md` —— 命令处方表（执行命令前该抄哪条）

省掉「开编辑器 → 找文件 → Ctrl+F → 复制命令」这一串动作。

## 出现在哪里

**设置 → 插件**，选项卡行最右侧，排在「已安装 / 插件市场 / MCP」之后，标题「规范」（英文界面显示 *Conventions*）。

## 两个子视图

| 子视图 | 看到什么 | 能做什么 |
|---|---|---|
| **全局约定** | `AGENTS.md` 渲染后的 Markdown 正文；顶部一行状态：解析到的路径、字节数、最后修改时间、行尾风格、只读标记 | 重新加载 |
| **命令处方** | `command-recipes.md` 里的 Markdown 表格（要做的事 / 可抄的命令 / 别用 / 验证）；顶部状态行同上 | 关键字过滤、命中高亮、每行「复制」按钮（复制「可抄的命令」列） |

两个子视图切换时各自保留滚动位置；过滤框输入 `ASAR` 这类关键词即只剩相关行。

## 这两份文件是什么，从哪来

这一点很重要，否则装上后看不到内容会以为是 bug。

| 文件 | 来源 | 说明 |
|---|---|---|
| `AGENTS.md` | **DSH 自带机制** | DSH 的指令加载器会读取工作区/用户目录下的 `AGENTS.md`（或 `CLAUDE.md`）作为常驻提示词。没有这个文件时，DSH 本身也照常运行，只是没有全局约定。 |
| `command-recipes.md` | **个人约定产出，不是 DSH 自带** | 只有当你的 `AGENTS.md` 里写了「执行命令前先查处方表、成功做法回写到处方表」这类规则，并按规则维护时，这个文件才会存在且有内容。本插件只**读取**它，不创建、不追加、不整理。 |

换句话说：**这个选项卡是一个查看器，不是生成器。**

- 你没写过处方规则 → `command-recipes.md` 通常不存在 → 「命令处方」子视图显示一条带错误码的可读错误
  （`E_DOC_MISSING`），而不是白屏。这是预期行为。
- 你不维护它 → 里表内容会随时间过期；插件不会提醒你，也不会判断哪条命令还有效。

本机用的那套规则（供参考，不是插件的一部分）：命令前按「要做的事」查表 → 命中就照抄 → 没命中则正常执行，
成功后把做法回写到表格顶部并写上验证日期；失败两次就停下报告，失败记录另写 `command-failures.md`。
换一台机器时，这两份 md 属于**你自己的用户数据**，不在本仓库里，需要你自己带过去。

## 安装

本插件是 [MyTools](https://github.com/f23091671/MyTools) 仓库里的一个独立目录。有两种安装方式，取舍不同。

### 方式 A：直接从 Git 安装（最快，已验证）

**设置 → 插件 → 添加插件 → 安装第三方插件 → Git 仓库**，填：

```text
github:f23091671/MyTools#path:/dsh-agents-tab
```

`#path:` 是 pnpm 的多工具仓库子目录写法，本仓库实测可用。等价的 CLI 调用：

```text
plugin_manager install_bundle
  target = github:f23091671/MyTools#path:/dsh-agents-tab
```

- 装进 profile 的是**副本**（按 `package.json` 的 `files` 打包，因此不含 `test/`）。
- **装完必须重启 DSH** 才会加载（见下面的「已知行为」）。
- 之后升级 = 重新安装，`git pull` 对它无效。

### 方式 B：本地目录（开发用，`git pull` 直接生效）

```text
git clone https://github.com/f23091671/MyTools
```

**设置 → 插件 → 添加插件 → 安装第三方插件 → 本地目录** → 选 `MyTools/dsh-agents-tab`
（含 `package.json` 的那一层）。

- profile 里建的是指向该目录的**链接**，因此 `git pull` 之后代码就是新的。
- 代价：每台机器要 clone 一次；目录挪位置会导致链接失效，需要重装。

两种方式都没有运行时依赖、没有构建步骤、不需要 `npm install`。

### 已知行为：换安装来源或移动目录后要重启

DSH 在进程内保留插件的解析路径，`remove_bundle` + `install_bundle`、以及插件的停用/启用开关
都**不会**让它重新解析。如果把插件从「本地目录」换成「Git 安装」，或者挪了本地 clone 的位置，
重启前会看到：

```text
failed to import: ENOENT ... <旧路径>/index.js
```

**重启 DSH 即可恢复。** 这与官方「替换已安装的包需要重启才能加载新的模块代数」的说法一致。

## 升级

| 你装的是哪种 | 代码更新 | 两份 md 的内容更新 |
|---|---|---|
| 方式 A（Git 副本） | 重新安装 + 重启 DSH | 什么都不用做，每次打开都重新读 |
| 方式 B（本地链接） | `git pull` + 重启 DSH | 同上 |

只改 `AGENTS.md` / `command-recipes.md` 的内容时，两种方式都**不需要**重启：选项卡每次打开都重新读文件。

## 行为与限制

- **只读**。不写、不改名、不备份、不删除任何文件；要改约定请用编辑器或对话。
- **路径白名单**。宿主侧只认 `agents` / `recipes` 两个枚举键，浏览器不能要求读任意路径。
- **两份文件都来自解析后的 DSH 家目录**（`$DSH_HOME`，缺省 `~/.dsh`），实际路径显示在状态行。
- **单文件上限 512 KiB**。超限直接报错并给出字节数，不会截断后展示。
- **行尾与编码**：UTF-8 读取；探测 LF / CRLF 并显示，不做会改变内容的规整。
- **Markdown 由插件自己解析**，用 React 元素渲染：不注入 HTML、不加载第三方 Markdown 库。
- **不上传、不写日志**。文件内容只留在这个页面里。

## 兼容性

在 DSH **0.2.2-rc.5** 上实测通过（Windows 11 / Node 24），Git 安装与本地目录安装两种方式都验证过。

宿主半需要 `@deepseek-ai/dsh-typert-protocol`。为了让两种安装方式都能加载，解析顺序是：
裸导入 → `$DSH_INSTALL_DIR` 同级目录 → `process.resourcesPath/app.asar/dsh/node_modules`，
加载到的始终是**目标机器自己安装的那一份**，不绑定版本、也不需要额外安装依赖。

未声明 `engines.dsh`：只在这一个版本验证过，写一个猜出来的区间反而会阻断别人安装。

## 开发

```text
node test/check.mjs
```

需要在你 clone 的目录里跑（Git 安装的副本不含 `test/`）。12 项检查，覆盖：真实 `AGENTS.md` /
`command-recipes.md` 的字节数与行尾、处方表 16 行 4 列的解析（含 `\|` 转义）、非法键拒绝、
文件缺失 / 超大 / CRLF 分支、符号化家目录显示，以及 Markdown 解析器对真实文档的处理和不产生 HTML 赋值。

## 许可

MIT，见 [LICENSE](LICENSE)。

---

## English

A **read-only** *Conventions* tab for the DeepSeek Harness Plugins page, next to MCP.

- **Global conventions** renders `~/.dsh/AGENTS.md` as Markdown with its resolved path, size,
  modification time and line-ending style.
- **Command recipes** renders the Markdown tables of `~/.dsh/command-recipes.md` with keyword
  filtering, match highlighting and a per-row **Copy** button for the command column.

`AGENTS.md` is loaded by DSH itself as instruction context. `command-recipes.md` is **not** a DSH
feature: it only exists when a person writes a rule into `AGENTS.md` that requires consulting a
recipe table before running commands and recording verified recipes afterwards. This plugin is a
viewer, not a generator — it never creates or maintains that file, and a missing file shows a coded
error (`E_DOC_MISSING`) instead of a blank panel.

Install either from Git — `github:f23091671/MyTools#path:/dsh-agents-tab` (a copy inside the
profile; reinstall to update; restart DSH after changing the install source) — or from a clone as a
local directory (a link, so `git pull` takes effect). Both are verified on DSH `0.2.2-rc.5`; no
build step and no runtime dependencies. Only two fixed document keys exist, files above 512 KiB are
refused instead of truncated, Markdown is rendered as React elements, and nothing is uploaded or
logged. MIT licensed.
