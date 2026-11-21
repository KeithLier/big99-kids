# Kids Study 后端

后端由 Express 5 提供 JSON API，通过 `mysql2` 连接 MySQL。`front` 使用注册、登录、课程和个人学习进度接口。`admin` 使用独立登录入口、学生审核、进度查看和课程编辑接口。

## 本地启动

在仓库根目录使用 `.nvmrc` 指定的 Node.js 版本和 npm 安装 workspace 依赖。后端使用 MySQL 8 或更新版本，建议给项目创建单独数据库和账号。先由数据库管理员创建数据库并授予迁移账号在该库执行 DDL 的权限。

```sql
CREATE DATABASE IF NOT EXISTS kids_study CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```sh
nvm use
npm ci
cp backend/.env.example backend/.env
```

在 `backend/.env` 配置数据库地址、数据库名和登录账号。管理员手机号、密码仅用于初始化。密码应为 12–128 个字符。创建后可从配置文件移除初始化变量。

```sh
npm run migrate -w backend
npm run seed-content -w backend
npm run seed-admin -w backend
npm run dev -w backend
curl -fsS http://127.0.0.1:3000/api/health
```

`migrate` 按顺序执行 `migrations/` 并记录已执行文件。`seed-content` 从仓库的现有课程数据导入四个集合，重复运行保留管理端已编辑的值。`seed-admin` 不会覆盖现有管理员密码，也不会把学生提升为管理员。管理员可以在 `admin` 中登录并审核新注册的学生，学生通过审核后方可登录。

```sh
npm test -w backend
```

测试会在本机回环地址启用临时 HTTP 监听，验证注册、审核、角色授权、会话失效、进度版本冲突和内容校验。HTTP 测试使用内存仓储。MySQL 测试另运行迁移、种子脚本并对真实 API 发起请求。

## 环境变量

| 名称 | 用途 |
| --- | --- |
| `DB_HOST`、`DB_PORT` | MySQL TCP 地址。默认 `127.0.0.1:3306` |
| `DB_SOCKET` | 可选的本机 Unix socket 路径 |
| `DB_USER`、`DB_PASSWORD`、`DB_NAME` | MySQL 账号、密码和数据库名 |
| `DB_SSL`、`DB_SSL_CA` | `DB_SSL=true` 启用 TLS 并校验服务器证书。可选 `DB_SSL_CA` 提供 PEM 文本，允许用 `\n` 分隔 |
| `DB_POOL_SIZE` | 每个服务进程的连接数上限，默认 3 |
| `CORS_ORIGINS` | 逗号分隔的前台/管理台完整来源，例如 `https://learn.example.com,https://admin.example.com`。省略时，开发环境允许本机端口 4173、4174、5173、5174。生产环境默认不允许跨来源请求 |
| `ADMIN_PHONE`、`ADMIN_PASSWORD` | 首次执行管理员初始化时的引导凭据，不需要配置到 Vercel 函数 |
| `PORT`、`HOST` | 本地 Express 监听地址，默认 `127.0.0.1:3000` |

## Vercel 部署

1. 从同一个 Git 仓库创建 Express 项目，工作目录选 `backend`，Node.js 选 22.x。`backend/index.js` 默认导出 Express 实例，平台负责启动。无需设置 Output Directory。
2. 准备 Vercel 能连接的 MySQL 实例。在具有数据库迁移权限的环境设置数据库变量，然后运行迁移、课程种子和管理员初始化。生产环境建议使用 TLS，并为运行时账号配置仅应用表所需的 `SELECT`、`INSERT`、`UPDATE`、`DELETE` 权限。
3. 在 Vercel 后端项目配置数据库连接和 `CORS_ORIGINS`。两个前端分别配置 `VITE_API_BASE_URL=https://<api-domain>/api`，重建后访问 `/api/health` 并验证三端流程。两端客户端在这个基址后追加接口路径。
4. 将 DB 访问限制为部署环境可连接的网络或提供方的安全连接方式。本机地址 `127.0.0.1` 只适用于本机开发。在管理数据库时，可按运维周期删除 `sessions` 和 `auth_attempts` 中 `expires_at <= UTC_TIMESTAMP(3)` 的过期行。

参见 [Vercel Express 配置](https://vercel.com/docs/frameworks/backend/express) 和 [架构说明](ARCHITECTURE.md)。
