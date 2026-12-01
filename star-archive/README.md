# STAR ARCHIVE · 青稚粉丝素材档案馆

一个围绕青稚（张庆波）的非官方粉丝共享素材站第一版。

## 六大板块

1. 竖屏素材 (`vertical`)
2. 横屏素材 (`horizontal`)
3. 个人游戏录屏 (`gameplay`)
4. Live 图素材 (`livephoto`)
5. 静止图片素材 (`photos`)
6. 明星直播素材 (`livestream`)

## 本地运行

需要 Node.js 18.17 或更高版本。

```bash
npm install
cp .env.example .env.local
npm run dev
```

打开 http://localhost:3000。未配置 Supabase 时，页面以展示模式运行，登录、上传和下载不会真正启用。

## 连接 Supabase（启用真实用户、上传和下载）

1. 在 Supabase 创建一个新项目。
2. 打开 SQL Editor，执行 `supabase/schema.sql`。
3. 在 Project Settings → API 中复制 Project URL 和 anon/public key。
4. 将它们填入 `.env.local`：

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

5. 重启开发服务器。
6. 在 Supabase Authentication 设置邮箱注册与验证策略。上线前建议启用邮箱验证，并配置 SMTP。

## 审核素材

新上传素材默认 `pending`，不会公开展示。管理员在 Supabase 的 Table Editor → `assets` 中检查来源与授权后，将 `status` 改为 `approved`；拒绝则改为 `rejected`。审核前请核实上传者是否拥有版权或明确分享授权。

## 部署到 Vercel

1. 将项目推送到自己的 GitHub 仓库。
2. 在 Vercel 导入该仓库。
3. 在 Vercel Project Settings → Environment Variables 添加 Supabase URL 和 anon key。
4. Deploy。

## 第一版限制与后续建议

- 单文件上限 250 MB；免费套餐的存储与流量仍受 Supabase 当前额度约束。
- 大视频、长直播回放不适合长期依赖免费存储；后续可增加外链/云盘来源、分片上传与容量提示。
- Live Photo 常由 HEIC/JPEG 照片与 MOV 视频配对组成。当前可分别上传配对文件；后续建议做成一次上传一个 ZIP/Live Photo 资源包，并在详情页关联两份文件。
- 当前上传记录需管理员审核；第一版暂不包含管理员专用网页后台、点赞评论和用户资料页。
- 目前下载要求登录，浏览者只可查看已审核素材。

## 版权与隐私

本站为非官方粉丝项目，不代表选手本人、俱乐部或赛事组织方。仅上传自己拥有版权或已取得明确授权的内容。赛事转播、直播回放、摄影师作品、带有个人隐私的信息等，上传前应确认授权及平台规则。提供清晰的侵权投诉与删除渠道。
