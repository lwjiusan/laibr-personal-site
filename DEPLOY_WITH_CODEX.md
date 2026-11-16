# 给电脑 Codex 的部署任务

从本文件所在目录继续，先阅读 CODEX-HANDOFF.md，再完成 GitHub 和 Cloudflare 部署。

1. 确认项目根目录、本机已有仓库和 Cloudflare 授权；保留未提交修改，扫描凭证并完善 .gitignore 后再上传。
2. 查询匹配的 GitHub 仓库和 Cloudflare 网站资源，已有同用途资源则复用。默认 GitHub 私有仓库、main 分支，禁止强推或覆盖其他网站。
3. 本站为静态网站，完整发布目录 dist/，无需前端构建或数据库。wrangler.jsonc 仅部署该个人网站，默认候选名 laibr-personal-site；先核对已有资源，不能把名称改成 beads-ai。
4. 运行 npm test；本地检查首页导航、作品介绍、地图缩放拖动、音乐播放与歌词、社交入口、复制邮箱。不自动调用付费模型。
5. 核对 Wrangler 官方稳定版本，使用兼容版执行 npm run deploy，验证 HTML、图片、字体、MP3 和歌词清单。MP3 应能在网页内播放并定位进度。
6. 在 Cloudflare Workers Builds 连接这个 GitHub 仓库与 main 分支。静态网站不需要构建命令，部署命令 npx wrangler deploy，根目录为本项目根目录。核对提交与目标 Worker 一致，确认后续 push 自动发布。
7. 域名待用户指定。不要猜用 laiborui.top、pd.laiborui.top 或已有业务域名；绑定前查询 DNS 用途，不覆盖网站或邮箱记录。
8. 复用 beads-ai，读取实际线上配置，保留全部 Secret 和修复；网站正式来源确定后，仅更新必要来源配置并做非付费健康检查。禁止把包内旧 worker.mjs 覆盖部署。
9. 报告 GitHub 仓库、Cloudflare Worker、自动部署状态、网站地址和仍需用户完成的授权/域名步骤。

GitHub 仓库保持私有；用户计划让 Cloudflare 上的个人网站对外访问。ChatGPT Sites 仍保持仅本人可见，不需要改权限。只有登录、授权、域名选择需要用户时再暂停。

## 配置依据
https://developers.cloudflare.com/workers/static-assets/
https://developers.cloudflare.com/workers/static-assets/binding/

## 使用方法
解压 ZIP，在电脑 Codex 打开包含本文件的 laibr-personal-site 文件夹，把这句话发给它：

“这是个人网站最新完整源码。请阅读 CODEX-HANDOFF.md 和 DEPLOY_WITH_CODEX.md，复用已有授权与同用途资源，上传 GitHub 私有仓库并连接 Cloudflare 自动部署。不要覆盖其他网站或 beads-ai 后端。能做的直接做，只有登录、授权、域名选择需要我时再叫我。”
