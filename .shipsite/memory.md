# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-23 · 原单 orq_r1kfnur91b 未获平台仅预览登录合同迁移途径前禁止盲重试或绕检。orq_rmvexoqmyc 仅只读核对，不改报价或购买入口。登录验收后仅 Stripe 沙箱，验签幂等已付订单一次授权、刷新双文件及 CSV，失败取消不授权。必须站长审核，不发布不开正式收款。 (from dijiang:turn_a7b6a8a2ea9e4fcb8e6d)

## Product decisions
_(none yet)_

## Open issues
- 2026-12-23 · 原单 orq_r1kfnur91b 运维交接补证 run_c7081659-5cf：02:56 停止，116 文件与 ver_9f15d777-130 零差异。wrangler.toml 预览 NEXT_PUBLIC_SITE_URL=https://prj-47a4a01f-773-audio-bpm-calcu.shipsite-preview.dev 与实际 https://audio-bpm-calculator-preview (from dijiang:turn_e79b214a3e6b4330878c)
- 2026-12-22 · 原工单 orq_r1kfnur91b 运维/鲁班交接：run_a8654d8e-3a7 重试预览与线上 ver_9b27c7c9-b41 全部114文件相同，工单未处理，禁止批准或盲重试。仅原运维决定启动，不并行。以线上为基线选择性复用 ver_bcca1630-5f7 / ver_72a982f6-d82 的 backend/google.mjs、migrations/0002_google.sql，后者 backend/api.mj — why: 仅站长审核预览，需核验 Google 注册完整预览域名 /api/auth/google/callback、预览 D1 绑定和迁移、登录刷新同一会话、匿名免费单文件出结果；04:36 生产同步缺 D1 独立排查。登录通过再做 Stripe 沙箱，不动 Clarity、正式发布和收款。 (from dijiang:turn_e4709b57f9b34c91ae57)
- 2026-12-19 · Replay live verification on a media-enabled WebKit runner before release. — why: The Windows WebKit build lacks AudioContext and cannot play even standalone PCM WAVs; Chromium playback passed. (from run_d1cf357d-6a7)
- 2026-12-19 · Keep production storage separate; only the preview D1 is migrated. Provision and migrate production once capacity is available. — why: Cloudflare refused a new database at the account limit. (from run_d1cf357d-6a7)

## Lessons
_(none yet)_
