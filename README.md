# 浦江城投集团人事管理系统

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![React](https://img.shields.io/badge/React-18.3-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)
![Vite](https://img.shields.io/badge/Vite-5.4-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
[![Deploy to GitHub Pages](https://github.com/zsg68/hr-system/actions/workflows/deploy.yml/badge.svg)](https://github.com/zsg68/hr-system/actions/workflows/deploy.yml)

**现代化的人事管理系统，采用 React 18 + TypeScript + Vite 技术栈**

[English](./README_en.md) | 简体中文

</div>

---

## 📋 目录

- [特性](#-特性)
- [技术栈](#-技术栈)
- [快速开始](#-快速开始)
- [项目结构](#-项目结构)
- [功能模块](#-功能模块)
- [部署说明](#-部署说明)
- [版本管理](#-版本管理)
- [贡献指南](#-贡献指南)
- [许可证](#-许可证)

---

## ✨ 特性

### 核心功能
- 👥 **人员档案管理** - 完整的人员信息管理，支持新增、编辑、删除、导入导出
- 📊 **决策驾驶舱** - 数据可视化大屏，实时展示组织架构和人事数据
- 🔄 **人员异动管理** - 入职、离职、调动、晋升等异动流程管理
- 💰 **薪酬管理** - 薪酬体系管理、工资发放记录
- 📅 **会议管理** - 会议档案管理、决议记录
- 📚 **知识库** - 企业知识文档管理
- 📈 **考勤管理** - 考勤数据统计与分析

### 技术特性
- 🎨 **现代UI设计** - 精致细腻的卡片样式，支持浅色/深色主题切换
- 🔐 **安全认证** - 基于Supabase的完整认证体系
- 📱 **响应式布局** - 完美支持桌面端和移动端
- ⚡ **性能优化** - React Query数据缓存，高效状态管理
- 🎯 **TypeScript** - 完整的类型安全
- 🔧 **CI/CD自动化** - GitHub Actions自动部署

---

## 🛠️ 技术栈

### 前端框架
- **React** 18.3 - 用户界面库
- **TypeScript** 5.9 - 类型安全
- **Vite** 5.4 - 构建工具

### UI组件库
- **Radix UI** - 无样式组件库
- **Tailwind CSS** 3.4 - 实用优先CSS框架
- **Lucide React** - 图标库

### 状态管理与数据
- **React Query** - 服务端状态管理
- **React Router** 7 - 路由管理
- **React Hook Form** - 表单处理
- **Zod** - 数据验证

### 后端服务
- **Supabase** - BaaS平台（PostgreSQL数据库）

### 开发工具
- **ESLint** - 代码检查
- **Prettier** - 代码格式化
- **GitHub Actions** - CI/CD流水线

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0 或 pnpm >= 8.0.0

### 安装步骤

```bash
# 1. 克隆仓库
git clone https://github.com/zsg68/hr-system.git
cd hr-system

# 2. 安装依赖
npm install
# 或如果你使用 pnpm
pnpm install

# 3. 配置环境变量
cp .env.example .env.local
# 然后编辑 .env.local 填写 Supabase 配置

# 4. 启动开发服务器
npm run dev
# 打开 http://localhost:5173

# 5. 构建生产版本
npm run build
```

### 环境变量配置

创建 `.env.local` 文件，配置以下变量：

```env
VITE_SUPABASE_URL=你的Supabase项目URL
VITE_SUPABASE_ANON_KEY=你的Supabase匿名密钥
```

---

## 📁 项目结构

```
hr-system/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions 部署配置
├── public/                     # 静态资源
├── src/
│   ├── components/            # React 组件
│   │   ├── common/           # 通用组件
│   │   ├── layouts/          # 布局组件
│   │   └── ui/              # UI基础组件
│   ├── contexts/             # React Context
│   │   ├── AuthContext.tsx  # 认证上下文
│   │   ├── QueryClientContext.tsx  # React Query 客户端
│   │   └── ThemeContext.tsx # 主题上下文
│   ├── data/                # 数据层
│   │   └── api/            # API 接口定义
│   ├── hooks/               # 自定义 Hooks
│   ├── pages/               # 页面组件
│   │   ├── attendance/     # 考勤管理
│   │   └── meeting/        # 会议管理
│   ├── services/           # 业务逻辑服务层
│   ├── types/              # TypeScript 类型定义
│   ├── App.tsx             # 应用根组件
│   ├── routes.tsx          # 路由配置
│   └── main.tsx            # 应用入口
├── CHANGELOG.md            # 版本变更日志
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### 分层架构

本项目采用分层架构设计：

```
┌─────────────────────────────────┐
│         Pages (页面层)           │
│  处理页面级逻辑和UI渲染           │
├─────────────────────────────────┤
│       Services (服务层)          │
│  封装业务逻辑和数据处理           │
├─────────────────────────────────┤
│        Hooks (钩子层)            │
│  提供响应式数据和副作用管理       │
├─────────────────────────────────┤
│      API (数据接口层)            │
│  定义与后端的数据交互接口         │
├─────────────────────────────────┤
│      Supabase (后端服务)         │
│  提供数据库和认证服务             │
└─────────────────────────────────┘
```

---

## 📦 功能模块

### 1. 人员档案管理
- 人员信息新增、编辑、删除
- 档案查询和筛选
- 批量导入导出
- 详细信息查看（履历、合同、家庭等）

### 2. 决策驾驶舱
- 组织架构可视化
- 人事异动趋势分析
- 薪酬决算分析
- 人才结构统计

### 3. 人员异动管理
- 异动记录管理
- 变动类型统计
- 数据可视化分析
- 批量导入导出

### 4. 薪酬管理
- 薪酬项目管理
- 工资发放记录
- 薪酬分析报表

### 5. 会议管理
- 会议档案管理
- 决议记录
- 会议查询统计

### 6. 考勤管理
- 考勤配置
- 考勤数据统计

### 7. 知识库
- 文档分类管理
- 文档检索
- 权限控制

### 8. 系统设置
- 预警配置
- 备份管理
- 操作日志
- 用户权限管理

---

## 🚀 部署说明

### 方式一：GitHub Pages 自动部署（推荐）

1. **推送代码到 GitHub**
   ```bash
   git remote add origin https://github.com/zsg68/hr-system.git
   git push -u origin master
   ```

2. **启用 GitHub Pages**
   - 进入仓库 → Settings → Pages
   - Source 选择 `gh-pages` 分支
   - 点击 Save

3. **等待部署完成**
   - GitHub Actions 会自动构建并部署
   - 访问 `https://zsg68.github.io/hr-system`

### 方式二：手动部署

```bash
# 1. 构建生产版本
npm run build

# 2. 上传 dist 目录到你的服务器
scp -r dist/* user@server:/var/www/html/

# 3. 配置 Web 服务器（nginx 示例）
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 方式三：Docker 部署

```dockerfile
# Dockerfile
FROM nginx:alpine
COPY dist /usr/share/nginx/html
EXPOSE 80
```

```bash
# 构建并运行
docker build -t hr-system .
docker run -d -p 80:80 hr-system
```

---

## 📅 版本管理

本项目采用语义化版本控制 (SemVer)。

### 版本格式
```
主版本号.次版本号.修订号
v1.0.0
```

### 更新日志
详见 [CHANGELOG.md](./CHANGELOG.md)

### 发布流程
```bash
# 1. 更新 CHANGELOG.md

# 2. 创建标签
git tag -a v1.0.1 -m "Release v1.0.1"

# 3. 推送标签
git push origin v1.0.1

# GitHub Actions 会自动创建 Release
```

---

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

### 开发工作流

1. **Fork 仓库**
2. **创建功能分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **提交更改**
   ```bash
   git commit -m 'Add some feature'
   ```
4. **推送分支**
   ```bash
   git push origin feature/your-feature-name
   ```
5. **创建 Pull Request**

### 代码规范

- 使用 ESLint 进行代码检查
- 遵循 Prettier 格式化规范
- 编写有意义的提交信息
- 添加适当的 TypeScript 类型

---

## 📄 许可证

本项目基于 MIT 许可证开源。详见 [LICENSE](./LICENSE) 文件。

---

## 🙏 致谢

- [React Team](https://react.dev/) - 优秀的 UI 库
- [Vercel](https://vercel.com/) - 托管服务
- [Supabase](https://supabase.com/) - 后端即服务
- [Tailwind CSS](https://tailwindcss.com/) - CSS 框架
- 所有开源贡献者

---

## 📞 联系方式

- **项目主页**: https://github.com/zsg68/hr-system
- **问题反馈**: https://github.com/zsg68/hr-system/issues

---

<div align="center">

**如果这个项目对你有帮助，请给我一个 ⭐**

Made with ❤️ by [zsg68](https://github.com/zsg68)

</div>
