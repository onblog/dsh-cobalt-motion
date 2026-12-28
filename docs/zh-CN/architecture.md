# 架构

`dsh-cobalt-motion` 是纯客户端视觉组合包，只有两个很小的入口：

- `index.js` 是 Host 模块，`apply` 故意留空；这个包存在是为了加载 Client 模块。
- `client.js` 用 `window.__ModuleLoader__.load` 注册模块，并通过 `ctx.slots` 暴露槽位组件。

## 槽位

| 槽位 | 组件 | 输入 | 职责 |
| --- | --- | --- | --- |
| `shell.overlay` | `PageFrame` | `useSessions(isMainRunning)` | 渲染极光、极光视差、页面外缘轨道、光环、唯一的 `<style>` 块和运行态属性。 |
| `conversation.composer.dock` | `SessionEffects` | `useSession`、`useChat`、`sessionId` | 追踪当前回合与工具调用；渲染撒花、点火/余辉/报错和工具涟漪 portal。 |

`PageFrame` 只读取主视图会话列表状态。`SessionEffects` 每个会话视图挂载一次，用 ref 与 React state 保存自己的完成、仪式与涟漪状态。

## 完成与涟漪判定

`readLastTurn(chat)` 从最新回合返回 `turn|status|reason`。`advanceCompletion(state, running, info)` 随后：

1. 在「未运行 → 运行」时，把当前最新回合记为 baseline。
2. 运行期间记录任何 open 回合。
3. 之后的 closed 回合若属于本轮（opened 或晚于 baseline）且原因为 `completed`，只为该回合触发一次，outcome 为 `complete`。
4. `error` 也会为该回合触发一次 outcome，效果层画一圈红色涟漪。
5. `aborted`、`max-tokens` 与已经落定的旧回合不触发。

`claimCelebration(sessionId, turnNo)` 是进程内的两秒去重保护，用于同时挂载的两个会话视图。`isMainRunning(sessions)` 只有在某个运行中会话的 `retainedBy.mainView` 大于 0 时才返回 true。

`readRunningCalls(chat)` 把运行中的根工具调用与嵌套工具调用 id 拼成短字符串；DSH 0.4 从 `chat.nodes.values()` 的 `tool-call` 节点及其 `subCalls` 读取，DSH 0.2/0.3 读取 `chat.legacy.runningCalls`。`diffRunningCalls(previous, current)` 报告新增和结束的 id。`SessionEffects` 在差异非空时放一圈小涟漪；不读取工具参数或结果。

## 视觉层

- CSS 只在 `PageFrame` 内输出一个 `<style>` 元素，插件卸载时随之移除。保留原有光环，并新增：
  - `.cm-ambient` 与四团 `.cm-aurora`，遮罩把阅读中心留空；静止时漂移暂停；
  - 一个 pointer 监听器只在 `.cm-ambient` 上写入两个无单位的视差自定义属性，每帧最多更新一次；它不修改 `cursor`，也不绘制鼠标光晕；
  - 对话列上的 `::before` 光带，只在覆盖层带 `data-cm-power` 时存在；
  - portal 形式的 `.cm-ritual` 光环，用于点火、完成、报错和工具涟漪，以及完成时的 `.cm-ritual-wash` 余辉。点火会额外加一圈延迟光环、一层钴蓝闪光，以及一枚从发送侧升空的 56 px 内联 SVG `.cm-rocket`；它的 `.cm-rocket-trail` 使用按输入区到视口顶部测出的 `--cm-rocket-rise`，让火焰与长光迹一路升到视口顶部。
- 运行态由覆盖层上的 `data-cm-power` 表示，并镜像到 `html.cm-motion-powered`；`document.hidden` 与窗口失焦镜像到 `html.cm-motion-hidden`。运行态持续 10 秒后由定时器加上 `html.cm-motion-settled`（任务结束时清除），长任务只剩静态渐变和短时小效果。以上状态共用 `--cm-motion-play` 自定义属性：只有主任务运行、窗口可见且聚焦、并且预算未用完时，持续动画才运行；静止时保留静态渐变，并清掉极光的 `will-change` 提示。
- 光环渐变仍与矩形遮罩对齐：直接旋转带遮罩的伪元素会把整个边框一起转歪。这里改为只在运行态用 `steps(...)` 步进注册的 `--cm-ring-angle`，约 20 fps（列环 5.5s / 110 步，输入区环 2.4s / 48 步，提问环 1.15s / 24 步）。这样避免每帧重新计算样式和重绘渐变，同时保留环的几何形状。
- 页面外缘轨道改为一颗 140 px 的径向光珠。`.cm-frame-rotor` 通过 `offset-path: border-box` 与 `offset-distance` 沿视口边缘移动，替代 160vmax 的旋转锥形层；空闲时停在 68% 处。
- 对话头部（`header[data-window-drag]:has([data-conversation-tabs])`）的 `::after` 是一条 2px 线性渐变彗光，用 `cm-divider-flow` 沿原有底部分割线扫过；唤醒时 7.5s，运行时 3.2s，静止时只留淡静态光带，减少动态效果时隐藏。
- 一块纯 CSS 的 `.pI_x6G_sidebarCol` 规则为左侧栏换色：用 `:nth-child(8n + i)` 的循环规则给全局面板图标套八色调色板（入口数量随意，颜色循环），用 `data-icon` 给工作区控制补色，按字形给 DeepSeek HARNESS 的 SVG 上色，并给 `.hHd-Xa_newSession` 一个蓝紫渐变。只改颜色、fill、border、shadow 与 filter，不新增 DOM 或元数据。
- 强调色来自 Host 的 `--dsw-alias-link` token，并带钴蓝 fallback。原有光环渐变仍是钴蓝。
- 撒花是一个 `position: fixed` 的 `<canvas>`，通过 `ReactDOM.createPortal(..., document.body)` 挂到文档 body。它使用 `requestAnimationFrame`，设备像素比最多取 1.5，绘制 48–80 个粒子，最长运行 2.3 秒。
- `prefers-reduced-motion: reduce` 会关闭光环/极光旋转、隐藏光带，并跳过所有闪回、涟漪与撒花流程。

## 隐私与失败边界

模块不发起网络请求，不使用浏览器存储、Cookie、遥测、设置或用户偏好。只读取会话元数据：运行标记、主视图保留状态、最新回合编号/状态/结束原因、session id，以及运行中的工具 call id（或名称）；不读取消息正文、思考文本、工具参数或结果。

DOM 选择器跟随 DSH Web UI，不是版本化公共 API。标记缺失只会让对应光环消失，不会抛错。当前支持范围已覆盖 DSH 0.2.x 各线、`0.3.0-rc.4` 与 `0.4.0-rc.1`；以后扩大 manifest 声明范围前，仍应先在真实浏览器中核对新版本。
