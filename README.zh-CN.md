<div align="center">

<img src="icon.svg" width="76" height="76" alt="dsh-cobalt-motion 图标">

# dsh-cobalt-motion · 钴蓝流光

**给 DeepSeek Harness Web 界面加一层轻量钴蓝流光：常驻边框、运行态加速和完成撒花。**

🇨🇳 中文 · 🇺🇸 <a href="README.md">English</a>

`dsh-cobalt-motion` 0.2.1 · DSH `^0.3.0-rc.4` · macOS / Linux / Windows · AGPL-3.0-only

<img src="https://raw.githubusercontent.com/onblog/dsh-cobalt-motion/main/docs/images/cobalt-motion-zh.png" alt="DeepSeek Harness 界面上的钴蓝流光与完成撒花" width="960">

</div>

---

`dsh-cobalt-motion` 是 DeepSeek Harness 的小型视觉插件：在页面外框、输入卡片、中间对话列和侧边栏添上缓慢的钴蓝流光。任务运行时流光会加速、变亮；一轮任务完成后，从输入区向上喷出一小段彩纸。无需配置。

## 功能

- **页面钴蓝流光**：一圈细而慢的流光沿页面外缘转动。
- **常驻流光环**：输入卡片、中间对话列和两侧边栏（打开时）都有同色的细流光。
- **运行态**：当前主视图会话正在运行任务时，所有流光转速更快、更亮并略微加宽。
- **提问强调**：DSH 的提问卡片出现时，增加更快的双流星环与更强光晕。
- **完成撒花**：只有以 `completed` 结束的一轮任务才从输入区向上撒出约一两秒的彩纸；中止、报错和 max-token 不触发。
- **减少动态效果**：系统开启 `prefers-reduced-motion: reduce` 时，流光停止转动，也不会撒花。
- **本地且私密**：不联网、不写存储、不读 Cookie、没有设置项，也不读取会话正文；只读取会话运行状态和最近一轮的结束原因。
- **零配置**：在「设置 → 插件」中启用即可；停用或卸载会移除全部效果。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| 宿主 | DSH `^0.3.0-rc.4` |
| Node.js | `>=20` |
| 操作系统 | macOS、Linux、Windows |
| 运行时依赖 | 无；React 与 ReactDOM 来自 DSH 的共享模块表 |
| 安装期构建脚本 | 无 |

## 安装

### 从 npm 安装（推荐）

```bash
dsh plugin --profile web add dsh-cobalt-motion
dsh --profile web --dump-config   # 出现 dsh-cobalt-motion 行即表示已安装
dsh --profile web                 # 重启后如未启用，在「设置 → 插件」中启用钴蓝流光
```

### 从 GitHub 安装（锁定 commit）

```bash
dsh plugin --profile web add "github:onblog/dsh-cobalt-motion#<commit>"
```

### 从本地目录安装

```bash
dsh plugin --profile web add ./dsh-cobalt-motion
```

### 卸载

```bash
dsh plugin --profile web remove dsh-cobalt-motion
```

## 使用

- 打开一个会话。插件启用期间，页面外框和列边框的流光常驻。
- 在当前主视图会话发消息或运行任务，流光会进入运行态，直到该会话停止。
- 后台会话正在运行不会触发布局上的运行态。
- DSH 提问弹窗出现时，卡片会显示更亮的双流光环；回答后随弹窗消失。
- 一轮任务以 `completed` 结束时，输入区会向上喷出一到两秒的彩纸。同一轮不会重复庆祝；同时挂载的两个会话之间还有两秒去重保护。
- 系统开启「减少动态效果」时，流光不旋转，也不触发撒花。

## 兼容性与设计

- 已在 DSH `0.3.0-rc.4` 实测。插件使用当前的 `shell.overlay` 与 `conversation.composer.dock` 槽位，以及它们提供的 `useSessions`、`useSession`、`useChat`、`sessionId` 标准 props。
- 流光依赖 DSH 当前的 DOM 标记（`data-composer-card`、`data-rightbar-col`、`data-sidebar-right-panel`、`data-rightbar-open`、`data-question-key`）。这些不是版本化的公共 API，DSH 升级后可能需要更新选择器；标记不存在时插件会安静地不生效。
- 撒花画布通过 React portal 挂到 `document.body`，因为输入区 dock 位于受裁切的卡片内，不能承载 fixed 浮层。
- 效果是透明覆盖层，底下的 DSH 明暗主题与表面颜色保持可见。
- 不保存设置。Host 侧入口是无副作用的 `apply`，三个效果都由 Client 模块负责。

## 目录结构

```text
client.js             客户端模块：外框流光、输入区/列边框、会话状态与撒花
index.js              Host 入口（空实现；效果都在客户端）
cordis.patch.yml      插入插件行的组合补丁
locale/               插件元数据（标题、描述、详情路径）
detail/               插件详情文档（中英）
docs/                 架构说明与截图
icon.svg              项目原创图标
test/                 Node 测试套件
scripts/verify.mjs    发布前一致性检查
```

## 开发与测试

```bash
npm test          # Node 测试：完成判定与会话检测
npm run verify    # 清单 / 语言包 / 详情 / 图标 / 截图 / 源码检查
npm run check     # 以上两项
npm pack --dry-run
```

CI 在 Ubuntu、macOS、Windows 上跑 Node 20、22、24，并检查打包文件清单。

改包名时，需同时修改 `package.json` 的 `name`、`client.js` 中 `__ModuleLoader__.load` 的 `id`，以及 `cordis.patch.yml` 的插件行 `name`。

## 尚未实现

- 没有颜色、速度、强度或声音设置。
- 不保存状态，不写日志。
- 不为后台会话触发动效；运行态只跟随当前主视图会话。
- 不加载外部资源、服务或依赖。

## 第三方组件

无。插件使用的 `react` 和 `react-dom` 由 DSH 的共享模块表提供；所有样式、画布绘制和图标都属于本仓库。

## 许可证

Copyright (C) 2026 Martin。

本项目以 [GNU Affero General Public License v3.0 only](LICENSE)（`AGPL-3.0-only`）发布。你可以自由使用、修改和再分发；通过网站提供修改版时，必须同时以同一许可证提供源代码，且不提供任何担保。

如果无法遵守 AGPL（例如闭源分发，或托管修改版但不公开源码），可以单独洽谈商业授权。请通过 [GitHub](https://github.com/onblog) 联系作者。
