---
title: "欢迎使用 ys-cms"
published: 2026-07-18
description: "ys-cms 是一个轻量级、Git-backed 的内容管理系统，文章以 Markdown 格式存储，支持可视化编辑和一键部署到 Cloudflare。"
tags: ["ys-cms", "入门"]
draft: false
---

# 欢迎使用 ys-cms

ys-cms 是一个**现代轻量级 CMS**，主要特点：

## 🚀 核心特性

- **Markdown 存储** — 文章是纯 Markdown 文件，Git 版本控制
- **可视化编辑** — 基于 TipTap 的富文本编辑器，操作直观
- **多用户支持** — GitHub OAuth + 邮箱登录，角色权限管理
- **Cloudflare 部署** — 一键部署到 Cloudflare Pages，全球加速
- **响应式设计** — 桌面端和移动端均可流畅访问

## 📝 快速开始

1. **写文章** — 点击左侧「写文章」开始创作
2. **管理文章** — 在「文章管理」中查看、编辑、删除
3. **部署站点** — 运行 `pnpm run deploy` 发布到 Cloudflare

## 🎨 编辑功能

编辑器支持：粗体、斜体、标题、列表、引用、代码块、链接、图片、表格等常用格式。专注模式让你更专注于写作。

## 🔧 管理后台

通过 `pnpm run admin` 启动本地管理服务器，在 `http://localhost:3000/admin` 访问。
