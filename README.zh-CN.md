<div align="center">

<img src="icon.svg" width="76" height="76" alt="dsh-cobalt-motion 图标">

# dsh-cobalt-motion · 钴蓝流光

**让工作变成一场光秀：DeepSeek Harness Web 界面的极光、光环、涟漪、点火、余辉与撒花。**

🇨🇳 中文 · 🇺🇸 <a href="README.md">English</a>

`dsh-cobalt-motion` 0.4.1 · DSH `^0.2.0-rc.1 || ^0.3.0-rc.4 || ^0.4.0-rc.1` · macOS / Linux / Windows · AGPL-3.0-only

<img src="https://raw.githubusercontent.com/onblog/dsh-cobalt-motion/main/docs/images/cobalt-motion-zh.png" alt="带钴蓝极光、光环与彩色左侧栏的 DeepSeek Harness Web 界面" width="960">

</div>

---

`dsh-cobalt-motion` 把 DeepSeek Harness Web 界面变成一座会呼吸的钴蓝工位：极光沿边缘缓慢流动，光环围绕输入区和对话列，工具调用从输入区荡出涟漪，发送消息时点火，一轮完成时撒花并留下余辉。极光会随细指针轻微视差移动。

## 功能

- **极光**：四团柔和的钴蓝光围绕中央阅读区；空闲时静止，当前主任务运行时流得更快、更亮。
- **光环与轨道**：输入区、对话列和两侧边栏（打开时）都有匹配的钴蓝光边；页面外缘有一颗小光珠。空闲时保持静态画面，主任务运行且标签页可见时才开始流动。
- **对话顶部分割线流光**：运行任务时一条细钴蓝彗光沿标签栏下方的分割线扫过；空闲时只留淡淡静态光带。
- **彩色左侧栏**：纯 CSS 给左侧栏的入口与控制图标套用上下文统计图同款八色色盘（入口数量随意，颜色循环使用），鲸鱼标志与 DeepSeek HARNESS 字样变成青到紫的渐变，「新会话」按钮改成钴蓝到紫色渐变；左侧栏 HTML 结构不变。
- **运行态**：当前主视图会话运行时，光环、极光和页面轨道都更快更亮，一条淡淡的光带沿对话列下落。
- **空闲暂停**：主视图空闲、标签页隐藏或窗口失焦时，持续动效暂停，静态渐变仍保留。每次运行任务会给持续动效 10 秒预算，之后保持静态画面，任务本身继续；环形角度只在活动阶段以约 20 fps 的步进更新，页面外缘改用 140 px 光珠，不再旋转整屏锥形渐变层。
- **工具涟漪**：运行中的工具调用开始或结束时，输入区向外荡出一圈短暂的涟漪；只比较 call id（或名称）。
- **发送点火**：会话开始运行时，输入区连续闪出三圈亮光环、亮起钴蓝闪光，一枚更大的火箭从发送侧升空，拖着动画火焰与长光迹，一路飞到视口顶部。
- **完成余辉 + 撒花**：以 `completed` 结束的一轮任务会升起彩纸，并在页面上留下两三秒的边缘余辉。中止、失败和 max-token 不庆祝。
- **报错闪回**：以 `error` 结束的回合会闪一次红色涟漪后淡出。
- **提问强调**：DSH 提问弹窗出现时，卡片显示更快的双流星环和更强光晕。
- **极光视差**：极光会随细指针轻微移动；没有指针光晕，也不改变鼠标指针形状、焦点行为或文字光标。
- **减少动态效果**：系统开启 `prefers-reduced-motion: reduce` 时，停止所有旋转、隐藏光带，并跳过失焦/涟漪/撒花。
- **本地且私密**：不发起网络请求，不做遥测，不使用浏览器存储或 Cookie。只通过公开 slot props 读取会话元数据：运行标记、最近一轮的状态/结束原因、运行中的工具 call id；不读取消息正文、思考文本、工具参数或工具结果。
- **零配置**：在「设置 → 插件」启用即可，没有设置页。停用或卸载会移除全部效果。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| 宿主 | DSH `^0.2.0-rc.1 \|\| ^0.3.0-rc.4 \|\| ^0.4.0-rc.1` |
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

- 打开一个会话。空闲时保留静态的极光、页面外缘光珠与列光环，只有当前任务运行且标签页可见时才开始流动。
- 在当前主视图会话发消息或运行任务，界面进入运行态：光环加速、极光变亮，一条光带沿对话列下落。
- 每次运行中的工具调用开始或结束，输入区都会荡出一圈涟漪。
- 后台会话正在运行不会触发运行态。
- DSH 提问弹窗出现时，卡片会显示更亮的双流光环；回答后随弹窗消失。
- 一轮任务以 `completed` 结束时，输入区升起彩纸，同时页面边缘出现几秒钴蓝余辉。同一轮不会重复庆祝；同时挂载的两个会话视图之间也有短暂去重。
- 以 `error` 结束的回合会闪一次短暂的红色涟漪。

## 兼容性与设计

- 已在 DSH `0.2.0-rc.1`、`0.2.1-rc.5`、`0.2.2-rc.5`、`0.2.3-alpha.4`、`0.3.0-rc.4` 与 `0.4.0-rc.1` 验证。插件在三代版本中使用同一套 `shell.overlay`、`conversation.composer.dock` 槽位和 `useSessions`、`useSession`、`useChat`、`sessionId` 标准 props。
- 光环与涟漪使用 DSH 当前的 DOM 标记（`data-composer-card`、`data-rightbar-col`、`data-sidebar-right-panel`、`data-question-key`）。它们不是版本化公共 API，DSH 升级后可能需要更新选择器；标记不存在时插件会安静地不生效。
- 工具涟漪来自 `useChat` 快照中运行中的工具 call id：DSH 0.2/0.3 读取 `legacy.runningCalls`，DSH 0.4 读取 `tool-call` 节点及其嵌套 `subCalls`。不读取消息正文。
- 撒花画布、仪式光环和指针效果挂在裁切过的输入卡片之外；指针层用 transform 跟踪，每帧最多更新一次。
- 所有效果都是透明覆盖层，底下的 DSH 明暗主题与表面颜色保持可见；极光从 `--dsw-alias-link` 取强调色。
- Host 入口是不做事的 `apply`；所有效果都在 Client 模块里。不保存用户偏好。

## 目录结构

```text
client.js             客户端模块：极光、光环、涟漪、点火、余辉与撒花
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
npm test          # Node 测试：完成判定、工具调用差异与会话检测
npm run verify    # 清单 / 语言包 / 详情 / 图标 / 截图 / 源码检查
npm run check     # 以上两项
npm pack --dry-run
```

CI 在 Ubuntu、macOS、Windows 上跑 Node 20、22、24，并检查打包文件清单。

改包名时，需同时修改 `package.json` 的 `name`、`client.js` 中 `__ModuleLoader__.load` 的 `id`，以及 `cordis.patch.yml` 的插件行 `name`。

## 尚未实现

- 不支持自定义光标样式、上传指针、颜色选择器、速度或强度滑块，也没有声音。
- 极光视差只跟随细指针；动效本身只跟随当前主视图会话。
- 不使用遥测、网络请求、浏览器存储，也不读取消息正文。
- 不提供按会话或按工作区区分的动效配置。

## 第三方组件

无。插件使用的 `react` 和 `react-dom` 由 DSH 的共享模块表提供；所有样式、画布绘制和图标都属于本仓库。

## 许可证

Copyright (C) 2026 Martin。

本项目以 [GNU Affero General Public License v3.0 only](LICENSE)（`AGPL-3.0-only`）发布。你可以自由使用、修改和再分发；通过网站提供修改版时，必须同时以同一许可证提供源代码，且不提供任何担保。

如果无法遵守 AGPL（例如闭源分发，或托管修改版但不公开源码），可以单独洽谈商业授权。请通过 [GitHub](https://github.com/onblog) 联系作者。
