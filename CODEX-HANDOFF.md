# 电脑 Codex：个人网站最新完整源码

本包从 ChatGPT Sites 已发布第21版完整源码导出。来源提交：`09aa0a4bde69d57d5e84b7ba1676e75c8aa83c20`。随后仅补充本地部署配置与本说明，网页 dist/ 与已发布版本一致。

## 当前目标
用户现在授权把此个人网站上传到自己的 GitHub 私有仓库，并部署到自己的 Cloudflare，连接 GitHub 自动更新。当前不应再按早期“只在 Sites 发布”的步骤处理。先读 DEPLOY_WITH_CODEX.md。

## 最新内容
- 首页“抖音 / 小红书”两个入口已直接跳转用户主页。
- “我在做什么”是白底双栏排版，文件 now-page.css。
- “找到我”使用橙衣眼镜手绘形象、邮箱、复制按钮，文件 contact-page.css。
- 咔位介绍页三处海边图片为 pose-beach-s007.jpg，加入正式 pose-minicode.png 小程序码与下载。
- 音乐页包含7首 MP3 与静态歌词本，原生 Audio，支持切歌/暂停/进度拖动/播完续播，离页暂停，不是网易云 iframe。
- 旅行地图23城，包含蚌埠、不含三亚。真实省界，统一浅绿，无豫鄂专用放大图。
- 拼豆前端有可选 AI 简化、真实 MARD 配色、统计和导出。AI 复用现有 beads-ai 后端。

## 目录与边界
- dist/ 是完整静态网站，网页无需构建；直接部署整个目录，音频不要遗漏。
- wrangler.jsonc 是新增的个人网站静态配置，候选名 laibr-personal-site。首次部署前查询是否有同用途资源，再复用或创建。
- .openai/hosting.json 仅保留原 Sites 项目身份与来源，不是 Cloudflare 配置，不创建新的 Sites 项目。
- dist/downloads/ 内旧源码 ZIP 是历史快照，不代表本包，勿反向覆盖最新代码。
- dist/setup/beads-ai/worker.mjs 是早期参考，可能落后于线上，禁止重新部署覆盖 beads-ai。
- 已有后端：https://beads-ai.wangwang-xiaoxiao-su.workers.dev 。保留密钥、体验口令、模型配置和修复，不打印明文。

## 密钥与真实生成
本包不含百炼 API Key、体验口令或 Cloudflare/GitHub 凭证。使用本机授权或官方登录，不在聊天索要密码、验证码或完整 token。不自动付费生图，可做健康检查、鉴权/CORS验证。

网站新地址发布后，核对 beads-ai 当前实现，只按实际配置更新允许的前端来源。勿放开任意来源，勿为改来源覆盖后端代码。需要时由用户输入原体验口令。
