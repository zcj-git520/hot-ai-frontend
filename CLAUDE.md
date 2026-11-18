# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI 热点追踪平台 (AI Hot Topic Tracking Platform) - A full-stack Nuxt 3 application serving as an AI career navigator. Built with Vue 3, TypeScript, TailwindCSS, and Pinia.

**Note**: This project uses Nuxt 3 (not Next.js as originally planned in PRD).

> ⚠️ **路由目录是 `pages/`，不是 `app/`**（2026-11-18 更正）
>
> `nuxt.config.ts` 没有开 `future.compatibilityVersion: 4`，所以 `srcDir` 仍是仓库根目录，
> **Nuxt 只从 `pages/` 生成路由**。`app/` 里的 `(public)/`、`(auth)/`、`(user)/`
> 路由组、`page.vue` 命名约定**全部不生效**。
>
> 这不是理论问题 —— 提交 `83489d9` 把 `pages/professions/{index,all}.vue` 移进了
> `app/(public)/`，`/professions` 这个路由就消失了，首页主 CTA 点进去直接 404。
> 运行时路由表里查不到 `/professions` 索引路由。
>
> **规矩**：
> - 新页面放 `pages/`，用 `index.vue`（**不是 `page.vue`** —— 那是 Nuxt 4 的约定，
>   在这里会变成字面路由 `/xxx/page`）
> - 组件放根目录 `components/`，**显式 import**（这个仓库没有组件自动扫描的惯例）
> - `app/` 下目前只有 `app/lib/api.ts`（被大量引用）、`app/components/`、`app/composables/`
>   是被显式 import 的组件与工具 —— 它们能工作，但**不参与路由生成**
> - 要迁移到 Nuxt 4 时，必须先开 `future.compatibilityVersion: 4` 并把 `pages/` 迁进 `app/`，
>   否则会一次性丢掉所有路由

## Common Commands

```bash
# Install dependencies
pnpm install

# Development server (port 3000)
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Type checking
pnpm typecheck

# Linting
pnpm lint

# Auto-fix linting
pnpm lint:fix
```

## Architecture

### Directory Structure

```
├── pages/                 # ★ 路由目录 —— 只有这里生成路由（index.vue 约定）
│   ├── articles/          # 卷一 资讯
│   ├── professions/       # 卷二 职业
│   ├── learning-paths/    # 卷三 学习
│   ├── tools/             # 卷四 工具
│   ├── jobs/              # 岗位
│   ├── admin/             # 管理后台
│   ├── admin-panel/       # ⚠ 未被任何地方引用的死代码，URL 还是错的（/xxx/page）
│   ├── profile/           # 个人中心
│   ├── login.vue / register.vue
│   └── index.vue          # 头版
├── components/            # ★ 组件放这里（根目录），全部显式 import
│   ├── ai/                # AI 编辑层组件
│   ├── article/  profession/  job/  ui/  admin/  layout/
├── composables/           # Vue composables (useAuth, useToast, useAssistant)
├── middleware/            # Nuxt middleware (auth.ts)
├── layouts/               # 布局（default.vue / admin.vue）
├── types/                 # TypeScript types
├── assets/css/            # Global CSS
└── app/                   # ⚠ 不参与路由生成（Nuxt 4 结构的遗留物）
    ├── (auth)/(public)/(user)/   # 路由组 —— 不生效
    ├── components/        # 部分组件被显式 import（~/app/components/...）
    ├── composables/       # 部分被显式 import（~/app/composables/...）
    ├── layouts/           # 与根 layouts/ 重复
    └── lib/api.ts         # API client with interceptors（被大量引用）
```

### API Client

API communication is handled via `app/lib/api.ts` with:
- Axios with interceptors
- Standard response format: `{code, data, message}`
- JWT token attached automatically via Authorization header
- 401 handling: clears auth and redirects to `/login`

Key API modules: `articleApi`, `professionApi`, `learningPathApi`, `toolApi`, `authApi`, `userApi`

### Authentication

`composables/useAuth.ts` provides:
- `token` / `refreshToken` state (persisted to localStorage)
- `setToken()`, `setUser()`, `clearAuth()`, `restoreAuth()`
- `refreshAccessToken()` - uses refresh token to get new access token
- `logout()` - calls API then clears local state
- `isAuthenticated()` - returns boolean

`middleware/auth.ts` handles route protection:
- Protected routes use `middleware: 'auth'` in page meta
- Redirects to `/login` if unauthenticated
- Redirects authenticated users away from login/register

### State Management

Pinia stores (`@pinia/nuxt`) - check `stores/` directory for any defined stores.

### SSE Real-time Updates

Per PRD, SSE should push new articles in real-time. The `GET /api/stream` endpoint provides this. The implementation status should be verified.

## Development Notes

- **Proxy Configuration**: In dev mode, Vite proxies `/api`, `/auth`, `/user`, `/learning-paths`, `/chapters` to the backend via `NUXT_PUBLIC_API_URL`
- **Backend API Base**: Default `http://localhost/api`, configurable via env var
- **API URL in browser console**: API client logs requests with token prefix for debugging
- **Response format**: API returns normalized data via interceptors - actual response is in `data` field

## Environment Variables

```
NUXT_PUBLIC_API_URL=http://localhost/api    # Backend API address
NUXT_SITE_NAME=AI 热点追踪平台
JWT_SECRET=...                              # Backend only
```

前端不许使用  Vite 本地代理 ，必须使用nginx代理

再次强调一下：必须走nginx代理 不能直接访问服务，或者通过前端的代理 
