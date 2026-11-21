# 管理端架构

本项目是独立的 Vue 3 SPA，沿用学习端的 Vue Router、Vue 单文件组件、Vite 和原生 CSS。业务请求集中在 API 客户端，共享会话仅包含当前管理员身份和访问令牌。页面数据保留在各自的组件内。

```mermaid
flowchart LR
  Router[Vue Router] --> Session[管理员会话]
  Router --> Users[审核队列 / 学习账号]
  Router --> Progress[学员学习记录]
  Router --> Content[课程内容编辑]
  Users --> Api[API 客户端]
  Progress --> Api
  Content --> Api
  Session --> Api
  Api --> Backend[Express API]
  Backend --> DB[(MySQL)]
```

## 文件职责

| 文件 | 职责 |
| --- | --- |
| `src/main.js` / `src/App.vue` | 加载应用，提供后台导航、退出入口和页面焦点管理 |
| `src/router.js` | 定义登录、审核、账号、记录及课程路由，进入业务页前恢复会话 |
| `src/session.js` | 在本标签页持有管理员令牌，刷新时向后端重新确认管理员身份，失效后重定向到登录页 |
| `src/api.js` | 添加 Bearer 请求头、解析 `{data}`，保留服务端错误码及 HTTP 状态，处理网络错误和取消 |
| `src/views/UsersView.vue` | 待审核名单、通过和拒绝、按状态和手机号查询、分页 |
| `src/views/ProgressView.vue` / `src/progress.js` | 读取学员进度，将现有记录键映射到课程名称和汇总，省略手写图像字段的展示 |
| `src/views/ContentView.vue` / `src/content.js` | 定位课程条目、生成独立草稿、JSON 类型校验、携带版本保存及处理冲突 |
| `src/style.css` | UI 语义色、状态、焦点、布局和小屏样式 |

## 请求契约与数据流

| 页面操作 | 请求和响应内容 |
| --- | --- |
| 登录 | `POST /api/admin/login`，响应 `{token, user}` |
| 刷新已有会话 | `GET /api/auth/me`，响应当前账号 |
| 退出 | `POST /api/auth/logout`，使服务器会话失效并清除当前客户端会话 |
| 列出账号 | `GET /api/admin/users?status=&q=&limit=26&offset=0`，响应学员数组，额外一条用于判断是否存在下一页 |
| 审核 | `PATCH /api/admin/users/:id/status`，请求状态为 `approved` 或 `rejected` |
| 查看进度 | `GET /api/admin/users/:id/progress`，读取 `{records, revision}` |
| 查看内容 | `GET /api/admin/content`，读取各课程的 `{value, revision}` |
| 保存内容 | `PUT /api/admin/content/:collection`，提交 `{value, revision}`，冲突时返回 `409` |

学习记录展示与课程编辑调用分离。课程值由已有学习内容导入，四个集合为 `poems`、`pinyin`、`english`、`geography`。管理员可修改现有教学内容文本等字段。原始数据结构和标识用于保护页面路由、已有进度和课程间引用。JSON 在 Vue 文本节点和文本区域渲染。切换条目、刷新数据或离开编辑时会保护未保存的草稿。

后台的路由守卫控制页面呈现。Express 校验令牌、管理员角色、审核状态和数据版本。令牌只保存在当前标签页的 `sessionStorage` 中，学习端使用不同的存储键。跨域部署时后端按管理端域名设置明确的 CORS 来源。后端技术细节见 [API 架构](../backend/ARCHITECTURE.md)。

## 界面设计

用 `ui-ux-pro-max` 的设计命令对教育运营后台生成方案，采用浅色数据面板、深蓝文字、可区分的状态标签和绿色主操作。桌面侧栏在小屏切换为顶部导航。筛选、提交和重试都有可操作的文本标签，表格局部滚动，表单使用可见字段名，焦点样式和减少动态效果设置始终生效。

## 验证范围

`npm test -w admin` 覆盖草稿替换与版本冲突、会话失效和进度字段展示。构建命令会编译每个路由。真实联调时应从学习端提交一个新学员账号，验证审核前禁止登录、管理员通过后学员可以登录，随后确认后台可查询该学员的学习进度和课程修订。
