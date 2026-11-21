# 学习端架构

Vue 3 单文件组件、Vite、Vue Router。路由表位于 `src/router/index.js`，页面按路由动态加载。`/login` 和 `/register` 是访客入口，`/account` 提供同步状态、旧学习进度导入及退出，其余课程路径需要已审核的学习账号。

| 位置 | 职责 |
|---|---|
| `src/views/` | 认证、账号、五大学习模块和声音工坊 |
| `src/composables/useAccount.js` | 登录、恢复会话、载入课程和进度、退出 |
| `src/services/api.js` | JSON 封装、请求超时、API 错误与 Bearer 会话 |
| `src/services/progressStore.js` | 将课程读写桥接到 MySQL、版本冲突重试和当前标签页草稿 |
| `src/composables/useKidsProfile.js` | 学习规则、进度统计、档案和旧数据导入 |
| `src/services/catalog.js` | 从后台发布值更新内置课程字段，校验形状与标识 |
| `src/composables/useVoiceStudio.js` | IndexedDB 录音、浏览器声音、可选云端声音 |
| `public/geo/` | 随静态站部署的地理矢量资源 |

学生账号和 Bearer token 通过后端验证，token 保存在当前标签页的 `sessionStorage`。会话恢复会先读 MySQL 学习快照，再挂载课程。运行期间按原存储键合并写入。版本冲突会先读取服务器最新快照，再重放本地变更。两个标签页修改同一类记录时，以最后一次成功写入为准。同步失败的草稿按账号留在当前标签页，账号页可重试。关闭标签页会丢失尚未同步的草稿。

课程从后端加载，加载失败时使用构建内置内容。登录或刷新加载新版本。录音库使用浏览器 IndexedDB，声音设置保留在浏览器。退出学习账号只结束会话与学习数据访问，声音工坊数据仍属于当前浏览器。

新增认证页面依据 `ui-ux-pro-max` 的儿童教育方向，沿用原站绿色系，使用柔和圆角、单一主要操作、显式表单标签、文字错误提示、44px 以上触控目标和减少动效支持。
