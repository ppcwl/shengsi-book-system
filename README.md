# 生死簿管理系统 — 使用说明

## 快速启动

```bash
# 1. 进入项目目录
cd "C:\Users\金\dify-dialogue-gen"

# 2. 安装全部依赖（仅首次需要）
npm install

# 3. 初始化数据库和种子数据（仅首次需要，或手动重建数据库时使用）
npm run db:init

# 4. 同时启动前端(5173) + 后端(3001)
npm run dev
```

打开浏览器访问：**http://localhost:5173**

---

## 演示账号

| 用户名 | 角色 | 密码 |
|-------|------|------|
| yama | 阎王（全部权限） | 123456 |
| judge | 判官（生死/轮回/善恶操作）| 123456 |
| reaper | 阴差（仅查看与勾魂）| 123456 |
| viewer | 只读查看员 | 123456 |

---

## 功能模块

| 页面 | 功能 |
|------|------|
| 仪表盘 | 当世生灵总数、近期阳寿已尽、轮回队列、锁魂数量、多维图表 |
| 生灵管理 | 新增/编辑生灵、多条件筛选搜索、导出 JSON/CSV、批量导入 JSON |
| 生死簿 | 阳寿增减/直接设定、标记阳寿已尽、勾魂、锁魂/解锁、善恶重判、历史记录回溯 |
| 轮回管理 | 轮回队列查看、分配六道去向与下任身份、归档历史记录 |
| 账号权限 | 新增账号、分配角色、启停账号（仅阎王可用） |
| 操作日志 | 所有敏感操作的不可删除审计日志，按模块筛选，查看 JSON 详情 |

---

## 数据库

SQLite 文件位于 `server/data/shengsibu.db`，首次运行自动创建并写入演示数据。当前后端基于 **Node 24 内置 `node:sqlite`**，因此无需安装 Visual Studio C++ 编译环境。

### 核心表

- `roles` — 角色定义
- `users` — 账号（密码 bcrypt 哈希）
- `souls` — 生灵主表（阳寿、善恶、锁魂等状态）
- `lifespan_changes` — 阳寿变更日志（不可删除）
- `death_events` — 生死事件日志（不可删除）
- `reincarnation_queue` — 轮回排队
- `reincarnation_records` — 轮回归档
- `audit_logs` — 系统操作审计日志（不可删除）
- `backup_records` — 数据库备份记录

---

## 单独运行后端

```bash
npm run server
```

后端监听 http://localhost:3001，代理由 Vite 开发服务器自动转发 `/api/*`。

---

## 生产构建

```bash
npm run build
# 构建产物输出到 dist/
```

前端产物可由 Express 直接提供服务（按需配置 `express.static`）。
