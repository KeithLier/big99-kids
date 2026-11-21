#!/usr/bin/env bash
# 从仓库根目录按依赖顺序发布三个 Vercel 生产项目。
set -euo pipefail

fail() {
  printf '部署停止：%s\n' "$*" >&2
  exit 1
}

if [[ ${1:-} == --help && $# -eq 1 ]]; then
  printf '用法：npm run deploy:vercel [-- --dry-run]\n配置说明见仓库根目录 README.md。\n'
  exit 0
fi

dry_run=false
if [[ ${1:-} == --dry-run && $# -eq 1 ]]; then
  dry_run=true
elif (( $# != 0 )); then
  fail '用法：npm run deploy:vercel [-- --dry-run]'
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."

for name in VERCEL_ORG_ID VERCEL_BACKEND_PROJECT_ID VERCEL_FRONT_PROJECT_ID VERCEL_ADMIN_PROJECT_ID \
  BACKEND_ORIGIN FRONT_ORIGIN ADMIN_ORIGIN; do
  [[ -n ${!name:-} ]] || fail "请设置 $name"
done

for id in "$VERCEL_BACKEND_PROJECT_ID" "$VERCEL_FRONT_PROJECT_ID" "$VERCEL_ADMIN_PROJECT_ID"; do
  [[ $id =~ ^prj_[a-zA-Z0-9]+$ ]] || fail '请使用 Vercel 项目设置中的 Project ID（prj_…）'
done
[[ $VERCEL_BACKEND_PROJECT_ID != "$VERCEL_FRONT_PROJECT_ID" &&
   $VERCEL_BACKEND_PROJECT_ID != "$VERCEL_ADMIN_PROJECT_ID" &&
   $VERCEL_FRONT_PROJECT_ID != "$VERCEL_ADMIN_PROJECT_ID" ]] || fail '请为三端指定三个不同的项目'

for name in BACKEND_ORIGIN FRONT_ORIGIN ADMIN_ORIGIN; do
  [[ ${!name} =~ ^https://[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] ||
    fail "$name 必须是 HTTPS 生产来源，例如 https://study.example.com"
done

api_base="$BACKEND_ORIGIN/api"
cors_origins="$FRONT_ORIGIN,$ADMIN_ORIGIN"

if $dry_run; then
  printf '生产部署顺序（仅预览）\n'
  printf '1. backend  %s  CORS_ORIGINS=%s\n' "$VERCEL_BACKEND_PROJECT_ID" "$cors_origins"
  printf '2. 检查 %s/health，分别使用学习端和管理端来源\n' "$api_base"
  printf '3. front    %s  VITE_API_BASE_URL=%s\n' "$VERCEL_FRONT_PROJECT_ID" "$api_base"
  printf '4. admin    %s  VITE_API_BASE_URL=%s\n' "$VERCEL_ADMIN_PROJECT_ID" "$api_base"
  exit 0
fi

command -v vercel >/dev/null || fail '请先安装 Vercel CLI 并运行 vercel login'
command -v curl >/dev/null || fail '请先安装 curl'

deploy() {
  local app="$1" project_id="$2"
  shift 2
  printf '正在部署 %s…\n' "$app"
  # 三次都从 workspace 根上传，由 Vercel 项目的 Root Directory 选择应用。
  VERCEL_PROJECT_ID="$project_id" vercel deploy --prod --yes --project "$project_id" "$@" ||
    fail "$app 部署失败"
}

export VERCEL_ORG_ID
deploy backend "$VERCEL_BACKEND_PROJECT_ID" --env "CORS_ORIGINS=$cors_origins"

for origin in "$FRONT_ORIGIN" "$ADMIN_ORIGIN"; do
  printf '正在检查后端健康接口和来源 %s…\n' "$origin"
  response=$(curl --fail --silent --show-error --connect-timeout 5 --max-time 20 \
    --retry 3 --retry-delay 2 --header "Origin: $origin" "$api_base/health") ||
    fail "无法从 $origin 访问 $api_base/health，请检查后端域名、数据库和来源配置"
  [[ $response =~ \"status\"[[:space:]]*:[[:space:]]*\"ok\" ]] ||
    fail "$api_base/health 返回了意外响应"
done

deploy front "$VERCEL_FRONT_PROJECT_ID" --build-env "VITE_API_BASE_URL=$api_base"
deploy admin "$VERCEL_ADMIN_PROJECT_ID" --build-env "VITE_API_BASE_URL=$api_base"

printf '\n生产入口\n学习端  %s\n管理端  %s\nAPI     %s\n' "$FRONT_ORIGIN" "$ADMIN_ORIGIN" "$api_base"
