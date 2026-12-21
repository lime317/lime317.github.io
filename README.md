# 我的 GitHub 博客

基于 GitHub Pages 和 Jekyll 构建。

## 本地结构

- `_config.yml` — 站点配置（标题、描述、主题）
- `index.md` — 首页内容
- `_posts/` — 博客文章目录

## 发布新文章

在 `_posts/` 下创建 `YYYY-MM-DD-标题.md` 文件，加上 front matter：

```
---
layout: post
title: 文章标题
date: YYYY-MM-DD
---
```

提交推送后，GitHub Pages 自动构建发布。
