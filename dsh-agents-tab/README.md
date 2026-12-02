# dsh-agents-tab —— 「规范」选项卡

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的「插件」页加一个**只读**选项卡，
把散在 `~/.dsh/` 里的两份约定文档摆到界面上：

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

## 安装

插件是 [MyTools](https://github.com/f23091671/MyTools) 仓库里的一个独立目录。

```text
git clone https://github.com/f23091671/MyTools
```

**设置 → 插件 → 添加插件 → 安装第三方插件 → 本地目录** → 选 `MyTools/dsh-agents-tab`
（含 `package.json` 的那一层）→ 刷新页面。

没有运行时依赖，没有构建步骤，不需要 `npm install`。

### 关于「直接从 Git 仓库安装」

插件页也提供「Git 仓库」入口，但本仓库没有采用它，有两个具体原因：

- 本仓库是**一个仓库放多个工具**，插件位于 `dsh-agents-tab/` 子目录。从 Git 安装就必须指明子目录
  （pnpm 的 `#path:` 写法），这条路径尚未在本机验证过。
- 从 Git 安装得到的是装进 profile 的**副本**，之后 `git pull` 不会更新它，升级要重新安装；
  而本地目录安装是对你 clone 的**链接**，`git pull` 直接生效——这更符合「换机器同步」的用法。

如果条件允许，把单个插件放进独立仓库（`package.json` 在仓库根）时，
`github:用户名/仓库` 是最短的安装写法。

## 升级

```text
git pull
```

- 只改两份 md 的内容：什么都不用做，每次打开选项卡都重新读。
- 改了插件代码：**重启 DSH**。宿主半是 ES 模块，一个进程只加载一次，DSH 不会热替换插件包的 JS。

## 行为与限制

- **只读**。不写、不改名、不备份、不删除任何文件；要改约定请用编辑器或对话。
- **路径白名单**。宿主侧只认 `agents` / `recipes` 两个枚举键，浏览器不能要求读任意路径。
- **两份文件都来自解析后的 DSH 家目录**（`$DSH_HOME`，缺省 `~/.dsh`），实际路径显示在状态行。
- **单文件上限 512 KiB**。超限直接报错并给出字节数，不会截断后展示。
- **行尾与编码**：UTF-8 读取；探测 LF / CRLF 并显示，不做会改变内容的规整。
- **Markdown 由插件自己解析**，用 React 元素渲染：不注入 HTML、不加载第三方 Markdown 库。
- **不上传、不写日志**。文件内容只留在这个页面里。

## 兼容性

在 DSH **0.2.2-rc.5** 上实测通过（Windows 11 / Node 24）。

宿主半需要 `@deepseek-ai/dsh-typert-protocol`。因为插件是从 profile 之外链接进来的，裸导入可能解析不到，
所以加载顺序是：裸导入 → `$DSH_INSTALL_DIR` 同级目录 → `process.resourcesPath/app.asar/dsh/node_modules`，
加载到的始终是**目标机器自己安装的那一份**，不绑定版本、也不需要额外安装依赖。

未声明 `engines.dsh`：只在这一个版本验证过，写一个猜出来的区间反而会阻断别人安装。

## 开发

```text
node test/check.mjs
```

12 项检查，覆盖：真实 `AGENTS.md` / `command-recipes.md` 的字节数与行尾、处方表 16 行 4 列的解析
（含 `\|` 转义）、非法键拒绝、文件缺失 / 超大 / CRLF 分支、符号化家目录显示，以及 Markdown 解析器
对真实文档的处理和不产生 HTML 赋值。

## 许可

MIT，见 [LICENSE](LICENSE)。

---

## English

A **read-only** *Conventions* tab for the DeepSeek Harness Plugins page, next to MCP.

- **Global conventions** renders `~/.dsh/AGENTS.md` as Markdown with its resolved path, size,
  modification time and line-ending style.
- **Command recipes** renders the Markdown tables of `~/.dsh/command-recipes.md` with keyword
  filtering, match highlighting and a per-row **Copy** button for the command column.

Only two fixed document keys exist, the Host half never accepts a client-supplied path, files above
512 KiB are refused instead of truncated, and nothing is uploaded or logged. Markdown is parsed by
the plugin and rendered as React elements — no HTML injection, no third-party Markdown library.

Install this directory (`MyTools/dsh-agents-tab`, the level containing `package.json`) through
**Plugins → Add plugin → local directory**. No build step and no runtime dependencies.
Verified on DSH `0.2.2-rc.5`. MIT licensed.
