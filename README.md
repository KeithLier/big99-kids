# 萌娃智慧成长乐园

一个 npm workspace，包含三个可独立部署的应用。学习端保留拼音、英语、古诗、乘法、地理和声音工坊。家长用手机号申请学习账号，管理员通过审核后即可登录。

| 目录 | 职责 | 本地入口 | 项目文档 |
|---|---|---|---|
| `front/` | 学习站、手机号注册登录、学习进度同步 | `http://localhost:5173` | [README](front/README.md) · [架构](front/ARCHITECTURE.md) |
| `admin/` | 用户审核、学习记录查看、课程编辑发布 | `http://localhost:5174` | [README](admin/README.md) · [架构](admin/ARCHITECTURE.md) |
| `backend/` | Express API、MySQL、身份验证与业务数据 | `http://localhost:3000/api/health` | [README](backend/README.md) · [架构](backend/ARCHITECTURE.md) |

## 本地启动

使用 `.nvmrc` 中的 Node 22。先安装依赖，然后创建一个 MySQL 数据库，按 [`backend/.env.example`](backend/.env.example) 填写 `backend/.env`。数据库用户应只拥有该数据库的访问权限。首次初始化时执行迁移、课程导入和管理员创建。

```bash
nvm use
npm ci
npm run migrate -w backend
npm run seed-content -w backend
npm run seed-admin -w backend
```

分别在三个终端执行以下命令。开发前端会把 `/api` 请求代理到本地后端。

```bash
npm run dev:backend
npm run dev
npm run dev:admin
```

用 `backend/.env` 中的 `ADMIN_PHONE` 和 `ADMIN_PASSWORD` 登录管理端。学习端提交手机号注册后，在管理端「用户审核」通过申请。当前手机号作为登录标识并由管理员人工审核，短信所有权验证未接入。

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## 部署

### 首次配置

1. 安装 Vercel CLI（`npm i -g vercel`），运行 `vercel login`。在同一 Vercel 团队下导入三个项目，Root Directory 分别为 `backend`、`front`、`admin`。后端选 Express，两端前端选 Vite，使用 Node.js 22。保留项目对仓库根 workspace 文件的访问。使用各项目的稳定生产域名（可用 Vercel 提供的域名），并启用生产域名自动分配。API 生产域名需要允许浏览器直接访问。
2. 准备 Vercel 可连接的 MySQL，在后端项目的 Production 环境设置数据库连接变量。首次使用前，在能连接目标数据库的环境运行后端迁移、课程导入和管理员初始化。数据库初始化命令与变量见 [后端 README](backend/README.md)。
3. 在 Vercel 团队设置中获取 Team ID，在三个项目的设置中获取 Project ID。将下面的示例值换成实际配置，域名填写完整 HTTPS 来源，末尾不加路径或斜杠。

```bash
export VERCEL_ORG_ID=team_example
export VERCEL_BACKEND_PROJECT_ID=prj_backendExample
export VERCEL_FRONT_PROJECT_ID=prj_frontExample
export VERCEL_ADMIN_PROJECT_ID=prj_adminExample
export BACKEND_ORIGIN=https://study-api.example.com
export FRONT_ORIGIN=https://study.example.com
export ADMIN_ORIGIN=https://study-admin.example.com
```

### 一键发布

```bash
npm run deploy:vercel -- --dry-run  # 本地打印配置和顺序
npm run deploy:vercel               # 发布到生产
```

脚本先发布后端并为本次部署传入 `CORS_ORIGINS`。后端健康检查通过后，脚本把 `VITE_API_BASE_URL` 注入学习端和管理端的构建，并依次发布。任一步失败会中止后续操作，已经成功的发布会继续生效。数据库连接变量保存在 Vercel 项目中，迁移和初始化按首次配置单独执行。若也通过 Git 自动部署，请在各项目的 Production 环境配置相同的 `CORS_ORIGINS` 和 `VITE_API_BASE_URL`。

详见[三端架构](docs/architecture/three-apps.md)、[课程目录维护](docs/architecture/course-catalog.md)和 [Vercel Express 文档](https://vercel.com/docs/frameworks/backend/express)。历史尽调报告存放于 [`docs/audit/`](docs/audit/)。
