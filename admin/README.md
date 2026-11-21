# 成长乐园管理后台

Vue 3、Vite 8 和 Vue Router 4 应用。管理员可以审核手机号注册、查询学员和学习记录，并修改现有课程条目。

## 本地启动

使用仓库根目录 `.nvmrc` 定义的 Node.js 版本，安装根目录 npm workspaces 的依赖。先按 [后端 README](../backend/README.md) 初始化 MySQL、创建管理员和导入课程内容，再另开终端运行：

```sh
npm ci
npm run dev:backend
# 另开终端
npm run dev:admin
```

浏览器打开 `http://localhost:5174`。使用后端初始化的管理员手机号和密码登录。管理端没有公开注册入口，普通学员账号只能登录学习端。

| 变量 | 设置位置 | 用途 |
| --- | --- | --- |
| `API_PROXY_TARGET` | `admin/.env.local` | 本地 Vite 和预览的 `/api` 转发目标，默认 `http://127.0.0.1:3000` |
| `VITE_API_BASE_URL` | Vercel 的 Admin 项目或 `admin/.env.local` | 后端 API 基址，包含 `/api`。例如 `https://study-api.example.com/api` |

环境变量模板见 [`.env.example`](.env.example)。`VITE_` 值会进入公开构建产物，请仅填写公开的 API 地址。

## 使用步骤

1. 学员从学习端提交手机号和密码。进入后台的「注册审核」，输入手机号查询或从待审核页选择账号。
2. 选择「通过」或「拒绝」，确认手机号后提交。通过后，学员可登录。拒绝记录可在「学习账号」筛选查看。
3. 在「学习账号」选择「学习记录」。可查看乘法、拼音、英语、古诗、地理和学习历史的汇总与字段。
4. 在「课程内容」选择课程。使用子条目筛选和路径导航定位字段，直接修改文本字段后保存。复合字段也可以用 JSON 编辑。条目数量、标识及字段结构由后端校验，内容更新使用版本号防止覆盖其他管理员的改动。
5. 遇到版本冲突时，复制自己的草稿，选择「读取最新版本」，比对内容后再提交。

## 构建验证与 Vercel

从仓库根目录执行：

```sh
npm test -w admin
npm run build -w admin
npm run preview -w admin
```

预览地址为 `http://localhost:4174`。若后端配置了 `CORS_ORIGINS`，把当前使用的管理端开发和预览来源加入允许列表。

在 Vercel 创建单独的 Admin 项目，选择同一仓库并将 Root Directory 设置为 `admin`，Framework 选择 Vite，启用构建使用仓库根 npm workspace 文件的设置，使用 Node.js 22。Build Command 使用 `npm run build`，Output Directory 为 `dist`。设置包含 `/api` 的 `VITE_API_BASE_URL`，在后端 `CORS_ORIGINS` 中加入管理端的实际浏览器来源（协议、主机和端口）。预览环境应使用对应的后端和来源配置。`vercel.json` 负责 SPA 深链接回退和页面响应头。

见 [管理端架构说明](ARCHITECTURE.md) 了解路由、状态和请求边界。
