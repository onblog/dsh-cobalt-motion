# 架构

`dsh-cobalt-motion` 是纯客户端装饰组合包，只有两个很小的入口：

- `index.js` 是 Host 模块，`apply` 故意留空；这个包存在是为了加载 Client 模块。
- `client.js` 用 `window.__ModuleLoader__.load` 注册模块，并通过 `ctx.slots` 暴露槽位组件。

## 槽位

| 槽位 | 组件 | 输入 | 职责 |
| --- | --- | --- | --- |
| `shell.overlay` | `PageFrame` | `useSessions(isMainRunning)` | 渲染页面外框流光、共用 `<style>` 块和运行态属性。 |
| `conversation.composer.dock` | `SessionEffects` | `useSession`、`useChat`、`sessionId` | 追踪当前一轮任务并渲染完成撒花 portal。 |

`PageFrame` 只读取主视图会话列表状态。`SessionEffects` 每个会话视图挂载一次，用 ref 保存自己的完成状态。

## 完成判定

`readLastTurn(chat)` 返回最近一轮任务的编号、状态与结束原因组成的短字符串：`turn|status|reason`。`advanceCompletion(state, running, info)` 随后：

1. 在「未运行 → 运行」时把当前最新回合记为 baseline。
2. 运行期间记录任何 open 回合。
3. 之后的 closed 回合若属于本轮（opened 或晚于 baseline）且原因为 `completed`，只为该回合触发一次。
4. `aborted`、`error`、`max-tokens` 与已经完成过的旧回合不触发。

`claimCelebration(sessionId, turnNo)` 是进程内的两秒去重保护，用于同时挂载的两个会话视图。`isMainRunning(sessions)` 只有在某个运行中会话的 `retainedBy.mainView` 大于 0 时才返回 true。

## 视觉层

- CSS 以 `<style>` 元素放在槽位组件内，插件卸载时随之移除。
- 页面外框、输入区、对话列、侧边栏和待回答问题用透明伪元素或覆盖层盖在 Host 界面上，从不绘制不透明背景。
- 外框用遮罩裁剪出的 1.5 px 边框包住一个巨大的 conic-gradient 旋转；输入区和列边框通过注册过的 `--cm-ring-angle` 自定义属性动画。
- 运行态由覆盖层上的 `data-cm-power` 与 `html:has(...)` 选择器表示，所有光环加速、变亮并加宽。
- 撒花是一个 `position: fixed` 的 `<canvas>`，通过 `ReactDOM.createPortal(..., document.body)` 挂载到文档 body。它使用 `requestAnimationFrame`，设备像素比最多取 2，最长运行 2.8 秒。
- `prefers-reduced-motion: reduce` 会关闭所有流光动画，并完全跳过撒花流程。

## 隐私与失败边界

模块不访问网络、存储、Cookie 或设置。它只读取会话元数据：运行标记、主视图保留状态、最新回合的编号/状态/结束原因以及 session id，不读取消息正文或文本。

DOM 选择器绑定当前 DSH Web UI（`0.3.0-rc.4`），不是版本化公共 API。标记缺失只会让对应光环消失，不会抛错。扩大 manifest 声明范围前，应先在真实浏览器中核对新版本。
