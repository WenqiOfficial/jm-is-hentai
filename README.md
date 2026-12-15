<div align="center">
  <img src="assets/readme_banner.jpg" alt="Hentai车站 Banner" width="100%" style="border-radius: 12px; margin-bottom: 20px;">

  # 🚉 Hentai车站 (Hentai Station)
  
  **基于 Vite 和 Cloudflare Workers 构建的跨平台漫画代理转换平台**
  
  <p align="center">
    <img src="https://img.shields.io/badge/Vite-8.1.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Cloudflare_Workers-Proxy-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
    <img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" alt="License" />
  </p>

  <p>
    提供 JMComic 漫画编号与 E-Hentai、哔咔漫画 (PicACG)、nHentai 等其他平台之间的快速检索与一键换乘。
  </p>

  <p align="center">
    <a href="README_EN.md">English</a> | <b>简体中文</b>
  </p>
</div>

---

## ✨ 核心特性

- 🔍 **站内检索**支持 JMComic 编号、E-Hentai 关键词或作品链接、哔咔关键词，以及 nHentai 关键词、编号或作品链接。首页展示首条匹配作品。
- 🚄 **跨平台换乘**会用作品标题检索其余平台。切换目标站点或修改关键词即可查看匹配列表。
- 🌍 **全自动标签翻译**：内置 `EhTagTranslation` 引擎，实现漫画标签的中/英/日多语言转换，支持本地 IndexedDB 缓存和热更新。
- 🛡️ **本地登录状态**由浏览器管理。每位用户使用自己的哔咔账号，Worker 不保存凭证。
- 🎨 **现代化 UI**：采用流畅的玻璃拟态设计与响应式布局，内置基于 `prefers-reduced-motion` 的优雅降级策略及 NSFW 智能模糊保护。

---

## 📸 预览图

<div align="center">
  <img src="assets/ui_mockup.jpeg" alt="UI Mockup" width="85%" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
</div>

---

## 🚀 部署与使用

本项目分为前端（Vite）和后端代理（Cloudflare Workers）两部分。

### 检索模式

主检索和换乘共用设置中的检索模式。首次使用默认选择「自动」，已有的直连或 API 偏好会保留。切换模式不会清空当前结果。

| 模式 | 请求方式 |
| --- | --- |
| 自动 | 支持直连时优先直连，连接失败或不支持时使用本站 API。无匹配结果、限流或登录过期不会触发转发。 |
| 直连 | 只向原站请求，不使用本站 API 或封面代理。受限时提供原站搜索或作品链接。 |
| API | 通过本站 Worker 检索并获取详情。哔咔转发仍需授权。 |

JMComic 编号和换乘关键词、E-Hentai 作品链接支持直连。E-Hentai 关键词和 nHentai 检索需要 API。自动和 API 模式下，封面优先从原站加载，非哔咔封面可使用图片代理重试和提取配色。

### 哔咔登录与隐私

在设置中选择「登录哔咔」，或首次检索哔咔时登录。账号和密码由浏览器直接提交到哔咔网页版使用的线路 `picaapi.part26.art`。应用仅把登录令牌存入当前浏览器的 `localStorage`。在设置中退出或收到登录过期响应后，应用会删除令牌并清空哔咔结果。

自动模式直连失败或选择 API 模式时，首次转发前会请求授权。仅在同意后，本站 Worker 才会临时转发令牌和检索词。直连模式不会请求或使用转发授权。授权只对当前页面和账号有效，刷新或退出后失效。Worker 不接收登录密码，也不将令牌写入日志、缓存或数据库。

### ☁️ 一键部署 (推荐)

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/WenqiOfficial/jm-is-hentai)

### 💻 本地开发与手动部署

如果你需要进行二次开发或手动分离部署，请参考以下步骤：

#### 1. 安装依赖

```bash
git clone https://github.com/WenqiOfficial/jm-is-hentai.git
cd jm-is-hentai
npm install
```

#### 2. 前端部署 (Frontend)

你可以使用任意静态网页托管服务（如 Cloudflare Pages, Vercel, Netlify）部署 `frontend` 目录。

```bash
# 本地启动开发服务器
npm run dev

# 构建生产环境代码
npm run build
```

#### 3. 后端代理部署 (Worker)

手动通过 Wrangler 部署 Worker 到 Cloudflare：

```bash
# 本地测试 Worker 代理
npm run worker:dev

# 一键部署至 Cloudflare
npm run worker:deploy
```

> **💡 KV 缓存加速优化**：
> 在部署 Worker 之前，推荐在 `wrangler.toml` 中配置 `JM_CACHE` 命名空间，开启 Cloudflare KV 缓存以降低源站 API 的请求压力。

---

## 🔌 核心 API 端点

通过自行部署的 Worker 代理，你可以调用以下 API 接口（详见 `START.md`）：

- `GET /api/jmcomic/:id` - 解析 JMComic 车牌
- `GET /api/jmcomic/search?q={keyword}` - 搜索 JMComic 画廊
- `GET /api/ehentai/search?q={keyword}` - 搜索 E-Hentai 列表
- `GET /api/ehentai/gallery?gid={gid}&token={token}` - 获取 E-Hentai 画廊详细元数据
- `GET /api/nhentai/search?q={keyword}` - 搜索 nHentai，追加 `&details=1` 获取首条结果的作者和标签
- `POST /api/picacg/search` - 仅在用户授权后由同源页面调用，临时转发哔咔检索请求

---

## 💖 贡献者名单

感谢所有为本项目做出贡献的开发者！

<div align="center">
  <a href="https://github.com/WenqiOfficial/jm-is-hentai/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=WenqiOfficial/jm-is-hentai" alt="Contributors" />
  </a>
</div>

---

## 🤝 贡献与支持

欢迎提交 Issue 或 Pull Request，帮助完善功能。

本项目基于 [MIT License](LICENSE) 协议开源。

---

## 🌟 Star 历史

[![Star History Chart](https://api.star-history.com/chart?repos=WenqiOfficial/jm-is-hentai&type=date&legend=top-left&sealed_token=s5bjTRS4fzuiKdE9McWv7GgHfpP5v0ns195NPPrZD144zB0zI-iqBkLTjXJezIQN2g5NBbq2imX46go3eMQuBSj8lMw2ChQ2Nxo5uFx_Jb8HleP7hRgUuw)](https://www.star-history.com/?type=date&repos=WenqiOfficial%2Fjm-is-hentai)

<p align="right">
  <i>✨ 本项目借助 Gemini 辅助开发</i>
</p>


