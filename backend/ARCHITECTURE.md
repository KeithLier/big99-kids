# 后端架构

```mermaid
flowchart LR
  F[front 学习端] --> A[Express API]
  M[admin 管理端] --> A
  A --> V[登录/审核/仓储]
  V --> D[(MySQL)]
  S[版本迁移与种子脚本] --> D
```

入口 `index.js` 为本地与 Vercel 共享。`src/server.js` 只负责本地监听。`src/app.js` 定义 HTTP 契约、权限检查和错误响应。`src/security.js` 对密码做带随机盐的 scrypt 散列，并生成随机会话令牌。`src/validation.js` 验证输入、进度和课程编辑。`src/store.js` 以参数化 SQL 访问 MySQL，`src/db.js` 延迟建立连接池。迁移和种子是单独命令，函数冷启动时不修改表结构。

## 身份与审核

学生注册用中国大陆手机号和 8–128 个字符的密码，手机号支持 `+86` 前缀并统一保存为 11 位。注册角色固定为 `student`，初始状态为 `pending`。手机号是登录标识，此版本未接短信所有权验证。管理员由引导脚本创建。管理员和学生使用不同登录接口。待审或拒绝的用户通过密码校验后收到审核状态提示，凭据错误返回普通登录失败。

会话令牌由 32 个随机字节生成，MySQL 仅保存其 SHA-256 摘要。学生会话 7 天有效，管理员会话 12 小时有效。应用每次查询会话时都会检查有效期和审核状态。改变审核状态与撤销旧会话在一个事务中执行。服务器按手机号及来源 IP 在 MySQL 对注册和登录尝试进行限速，窗口为 15 分钟。拒绝来源及请求大小上限由 Express 处理。服务端日志仅记录固定类别。

## 数据边界

| 表 | 责任 |
| --- | --- |
| `users` | 账号、散列密码、角色、审核状态及最后审核记录 |
| `sessions` | 令牌摘要、归属和过期时间 |
| `user_progress` | 每个学生一份兼容旧端存储键的 JSON 记录及版本 |
| `content_collections` | 各课程目录的发布值、原始结构和版本 |
| `auth_attempts` | 基于散列键的限速窗口 |
| `schema_migrations` | 迁移文件应用记录 |

进度读写支持七个旧键以及拼音课程键 `kids_pinyin_path_v1`，课程键保存已完成课程 ID。账号尚无同步数据时返回 `records: {}`、`revision: 0`。保存提交完整快照及当前版本，版本匹配才更新。客户端使用 `409 CONFLICT` 识别并发修改。管理员可以读取学生进度，但档案字段仅返回名称、头像和更新时间，排除签名图片及笔迹数组。录音、声音备份和 AI 凭据不属于同步进度。

课程 JSON 包括 `poems`、`pinyin`、`pinyin-path`、`english`、`geography`。课程数据可公开读取，编辑仅限管理员。后端根据原始种子校验集合结构、条目长度、叶子类型、稳定标识、样式字段和选择题答案。编辑更新发布值并增加版本，新增或删除条目需通过课程结构和种子迁移处理。静态地图 GeoJSON 和数学运算规则保留在学习前端。

## HTTP 契约

成功响应使用 `{ "data": ... }`。失败响应使用 `{ "error": { "code": "...", "message": "..." } }`。受保护接口传 `Authorization: Bearer <token>`。

| 方法和路径 | 角色 | 请求或结果 |
| --- | --- | --- |
| `GET /api/health` | 公开 | MySQL 连通时返回 `{status: "ok"}` |
| `POST /api/auth/register` | 公开 | `{phone,password}` → `{user}`，返回 201 |
| `POST /api/auth/login` | 学生凭据 | `{phone,password}` → `{token,user}`。待审 `ACCOUNT_PENDING`，驳回 `ACCOUNT_REJECTED` |
| `POST /api/admin/login` | 管理员凭据 | `{phone,password}` → `{token,user}` |
| `GET /api/auth/me` | 已登录 | 当前 `{id,phone,role,status}` |
| `POST /api/auth/logout` | 已登录 | 删除当前会话 |
| `GET /api/progress` | 学生 | `{records,revision}` |
| `PUT /api/progress` | 学生 | `{records,revision}` → 保存后的快照及版本 |
| `GET /api/content` | 公开 | 以集合 ID 为键，值为 `{value,revision}` |
| `GET /api/admin/users` | 管理员 | 支持 `status`、数字 `q`、`limit`（默认 100）和 `offset`，返回学生数组 |
| `PATCH /api/admin/users/:id/status` | 管理员 | `{status: "approved" 或 "rejected"}` → 更新后的学生 |
| `GET /api/admin/users/:id/progress` | 管理员 | 不含签名、笔迹的 `{records,revision}` |
| `GET /api/admin/content` | 管理员 | 当前课程目录 |
| `PUT /api/admin/content/:collection` | 管理员 | `{value,revision}` → 更新后的 `{value,revision}` |
