# 合肥法务区 PC 端管理平台

法务区云平台的后台管理系统,与「合肥法务区微信小程序」配套(采购需求第 2 部分)。基于 Vue 3 + Vite + Element Plus 构建,共 7 大模块 41 个业务页面(含工作台/统计/登录/错误页共 46 个页面)。

## 技术栈

- **Vue 3.5** + `<script setup>` + Composition API
- **Vite 8** 构建,**Element Plus 2.x** UI(组件按需自动导入)
- **Vue Router 4**(hash 模式)+ **Pinia 2** 状态管理
- **ECharts 6** 数据可视化、**wangEditor 5** 富文本
- **MSW 2 + lowdb 7** 本地 Mock(浏览器 localStorage 持久化)
- **axios** 请求封装,接口契约与真实后端一致

## 快速开始

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务器(默认 http://localhost:5173)
npm run build    # 生产构建,产物在 dist/
npm run preview  # 本地预览构建产物
```

**登录**:用户名 `admin`,密码 `admin`,验证码按页面提示输入。
演示提供 4 个角色:`super_admin` / `admin` / `operator` / `viewer`(用户名直接填角色名即按该角色登录,密码统一 `admin`)。

> 演示账号矩阵:登录后 `stores/user.js` 给所有角色发 `permissions: ['*']`,菜单恒显示。如需收紧,改 `views/login/Index.vue` 与 `stores/user.js` 的 `hasPerm` 逻辑(目前只做 `*` 通配或精确匹配,**不支持前缀通配**)。

## 功能模块(7 大类 41 页)

| 模块 | 页面 |
|---|---|
| **工作台** | 工作台首页(数据卡片 + 业务对比图) |
| **运营管理(6)** | 新闻资讯、通知公告、活动预约、信息管理(轮播图)、消息推送、活动报名 |
| **资源管理(5)** | 服务机构及人员、服务窗口、专业人才库、案例公开库、政策公开库 |
| **服务管理(12)** | 工单管理、预约记录、申请记录、业务记录、咨询记录、反馈记录、评价投诉、智能咨询模板、案件委托、法律产品、产品订单、AI 咨询会话 |
| **工具管理(3)** | 智能合同审查、合同模板、文书模板 |
| **内部管理(8)** | 场地管理、活动合作、访客预约、停车管理、报事报修、租金催缴、入驻企业、以商招商 |
| **数据管理(1)** | 数据统计(11 维度 + ECharts 可视化) |
| **系统管理(6)** | 部门管理、用户管理、角色管理、流程管理、菜单管理、日志管理 |

外加:个人中心、登录页、403/404。

## 项目结构

```
hefei-legal-admin/
├── mock/                      # 本地 Mock(MSW + lowdb)
│   ├── seed.js                # 48 个数据集种子(与小程序口径对齐),含 SEED_VERSION
│   ├── db.js                  # lowdb + localStorage 持久化封装,按 SEED_VERSION 自动重播种
│   ├── factory.js             # 通用 CRUD handler 工厂(列表/分页/筛选/排序/增删改)
│   ├── handlers/index.js      # 全部接口汇总(43 个 CRUD 资源 + 9 个特殊接口)
│   ├── browser.js             # MSW worker 启动
│   └── DEV_SPEC.md            # 业务页开发规范
├── scripts/
│   └── verify-dashboard-stats.mjs   # 工作台/统计契约核对(npm run verify:stats)
├── src/
│   ├── api/request.js         # axios 实例 + 拦截器(401/超时/4xx/5xx 统一 toast)
│   ├── components/            # 通用组件
│   │   ├── PageContainer / SearchForm / DataTable / FormDrawer
│   │   ├── DictTag / RichEditor
│   ├── composables/useCrud.js # 列表 CRUD 组合式函数
│   ├── directives/perm.js     # v-perm 按钮级权限指令
│   ├── layouts/default/       # 主布局(侧栏/顶栏/多页签 含右键菜单/面包屑)
│   ├── router/                # 路由 + 守卫(路由即菜单来源)
│   ├── stores/                # user / app / tabs
│   ├── styles/                # 主题(深蓝 #1A3A6E + 金 #C9A84C)
│   ├── utils/                 # 导出/格式化/字典
│   └── views/                 # 46 个页面
└── vite.config.js
```

## 架构要点

- **路由即菜单**:`src/router/modules/index.js` 是单一来源,菜单、面包屑、权限均从路由 `meta` 派生。
- **三层权限**:菜单权限(路由 meta.perm + 角色)、功能权限(`v-perm` 指令按钮级)、数据权限(接口按角色过滤)。当前演示态发 `*` 通配,菜单恒显示。
- **页面范式**:列表页统一 `PageContainer + SearchForm + DataTable + FormDrawer + useCrud`,新页面照搬即可,详见 `mock/DEV_SPEC.md`。
- **加资源三步法**:① `mock/seed.js` 加数据集 + bump `SEED_VERSION` ② `mock/handlers/index.js` 的 `RESOURCES` 数组加 resource 名(自动生成 6 个 REST 端点)③ `src/router/modules/index.js` 加路由(meta.title/icon/perm)。
- **Mock 即真接口**:MSW 拦截 `/api/*`,前端代码用 axios 写法与生产一致;接真实后端时只需改 `.env` 的 `VITE_API_BASE` 并停用 mock,**业务代码零改动**。
- **数据契约自检**:`npm run verify:stats` 直接 import buildSeed() 复刻 handler 聚合逻辑,断言 23 项工作台/统计数据 + 11 维度饼图字段零空值。改 seed 时跑一遍兜底。

## 演示数据 / SEED_VERSION

- 所有数据为 Mock,持久化于浏览器 localStorage(key `legal-admin.mockdb.v1`),增删改实时生效且刷新不丢。
- **改 seed 数据后必须 bump `mock/seed.js` 的 `SEED_VERSION`**——`db.js` 据此判断 localStorage 旧数据是否过期、自动重播种,免去演示者手动清缓存。否则旧持久化数据会挡住新 seed,页面看似空白(参见 `2026-06-05 lowdb seed 版本号机制` 内部说明)。
- 调用 `POST /api/system/reset-demo` 可强制重置为初始演示数据。
- 文件上传、富文本图片均为本地 base64 占位,不上传服务器。

## 演示部署(Cloudflare Pages)

演示站点:**https://hefei-legal-admin.pages.dev**(登录 admin/admin)。

托管在 Cloudflare Pages,纯静态产物 + 内置 MSW Mock,无需后端。重新部署:

```bash
npm run build                                   # 产出根路径 dist(base=/)
CLOUDFLARE_API_TOKEN=xxx wrangler pages deploy dist \
  --project-name=hefei-legal-admin --branch=main --commit-dirty=true
```

- API Token 在 Cloudflare dash → Create Token → "Edit Cloudflare Workers" 模板获取(含 Pages 权限),用环境变量传入,不要写进仓库。
- **为何不用 Vercel / GitHub Pages**:`*.vercel.app` 在国内被网络层封锁(TLS 握手即断);GitHub Pages 免费版不支持私有仓库。`*.pages.dev` 国内可达。
- 部署后用 `curl` 验 `https://<域名>/mockServiceWorker.js` 返回 `content-type: application/javascript`(真 worker,非 SPA 回退),否则 `/api/*` 拦截失效、页面无数据。

## 对接真实后端(上线前)

1. 改 `.env.production` 的 `VITE_API_BASE` 为真实后端地址。
2. 在 `src/main.js` 中,生产环境已默认不启动 MSW(仅 `import.meta.env.DEV` 时启动)。
3. 确认后端返回格式为 `{ code, msg, data }`(`code === 0` 为成功),与 `src/api/request.js` 拦截器一致;如不同,调整拦截器即可。
4. 登录页 `src/views/login/Index.vue` 当前为前端模拟登录,替换为真实登录接口调用。

## 不在演示范围

真实后端 API、身份认证/SSO、真实数据库、文件 OSS 存储、国产化适配 / 等保测评 / 域名备案(均为交付前实施事项)。
