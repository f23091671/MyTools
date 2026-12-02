# MyTools

个人用的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（简称 DSH）插件合集。
每个插件都是独立的 bundle，放在自己的目录里，互不影响。

| 插件 | 作用 | 状态 |
|---|---|---|
| [dsh-agents-tab](dsh-agents-tab/README.md) | 在「插件」页新增**「规范」**选项卡：把 `~/.dsh/AGENTS.md` 渲染成 Markdown，把 `~/.dsh/command-recipes.md` 的处方表渲染成真表格，支持关键字过滤、命中高亮、逐行复制命令。**只读**。 | 可用 |

## 安装

前提：本机已安装 DeepSeek Harness（插件在 **0.2.2-rc.5** 上实测通过）。

1. 克隆仓库到任意目录：

   ```text
   git clone https://github.com/f23091671/MyTools
   ```

2. 在 DSH 里安装：**设置 → 插件 → 添加插件 → 安装第三方插件 → 本地目录**，
   选中**要装的插件目录**（含 `package.json` 的那一层，例如 `MyTools/dsh-agents-tab`）。

3. 刷新页面。插件页的选项卡行会多出对应入口（`dsh-agents-tab` 出现的是「规范」，位于 MCP 右侧）。

不需要 `npm install`，没有构建步骤，零运行时依赖。

## 升级

```text
git pull
```

- 只改 `AGENTS.md` / `command-recipes.md` 这类被读取的文件内容：**不需要**任何操作，插件每次打开都重新读。
- 改了插件代码：**重启 DSH** 才生效。宿主侧的插件是 ES 模块，一个进程只加载一次，DSH 不会热替换插件包的 JS。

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
- 每个插件的页面（设置 → 插件 → 点插件名）里都有该插件自己的详细说明。

---

## English

A small collection of personal plugins for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).
Each tool is a self-contained bundle package in its own directory.

`dsh-agents-tab` adds a **Conventions** tab to the Plugins page: it renders `~/.dsh/AGENTS.md`
as Markdown and the recipe tables of `~/.dsh/command-recipes.md` with filtering, highlighting
and per-row copy. Read-only, no uploads, no build step. Install the tool's directory
(the one containing `package.json`) through **Plugins → Add plugin → local directory**.
Verified on DSH `0.2.2-rc.5`.
