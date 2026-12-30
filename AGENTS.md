# work-bad · 客服冷静演绎工作台

单文件前端（`public/index.html`）+ 极简同步后端（`server.js` / express）。
数据走 `/api/data/<key>`（GET 读、POST 写，key 有白名单校验），落盘到 `data.json`；前端 **localStorage 优先、服务端兜底**。
⚠️ **例外：「每日日报」的 `dailyData`、「客服生涯」的 `careerData` 和「海外业务统计」的 `overseasBizData` 都只存本机浏览器，完全不碰服务端**（不同人、不同设备的数据不互相串），见下「每日日报」「客服生涯」「海外业务统计」三节。
⚠️ **反过来「下午茶投票」必须走服务端**（`teaShops` / `teaPoll_YYYYMMDD` + `/api/vote/:key`）—— 它要的就是「不同设备投的票统计在一起」，见下「下午茶投票」一节。

> 给 AI 助手：接手本仓库前先读这个文件，末尾「已定语义 / 待确认」**不要擅自改**。

## 协作工作流（用户与 AI 的约定）

用户说「改一下 xxx」→ **直接改，不要先问确认、不要先出方案**。改完按硬约定 3 跑 `npm run verify` 并 `git add` + `git commit`，然后**简短**汇报（改了什么 / 验证结果），不要长篇铺陈。

**推送由用户自己执行**（`git push`），AI 不要代推。注意本机直连 `github.com:443` 被阻断，用户推送需要 Clash 代理（见下方「已知环境问题」）。

📌 **每次汇报都必须在结尾贴出下面这段、提醒用户复制执行**（用户明确要求，别省）：

```powershell
cd G:\work-bad
git push
```

仍然**必须先问**的只有两种情况：

1. 缺了只有用户才有的信息（例如「你的日志长什么样」这类 AI 无法自行判定的输入）。
2. 要改动下面「已定语义 / 待确认」里的条目——那些会改变已有话术输出，必须先确认预期。

## 已知环境问题

- 本机直连 `github.com:443` 不通（DNS 能解析但 TCP 超时），本机 Clash 监听 `127.0.0.1:2080`，但 **Windows 系统代理开关是关的**（`ProxyEnable=0`）。推送要么让用户开 Clash 的「系统代理」，要么命令行带参数：
  `git -c http.proxy=http://127.0.0.1:2080 -c https.proxy=http://127.0.0.1:2080 push origin main`
- AI 若在沙箱内执行推送，会先因 `schannel SEC_E_NO_CREDENTIALS` / `couldn't create signal pipe` 失败，需放宽沙箱；且**按约定不代推**。
- **用户在 VS 里保存 `public/index.html` 会重排缩进**：实测工作区版本比 HEAD **整体多缩进 8 个空格**（约 6500 行、+52KB），且行尾被写成 CRLF（`.gitattributes` 要求 `eol=lf`）。这正是硬约定 2 的坑。**改这个文件前先 `git diff --numstat` 确认是纯新增**，若发现大范围 delete/add，先 `git checkout -- public/index.html` 回到干净版再改。

## 运行

```powershell
npm start          # http://localhost:3000（静态托管 public/ + /api/data 接口）
npm run verify     # 改完代码、push 前的完整自检
```

线上部署：**https://work-bad.onrender.com/**（Render，push 后自动部署；托管同一份 `public/`）。映射表、短语、**下午茶投票**走 `/api/data` ↔ `data.json`，注意 Render 的磁盘是**临时的**，重启/重新部署会丢 `data.json`；**「每日日报」「客服生涯」和「海外业务统计」不走服务端**（只在本机 localStorage，见下三节），所以换设备/换浏览器看不到别人的日报/统计，也丢不了别人的（要搬数据就用页面上的 JSON / CSV 导出导入）；**下午茶投票反过来走服务端**（跨设备统计，见「下午茶投票」一节）。
（油猴脚本「反馈提取助手」已按用户要求删除，安装链接不再提供。）

⚠️ 不要用双击 `public/index.html` 的方式打开：`file://` 下 `/api/data` 请求会失败，数据只留在本机浏览器，换设备不共享。

## 自检工具链（tools/）

| 命令 | 内容 |
|---|---|
| `npm run verify` | 静态结构校验 + `node --check` 语法 + jsdom 集成冒烟 754 项 + 「接口挂起时界面仍可用」+ 服务端冒烟 48 项 |
| `npm run verify:static` | 只要静态校验 + 语法检查（最快） |
| `npm run report` | 打印一份真实生成的日报，肉眼确认排版（含 ⑥伙伴弹途 / ⑦异世界勇者） |
| `npm run build:data` | 从 GM 玩家页快照提取 4 张权威映射表 + 与硬编码常量的**差异报告**（见下「游戏数据管线」） |
| `npm run extract:maps` | 把玩家页快照抽成 `tools/out/page-*.json` **精简映射表**（只有 id→名称，不带玩家信息），见下「游戏数据管线」 |
| `npm run audit:maps` | 用 `tools/out/page-*.json` 对账 4 张硬编码常量表，出 `tools/out/map-audit.md`（缺 / 多 / 名称不一致） |
| `npm run smoke:server` | 单独跑服务端冒烟（真起进程 + 真发 HTTP，48 项，含 SOP 口令 7 项） |
| `npm run coloring:manifest` | 把 `public/coloring/` 里的图扫成 `manifest.json`（页面「📚 内置图库」读它）；丢图进去跑一下就行 |
| `npm run coloring:fetch` | 从 Wikimedia Commons 抓 PD/CC0/CC BY 的 SVG 线稿（带像素筛选）；**能用但可用率低**，见「🎨 涂色游戏」一节 |
| `npm run smoke:pmc` | **生管物料订单工作台**（`public/pmc.html`）自检，123 项（含加工周期工作日推算 + 在途锁定/调整建议 + 真实 8.5MB xlsx 端到端导入）；**不在 verify 里**，见下「生管物料订单工作台」一节 |
| `npm test` | = `npm run verify` |

`npm run verify` 失败就不要提交。它一共 5 段：静态结构 → 语法 → jsdom 集成冒烟 **754 项** → 接口挂起时界面仍可用 → 服务端冒烟 **48 项**。

- jsdom 未安装时前端冒烟会自动回落到本机 DSH 自带的那份。
- `tools/smoke-server.cjs` 用 `PORT` + `DATA_FILE` 环境变量把服务端指到随机端口和 `tools/out/` 里的临时文件，**不会碰真实 `data.json`**；子进程 stdio 必须用 `ignore`/`inherit`（沙箱禁管道，`pipe` 会 EPERM）。
- 沙箱内跑 npm 需要把缓存指到工作区内：`npm_config_cache=<仓库>/tools/out/npm-cache`（默认的 `C:\Users\...\npm-cache` 会被拒），验证完记得删掉那个目录。

## 游戏数据管线（`npm run build:data`）

把 GM 玩家页快照里的权威数据提取出来，跟 `public/index.html` 里的硬编码常量做差异比对。

- **输入**：`tools/fixtures/player-page.html` —— ⚠️ **已 gitignore，含真实玩家信息（playerId/openId/昵称/背包），禁止入库或外发**；获取方式见 `tools/fixtures/README.md`。
- **自测输入**：`tools/fixtures/player-page.sample.html`（合成、无隐私、已入库）：
  `node tools/build-game-data.mjs tools/fixtures/player-page.sample.html`
- **产出**（写到 `tools/out/`，已 gitignore）：`game-data.json`（4 张表）+ `diff-report.md`（缺 / 多 / 名称不一致，另附卡包 royal 星级码表）。
- **4 张表**：① 来源映射（`opFrom`/`from` → `DEFAULT_SOURCE_ID_MAP`）② 活动类型映射（→ `DEFAULT_ACTIVITY_TYPE_MAP`）③ 卡包表（→ `PACK_NAME_MAP`，含 `star`/`royal` 星级码）④ 物品名表（→ `DEFAULT_ITEM_NAME_MAP`，含分类）。
- **尚未做**：C 装载方式（payload ≤150KB 时首选 C3 复用 `/api/data`）→ D 逐个消费点接入（**改话术的点先问用户**）→ E `verify.mjs` 断言 + `smoke.cjs` 第 10 节端到端 → F 拆 4 个提交。
- **2026-12 作品集处理（用户要求：前端隐藏映射、代码里的映射压缩成特殊代码）**：
  - 四张默认映射表 `PACK_NAME_MAP` / `DEFAULT_ITEM_NAME_MAP` / `DEFAULT_SOURCE_ID_MAP` / `DEFAULT_ACTIVITY_TYPE_MAP` 现在是 `decodeMapCode(...)`：原文 `id|名称` 逐行 → UTF-8 → 与 `MAP_CODE_KEY`（`wb-portfolio-map-2026`）循环异或 → Base64（页面里每行 160 字符）；页面启动时由 `decodeMapCode()` 解码成和原来一样的对象，**id、名称、顺序都没变**。
  - 三个工具（`verify.mjs` / `audit-maps.mjs` / `build-game-data.mjs`）统一用 `tools/map-code.mjs` 的 `readEncodedMap()` 解码后再核对；**不要再从 index.html 用正则抓 `"id": "名称"` 明文**。改映射数据时先解码、改完按同一编码写回，再用 `verify` / `audit:maps` 对账。
  - 前端「映射」入口（`#mappingRuleBlock`）和两个映射模态框用 `hidden` + CSS `display:none !important` 隐藏，DOM 与处理函数保留（`smoke` 6 / 6b / 6d 仍能驱动，不要把它们重新露到界面上）。`verify` 有静态断言锁着「源码里不再有明文映射 + 界面隐藏」。
  - 这只是 Base64 + 固定密钥异或的混淆，不是加密；作品集展示够用，但不要把它当安全措施。
  - **2026-12 作品集脱敏（隐私处理）**：`QUICK_LINKS_DEFAULT` 的两条内部 GM 后台地址换成 `https://gm.example.com/...` 占位（团队真实地址保留在服务端 `quickLinks` 或本机缓存里，可在「常用网址」里改回去）；`public/index.html` 与 `tools/smoke.cjs` 里的示例手机号统一换成 `138000000xx` 占位；`docs/gm-page-2026-11.md` 的内网地址已换占位。⚠️ 仓库是对外可见的：内部域名 / 真实手机号 / 玩家信息不要写进任何入库文件；建议把 GitHub 仓库设为 private。
- **2026-10 手工核对（用户贴了一整页 GM 玩家查询页 HTML）**：**来源映射**（`opFrom`/`from` 1–257，页面本就缺 52）与 `DEFAULT_SOURCE_ID_MAP` **256 条逐条一致**；**活动类型映射**页面 39 个板块（2 PASS卡 … 81 体力排行榜）与 `DEFAULT_ACTIVITY_TYPE_MAP` **39 条一致**；**卡包表** `PACK_NAME_MAP` 的 152/154/156/158/160/161 已按页面官方词序改成「百戏大锦囊 / 百戏超大锦囊」（原来写成「大百戏」），并补了 170–172「卡牌必得卡包展示」；**物品名表**补 419 / 783 / 804 / 997 / 4105004 / 4105005 六条、修正 769（松鼠精地块积分）/ 782（装饰松鼠精）/ 784（装饰配套喜羊羊）/ 799·800（瑶池觅宝「奖励分数 / 竞速积分」原来对调了）。**霞光 / 幻狐 的手写风格保持不动**（见「已定语义 3」）。
  - ✅ **物品名表现在已经做过「整页 vs 整表」的全量对账**（见下「第二轮」）：1697 条页面物品 + 15 条分类占位，缺/多/名称不一致都为 0。
  - ✅ 两处存疑已按页面定案（2026-10 第二轮复核）：`774` 页面原文就是「珍蚌」（`\u73cd\u868c`，不是珍虾），`997` 页面就是「茶楼经营**簿**茶壶」—— 表里现在这两条都对，别再改。
- **2026-10 第三轮核对（用户又给了一整页新快照，问「检查是否有新加的道具或者活动或者来源」）—— 全量对账后补齐 21 条**：
  - **来源映射 +4**：`264` 活动pass卡领取 / `265` 活动pass卡购买 / `266` 1+4礼包购买 / `267` 1+4礼包免费领取（页面 260 / 硬编码 260，缺 0、多 0、名称不一致 0）。
  - **活动类型 +1**：`84` 新拼图活动（页面 40 / 硬编码 40）。⚠️ 活动进度删掉后这张表已经没有界面消费点，但 `映射管理 → 恢复默认` 和 `audit:maps` 还留着，所以照样补齐。
  - **物品名 +16**：`840027`–`840042` 勋章…补发道具整族（页面 1713 / 硬编码 1728 = 1713 + 15 条 `--分类` 占位）。
  - **卡包名：无变化**（页面 21 / 硬编码 21）。
  - ⚠️ 要让新增名字在**已有设备**上生效，仍需「映射管理 → 恢复默认」或重新导入（见下一条 `itemNameMap` 覆盖问题）。
- **2026-11 第五轮核对（用户把整页 GM 玩家页 `新建文本文档.txt` 当附件传上来，1.1MB，含 `allPresentGoods` 全量）—— 走管线对账后 物品名表 0 缺 0 多**：
  - 姿势：`Copy-Item <附件> tools/fixtures/player-page.html` → `npm run extract:maps -- tools/fixtures/player-page.html` → `npm run audit:maps`（`tools/fixtures/player-page.html` 已 gitignore）。
  - **来源映射 268 / 268、活动类型 41 / 41、卡包 21 / 21**：缺 0、多 0、名称不一致 0（卡包 7 条 173–179 仍是「已定语义 3」的已知例外）。
  - **物品名：修完 0 缺 0 多 0 名称不一致**（1752 页面物品 + 15 条 `--分类` 占位 = 1767）。
    - **补 25 条**：`219` 梦华录联动-双人 / `220` 海外GP奖励头像-红狐狸 / `221` 酷酷番茄 / `420` 暖锅肥牛点 / `700201`–`700221` 火锅主题家具整族（碗架拱门 … 加汤铜壶）。
    - **修 5 条名称**：`217` 梦华录联动-赵盼儿 / `218` 梦华录联动-宋引章（原来两条都写「初始头像框」）、`600608` 金秋纸伞 / `600609` 秋季游林（原来**对调了**）、`4000003` 海外GP奖励头像框**-**红狐狸框（页面用半角连字符，不是「·」）。
    - `901001`–`901009` 青岚 / 桃禧 / 金曜锦鲤是**上一轮凭粘贴加的**，这次真文件里也有（`"901001":` 在 `allPresentGoods` 的 `901000` 分类下），**保留**。
  - ⚠️⚠️ **`tools/extract-maps.mjs` 的物品名分类原来是写死的清单**（只有 100/200/150/1000000/2000000/900/9000/610/130/840/4100000/4209000），页面新加的 **`901000` 锦鲤道具整类被漏统计**，于是 `audit:maps` 会把这 9 条误报成「硬编码有、页面没有（多）」。**现已改成遍历 `allPresentGoods` 的所有分类**（除了已经单独落盘的 `10000` / `500000` / `600`）—— 以后页面加新分类不会再漏。
  - ⚠️ 页面里**没有**棋盘镜像 JSON（镜像 tab 是 ajax 空壳）；「镜像认不出背包」那件事已经按用户后来贴的**真实镜像 JSON** 修掉了（`stackData` 四个有序栈 + `backpack` 里数量 0 的空位，见下「🧩 棋盘镜像」一节）。
- **2026-12-12 第六轮核对（用户又贴了一整页 GM 玩家页，1.17MB，玩家 68037458，同步时间 2026-12-12 13:26:38）—— 来源 +19、活动类型 +1、物品名 +46、七日排期 +2**：
  - 姿势照旧：`node tools/out/recover-page*.cjs` 从会话记录里把粘贴的整页 HTML 捞到 `tools/fixtures/player-page.html`（⚠️ 长消息里的 `<` 会被存成 `\u003c`，**必须 JSON.parse 之后再找 `<!DOCTYPE html>`**，不能只看原始行）→ `npm run extract:maps` → `npm run audit:maps`。
  - **来源映射** 页面 287 / 硬编码 268 → 补 `270` 打脸动画活动奖励 / `271`–`276` 双层转盘（初始化 / 抽奖 / 商店购买 / 商店进度奖励 / 门票购买 / 结算回收代币）/ `277`–`281` 寻物小游戏（每日分享奖励 / 关卡钥匙 / 关卡奖励 / 奖励 / 结算补发奖励）/ `282` 双层转盘-棋子兑换代币 / `283` 淘宝小程序奖励 / `284`–`286` 天灯夺宝（任务奖励 / 大奖 / 补发）/ `287`·`288` 剧情换装（初始部件 / 候选部件静默入包）。
  - **活动类型** 页面 45 / 硬编码 44 → 补 `91` 寻物小游戏（页面还有 `92` 走地图双倍体力buff，上一轮已收）。
  - **物品名** 页面 1822 / 硬编码 1791 → 补 46 条 = **喜羊羊联动「狼堡」家具整族 36 条**（`6002031`…`6013008`，书架 / 灶台 / 饭桌 / 书桌 / 4 种凳子 / 汤锅 / 电视 / 墙纸 / 地板 / 一轮满月…，全部 `suitId: 7`）+ `4100038`·`4100039` 初冬·咩咩帽 / 初冬·咩咩衣 + `4105006` 懒懒帽 + `3000009` 比翼鸟 + 好感度道具 `9005`·`9006`·`9007`（手作铃铛 / 酣梦抱枕 / 秘制蛋炒饭）+ 好感度解锁道具 `9201`–`9203`（远方来客·喜羊羊 / 懒羊羊 / 灰太狼）。修完 0 缺 0 多 0 名称不一致。
  - **七日任务排期** `SD_SCHEDULE` 38 → **40**：补 `41|2026/12/7 8:00~2026/12/16 7:59`、`42|2026/12/14 8:00~2026/12/23 7:59`。
  - **没变的**：卡包 21（173–179 仍是已知例外）、NPC 下拉 158、礼包类型 21、订单类型 16、日志来源 8、棋盘 8、卡包星级 6。
  - ✅ **集卡排期多了一期、已按新一期换期**：页面「集卡数据」下拉 15 → 16 期，新增 **`90016` = 2026-12-09 11:00 ~ 2027-01-18 10:59:59**；用户确认后把 `CARD_SEASON_START_MS` 换成 **2026-12-09 11:00**（+40 天 = 2027-01-18 11:00），`smoke` 里的样例日期与四条窗口边界、`verify` 的时间窗断言一起跟着改了。
- **2026-12-18 复核（用户又贴了一整页 GM 玩家页，1.19MB，玩家 68037458，syncTime 2026-12-18 13:12:26）—— 活动类型 +5、物品名 +16 / 改 2、七日排期 +1**：
  - 姿势：整页粘贴从 DSH 会话记录捞（`session.v3.jsonl.zstd` 是**多帧拼接** zstd，要逐帧解压；长消息里的 `<` 是 `\u003c`，必须 `JSON.parse` 后再找 `<!DOCTYPE html>`）→ `npm run extract:maps -- tools/fixtures/player-page.html` → `npm run audit:maps`。四张表已是压缩编码，改数据时先解码、改完按同一编码写回，再用工具对账。
  - **来源映射** 页面 287 / 硬编码 287：0 缺 0 多 0 名称不一致（不变）。
  - **活动类型** 页面 50 / 硬编码 45 → 补 `1 集卡`、`52 活动棋盘pass卡`、`80 茶楼经营(勋章)活动`、`88 双层转盘`、`89 绚烂挑战`；修完 50 / 50。
  - **卡包名** 21 / 21 不变（173–179 仍是已知例外）。
  - **物品名** 页面 1838 / 硬编码 1837 → 缺 16、名称不一致 2；修完 **1853**（1838 页面物品 + 15 条 `--分类` 占位），0 缺 0 多 0 名称不一致：
    - 补 `421 青草点`、`819 寻物钥匙`、`820 寻物过关道具`、`823 走地图限时宝箱活动积分道具`、`824 莲花灯`、`825 多轮闯关活动积分道具`、`32207 祝鸿渐的回礼`、`60713`–`60717`（活动棋盘素面 / 流苏 / 描金 / 玉坠 / 鎏金锦囊）、`61010`–`61013`（一枚 / 一对 / 一组 / 一堆转盘勋章）。
    - 改名：`705` 云端寻宝 → `风筝`；`3000009` 比翼鸟 → `119活动棋盘能量`。
  - **七日任务排期** `SD_SCHEDULE` 40 → **41**：补 `43|2026/12/21 8:00~2026/12/30 7:59`。
  - **没变的**：NPC 下拉 158、礼包类型 21、订单类型 16、日志来源 8、棋盘 8、卡包星级 6；集卡排期 16 期（最新 `90016`，不换期）；页面仍没有棋盘镜像 JSON。
- **2026-12-29 复核（用户又贴了一整页 GM 玩家页，玩家 124602，syncTime 2026-12-29 11:35:17）—— 来源 +3、物品名 +114、七日排期 +2**：
  - 姿势同前：从当前会话的 `session.v3.jsonl.zstd` 按 zstd frame 逐帧解压 → `JSON.parse` 后找 `<!DOCTYPE html>`（顺带把页面头尾的多余对话文字切掉）→ `npm run extract:maps -- tools/fixtures/player-page.html` → `npm run audit:maps`。四张表都是压缩编码，改数据时用等价编码（XOR + Base64、160 字符/行）写回。
  - **来源映射** 页面 290 / 硬编码 287 → **补 289 常驻拼图系统-小关通关奖励 / 294 多轮闯关活动-关卡奖励 / 295 多轮闯关活动-额外宝箱奖励**；修完 290 / 290，0 缺 0 多 0 名称不一致。
  - **活动类型** 50 / 50、**卡包名** 21 / 21：都不变（173–179 仍是已知例外）。
  - **物品名** 页面 1952 / 硬编码 1853 → **缺 114**（多 0、名称不一致 0）；修完 **1967**（1952 页面物品 + 15 条 `--分类` 占位），0 缺 0 多 0 名称不一致。新增全是 `600` 自宅家具：`6001014`–`6001022`（藤榻卧猫 / 木榻小憩 / 漆榻安眠 / 三色架子床 / 三色罗汉床）、`6002023`–`6002030`（原木条案 … 朱漆边柜）、`6004044`–`6004055`（圆木·红漆·描金鼓凳 … 朱锦罗汉榻）、`6005141`–`6005176`（花神像 … 紫藤油纸伞）、`6006137`–`6006163`（草编青蚱 … 苍松盆景）、`6008025`–`6008029`（花窗映景 / 折扇花窗 / 三色立屏）、`6009045`–`6009052`（四色纸鸢 / 三色软榻 / 牡丹挂画）、`6010025`–`6010033`（三色圆毯 / 四色方毯 / 鲤纹·紫云纹毯）。
  - **七日任务排期** `SD_SCHEDULE` 41 → **43**：补 `44|2026/12/28 8:00~2027/1/6 7:59`、`45|2027/1/4 8:00~2027/1/13 7:59`。
  - **结构与字段（对比 2026-12-18 快照）**：多出「AB测试」tab / `#abTest` 表单（ajax 空壳，无映射产出）；`rankScheduleData` 内容更新（排行榜排期，工作台未接）；`data-name` 35 个、input/select name 30 个、label、`medalTaskDescs`、勋章排期（2 / 3）、活动 tab 50、NPC 158、礼包 21、订单类型 16、日志来源 8、棋盘 8（+空项 9）、卡包星级 6、集卡排期 16 期都没变；`allPresentGoods` 仍是 17 个分类、物品对象字段无增删、已有物品名无变化；页面仍没有棋盘镜像 JSON。
  - 测试/断言：`verify.mjs` 更新 物品名 ≥1967、来源 289/294/295、SD_SCHEDULE 43 条（含 44/45）；冒烟 749 保持，服务端 45 保持。
- **2026-11 第四轮核对（用户给的整页 GM 玩家页快照，1.1MB `新建文本文档.txt`）—— 来源 +8、活动类型 +1**：这份快照只有页面骨架（1 张玩家基础信息表，各 tab 的数据是 ajax 空的），所以只对出两张纯映射表：**来源映射** 页面 268 / 硬编码 260 → 补 `258` 走地图活动-棋子兑换活动体力 / `259` 新拼图活动-初始化 / `260` 新拼图活动-点亮拼图 / `261` 新拼图活动-领取碎片 / `262` 春生宝库 / `263` 糖葫芦比拼活动奖励 / `268` 支付宝蚂蚁庄园活动奖励 / `269` 道具使用-锦鲤（**多 0、名称不一致 0**）；**活动类型** 页面 41 / 硬编码 40 → 补 `87` 糖葫芦2v2（**多 0、名称不一致 0**）。卡包名 / 物品名：页面里没有 `allPresentGoods`，沿用 `tools/out/page-goods-*.json`，仍 0 缺 0 多。
  - 顺带反推出 **糖葫芦2v2 的行为枚举 `1 匹配 / 2 结算 / 3 进度`**（2026-11 用户后来要求「糖葫芦去掉」，那块查询已删，只留这行记录）和 **七日任务 35 条活动排期**（`SD_SCHEDULE`）。
  - 核对姿势同前：`npm run extract:maps -- tools/fixtures/player-page.html` → `npm run audit:maps`，看 `tools/out/map-audit.md`。
- **2026-10 第二轮核对（用户先贴了正文、后又给了整页 `Summer.html` 附件）—— 这次做到了「整页 vs 整表」全量对账**：
  - **来源映射 `DEFAULT_SOURCE_ID_MAP`：256 / 256，缺 0、多 0、名称不一致 0**（页面本就缺 52）。
  - **活动类型 `DEFAULT_ACTIVITY_TYPE_MAP`：39 / 39，缺 0、多 0、名称不一致 0**。
  - **卡包名 `PACK_NAME_MAP`：151–179 全在，缺 0、多 0**；`173`–`179` 那 7 条「名称不一致」是**已定语义 3 的已知例外**（页面官方「3星霞光锦囊 / 2星幻狐锦囊」，这里保留「霞光3星锦囊 / 幻狐2星锦囊」手写风格）—— `tools/audit-maps.mjs` 的 `KNOWN_EXCEPTIONS` 把它们当例外，以后对账不会再算成待修。
  - **物品名 `DEFAULT_ITEM_NAME_MAP`：页面 1697 条 → 表里 1697 + 15 条 `--分类` 占位 = 1712，缺 0、多 0、名称不一致 0**。这一轮做了三件事：
    1. **补 34 条**：`600601`–`600622`（红枫山 … 橡果花丛，整族之前漏了）、`6001004`（枫染·揽月床）、`6004041`–`6004043`（萌狐/懒猫/软兔双人座椅）、`6005138`–`6005140`（青松云海屏风 / 紫璃落地灯 / 花烛落地灯）、`32206`（甘棠的回礼）、`50801`（棋子挑选箱）、`60202`·`60203`（八卦镜）、`60607`（桃花酿）。
    2. **修 2 条错位**：`6004005` / `6004011` 原来把「瑞兽衔环座椅 / 瑞兽衔环软垫椅」对调了，按页面改回（6004005=瑞兽衔环**软垫**椅、6004011=瑞兽衔环座椅）。
    3. **清掉 192 条「不是物品的 id」**：历史上有一次把 **活动 id / 来源 id / 棋盘 id / 集卡排期 id** 误并进了物品名表（例如 `12`=基础棋盘、`41`=探险棋盘、`132`=棋盘操作-冰冻棋子出现、`90002`–`90013`=集卡排期字符串）。它们各自在 `DEFAULT_ACTIVITY_TYPE_MAP` / `DEFAULT_SOURCE_ID_MAP` 里都还在，**没丢信息**。⚠️ 清完以后 `verify` 里「253–257 在两张表里各一份」那条断言改成了「**只在来源映射里各一份（5 处）**」。
    - **`--分类` 占位条目保留**（`100=--货币` / `150=--卡包` / `200=--头像` / `600=--自宅家具道具` / `9000=--好感度道具` / `500000=--家具` …共 15 条）：它们不是物品但能说明「这个 id 属于哪一类」，`audit-maps` 把它们单独算成「分类占位」，不计入「多」。
  - ✅ **上一轮（凭粘贴正文）补的 96 条全部核验通过**：都在页面里、没有错位；上轮只能抽核的 `774` 珍蚌、`997` 茶楼经营簿茶壶也再次确认。
  - ⚠️⚠️ **本轮的修正要「生效」需注意运行时来源**：`itemNameMap` 启动时是 `asObject(b.itemNameMap) || cloneDefault(DEFAULT_ITEM_NAME_MAP)`（`public/index.html` 里 `itemNameMap = ...` 那一行）——**服务端 `data.json` 里若已存过旧的一份 `itemNameMap`，它会盖住这份默认表**。要让修正真正生效：页面「映射管理 → 恢复默认」或重新导入一次，否则只对新设备 / 清过本机的情况生效（下次跑数据时留意一下）。
  - ⚠️ **聊天里直接粘贴的整页 HTML 仍然没法当文件用**（子会话看不到父会话的粘贴，`tools/out/` 里也不会有）。整页对账的正确姿势：**把附件/网页存成 `tools/fixtures/player-page.html`（或直接传附件，工具支持传路径）→ `npm run extract:maps -- <path>` → `npm run audit:maps`**，看 `tools/out/map-audit.md` 的「缺 / 多 / 名称不一致(不含已知例外) / 分类占位」四列。

## 反馈提取助手（油猴脚本）—— **已删除**（2026-10，用户要求「油猴助手要删了」）

`public/gemjy-openid-helper.user.js` 与 `tools/test-openid-helper.cjs` **已从仓库删除**，`package.json` 里的 `test:helper` 脚本和 `verify` 链里的那两段也一起去掉了（verify 现在 5 段）。
线上那条安装链接 `https://work-bad.onrender.com/gemjy-openid-helper.user.js` **部署后会 404**；已经装过 0.3.0 / 0.4.0 的人，脚本还在他们浏览器里，只是再也收不到更新。
要恢复就 `git show a6d2833:public/gemjy-openid-helper.user.js`（测试文件同理）。

## 界面主题（柔和白 · 明日方舟 / 终末地 视觉语言）

**整个工作台是浅色「柔和白」的**（用户要求：背景不刺眼，所以底不用纯白，用带一点冷灰的白）。只靠 `:root` 令牌驱动，改观感先改令牌、再动两层「收口层」。

- **令牌**（`public/index.html` 顶部 `<style>` 里的 `:root`）：`--bg-0 #eef1f4`（页面底，冷灰白）/ `--bg-1 #f7f9fb` / `--surface #fbfcfd`（卡片）/ `--surface-2 #f1f4f7` / `--surface-3 #e6eaee`（次级面、斑马、分组标题）/ `--sidebar #f4f6f9`；文字 `--ink-0 #1b2228`（主）/ `--ink-1 #2c353d` / `--ink-2 #5b6672`（次要）/ `--ink-3 #8b959f`（三级、placeholder）；线 `--line-0 #e3e8ed` / `--line-1 #d3dae1` / `--line-2 #b7c0c9`。
  - **强调色仍是「方舟黄」，但浅底上压深了一档：`--accent #c89500`**（当文字/描边看得清，当填充配黑字也够）；配套 `--accent-hi #a97c00` / `--accent-ink #8a6200`（浅底上的强调文字）/ `--accent-dim`(12%) / `--accent-line`(42%) / `--accent-glow`(20%)。`--dark #0a0c0e` 仍是**黄底/亮底上的文字色**，也是「小游戏那几个故意做黑的按钮」的底色 —— **别改它**。
  - `--warn #bd7300` / `--danger #cf3b30`（浅底上压深一档）；阴影改成柔和黑低透明（`--shadow-1/2/3`）。
  - 圆角令牌：**2026-10 用户要求「整体圆润一点」后改成大圆角** —— `--r-sm 6px` / `--r-md 10px` / `--r-lg 14px` / `--r-pill 999px`；切角令牌 `--clip-card` / `--clip-btn` **都改成 `none`**，圆角靠 `border-radius`（别再改回 polygon：那会把圆角切掉）。
  - `--ak-primary` / `--primary` / `--bg` / `--border` / `--text` / `--shadow` 这些旧别名**已改成引用上面那套令牌**，别再写死颜色。
  - 新增：`--grid-line`（页面网格线，浅底上是 `rgba(28,40,52,0.035)`）/ `--hazard`（45° 警示条纹）/ `--clip-card` / `--clip-btn`（**现在都是 `none`**，圆角由 `border-radius` 负责）。
- **两层收口层**（都在 `<style>` 末尾，**后置覆盖前面的规则**，同特异性后者胜）：
  1. **「暗色主题收口层 · 明日方舟 / 终末地 视觉语言」**（含「客服生涯 · 报表版式」）—— 形状/版式层：切角、编号、表头、按钮形状、报表抬头等。⚠️ **它是上一版暗色主题留下的，名字也没改；里面的 `rgba(255,255,255,…)`、`rgba(4,6,8,…)` 这类颜色全是暗色专用值，靠下面第 2 层覆盖**。改版式（不是颜色）就动这一层。
  2. **「浅色收口层 · 柔和白」**（最后一段）—— 颜色收口：把上面那层的暗色硬编码改回浅色（`.tab-btn:hover` 的淡黑、`button` 的浅底、表单白底、`.card::after` 斜纹、`tbody` 斑马、`.modal` 遮罩、`.career-kpi.accent` / `.career-trend` 的底纹），外加 `.fb-chip`（反馈模板的选择片）。**再加浅色样式就写这一段**，并且**不要用 `rgba(255,255,255,…)`**（verify 有断言锁死这一段里不出现白底白线）。
  3. **「圆润层（2026-10 用户：整体圆润一点 / 上下间距别太大 / 开关参考 iOS）」**（`<style>` 最后一段，**后置覆盖前两层**）—— 几何收口：把 `.container` / `.card` / `.inline-card` / `.modal-content` / `.theme-panel` / `.daily-group` / `.fb-card` / `.career-report-head` / `.seg-bar` / `.debug-console` 里写死的 `border-radius: 0` 盖成 `var(--r-md)`，`button` / `.stat-chip` / `.career-scope-bar > button` / `.daily-tab` 拍成 `--r-pill`，`.fb-chip` / `.seg-btn` / `.tab-btn` / `input` / `select` / `textarea` 用 `--r-sm`；`.card::after` 给 `border-radius: inherit`（斜纹不溢出圆角）。**间距**：`body { padding: 10px 14px 8px }`、`.tab-content { padding: 16px 22px 10px; max-height: 94vh }`（**底部收到 10px**：2026-10 用户又指了一次卡片下面那片空档「这里的间距再小点」）、`.card { margin-top: 12px }`、`.career-report-head { padding-bottom: 10px; margin-bottom: 10px }`、`.seg-bar { margin: 0 0 10px }`、`.crh-title 20px`、`.flex-row gap 8px`、`.daily-group { margin-bottom: 10px; padding: 10px 12px }`。⚠️ 改这三处（圆角 / 间距 / 开关）都写在这一层，别回头去改第 1、2 层的写死值。
  - ~~直角/切角~~（2026-10 起圆润层把切角关掉了，`--clip-card/btn` 都是 `none`，只保留 `.container` 的警示条纹顶条与圆角）：`.card` / `.modal-content` / `button` 现在是 `border-radius`，不再用 `--clip-card` / `--clip-btn` 切角。
  - 侧边栏：编号 `01…`（`.tab-btn::before` + `counter(nav-item, decimal-leading-zero)`）；hover 淡黑、active 黄字+左侧黄条+菱形点（旋转 45°）。
  - 按钮：默认浅底面板+细边+深字；hover 变**黄底黑字**。`.secondary` 更弱、`.reset-btn` 红字、`.paste-btn` 黄淡底。⚠️ **`.career-collapse-btn` 单独豁免**（`:hover` 也是透明底），否则折叠卡标题一 hover 就变黄块。
  - 表单：输入框白底细边、focus 才出现黄边+黄淡光圈；`color-scheme: light` 让原生日期/下拉/滚动条也是浅色。
  - 表格：`th` 浅灰表头带+字距，`tbody tr:nth-child(even) td` 极淡斑马，`.career-table` 另加分组标题行（`--surface-3` 底+黄字）与合计行（黄淡底+顶部黄线+等宽字）。
  - ⚠️ **黄底上的文字要用 `#0a0c0e` / `var(--dark)`**，别用 `--ink-0`—— `.career-split-bar > i.ticket`、`.career-scope-bar > button.active` 这两处是深色字，保持就行。
  - ⚠️ `clip-path` 会**吃掉 box-shadow**，所以按钮的 hover 光圈基本看不到（只有换色）；想要光圈就别用 clip-path。
  - ⚠️ 有几处**故意做黑**的元素（`.debug-console`、`#tab-script` 的拼豆/油炸按钮、`.badge` 的基础色）—— 它们在浅底上是「反色小块」，是有意的，别顺手改白。
- **界面设置（侧边栏抬头齿轮）**：抬头是 `.tabs-head`（`.tabs-brand` 站名 + `#themeGear` 齿轮），点齿轮开 `#themePanel`。三组可调：
  - **背景色** 8 个色块（`THEME_BG_PRESETS`：默认柔和白 / 纯白 / 暖米 / 豆沙绿 / 浅蓝 / 淡粉 / 深灰 / 炭黑）+ 取色器。
  - **强调色** 8 个色块（`THEME_ACCENT_PRESETS`：方舟黄 / 橙红 / 品红 / 紫 / 蓝 / 青 / 绿 / 灰）+ 取色器。任意颜色先按**区间**钳制（`themeClampLum(base, 浅底 0.14~0.32 / 深底 0.50~0.72)`：**区间内原样保留**，所以 8 个预设色都不会被洗白；越界才用 `themeToLum` 二分混到边界），再派生 `--accent` / `--accent-hi` / `--accent-ink` / `--accent-dim` / `--accent-line` / `--accent-glow`，所以「当文字」和「当填充配黑字」都看得清。
    - ⚠️⚠️ **`themeMix(c, target, ratio)` 的 `target` 是 `{r,g,b}` 对象，必须逐通道混**（`c.r + (target.r - c.r) * ratio`）。曾经写成 `c.r + (target - c.r) * ratio`（把对象当数字）→ 全部算出 `#aNaNaN` / `rgba(NaN,NaN,NaN,…)` → **非法颜色值让整条 CSS 声明失效**，表现就是「选了强调色但界面没变、强调色像被取消了」（背景派生的卡片面/分割线也一起坏，卡片变透明）。`verify.mjs` 有断言锁死这个写法，`smoke.cjs` 还会用 `isColor()` 逐条校验派生令牌，别再写回去。
  - **渐变 / 底纹** 6 种（`THEME_EFFECTS`：默认网格+光晕 / 纯色 / 光晕 / 网格 / 斜向渐变 / 边缘压暗）→ 挂在 `<html data-bg-effect="…">`，具体背景图写在 CSS 的 `html[data-bg-effect="…"] body` 里（默认那个不挂属性，就用 body 的基础背景）。
  - 面板：点齿轮开合、`#themePanelClose` / 点面板外面 / Esc 收起（`themeTogglePanel`），齿轮带 `.open` 与 `aria-expanded`。
  - **令牌计算**：`themeApplyBg` 按背景色算出整套令牌写在 `<html>` 行内（`THEME_TOKEN_KEYS`，行内优先级最高，覆盖 `:root`），卡片面/次级面/分割线都是「背景色往白或往黑混一点」；`themeLum < 0.32` 判为深色 → 换浅色文字（`THEME_DARK_INK`）并挂 `data-theme="dark"`；`themeApplyAccent` 再覆盖强调色那 6 个令牌（**背景与强调色都是默认时会把 accent 令牌也清掉，交回 `:root`**）。
  - ⚠️ **`data-theme="dark"` 的那段 CSS「暗色收口」必须留着**：浅色收口层里有十几处写死的浅色（按钮浅底、白底输入框、淡黑 hover/斑马、白遮罩、`.theme-effect` 白底…），深色底时全靠这一段按更高特异性盖回去。加浅色样式时别往这一段里写，也别删。
  - ⚠️ 抬头从原来的 `.tabs::before`（伪元素写的 'work-bad'）换成了真元素 `.tabs-head`，`.tabs::after` 那道黄条没动。⚠️ **2026-11 起侧边栏是「固定四组 + 组内可拖拽」**（用户：「侧边栏拖拽挺好用的，有什么方法可以保留吗」）：`initSortable()` 只在**同一组内**放行（`onMove` 拿 `tabGroupOf(evt.dragged)` 跟 `tabGroupOf(evt.related)` 比，组标题 / `.tabs-head` / `.theme-panel` 一律挡掉），顺序存本机 `localStorage['tabsOrder']`；恢复时 `restoreTabOrder()` **以组标题为锚点**把按钮 `insertAdjacentElement('afterend', …)` 归位 —— 所以顺序再乱也不会把按钮挪到别的组，也不会把 `#themePanel` 挤到中间（不用再写「append 一次」那套）。`verify` 有断言锁这几个写法。
  - 只存本机 `localStorage['themeSettings']`（`{bg, accent, effect}`，全默认就删键），**不进 `/api/data`**；启动时 `themeInit()` 立刻应用（避免闪一下默认色），并**兼容迁移旧键 `themeBgColor`**（读到就并进 themeSettings 再删旧键）。
  - **测试**：`tools/smoke.cjs` 第 **8i** 节 **22 条**（抬头齿轮 + 面板默认收起 / 点齿轮展开（`.open` + aria）/ 8+8+6 个选项 / 默认不动令牌也没本机记录 / 选暖米 → `--bg-0` + 浅色令牌 / 卡片面由底色推导 / **派生令牌逐条校验是合法颜色（`isColor`，防 `#aNaNaN`）** / 选蓝 → `--accent` 变蓝（合法值、≠默认黄）/ 六个 accent 令牌一起换 / **换绿再换回蓝都不是「取消」** / 渐变挂 `data-bg-effect` / 选炭黑 → 自动暗色且强调色提亮 / 两个取色器 / 点外面收起 / 恢复默认清令牌+属性+记录 / 不往服务端存）；`tools/verify.mjs` 另有 10 条静态断言（抬头+面板注入、旧调色条已移除、8+8+6 选项、三个 apply 函数、**`themeMix` 必须逐通道混**、区间钳制、令牌派生与属性、6 种渐变的 CSS、只存本机+迁移旧键、齿轮开合与排序守护）。
- **客服生涯 · 报表版式**：`.career-report-head`（英文 kicker `WORKLOAD REPORT / 工作量统计报表` + 标题 + `#careerReportSub` 数据范围/口径 + 右上 `#careerReportMeta` 5 格元数据：身份/记录天数/累计/日均/出具日期，由 `renderCareer()` 填；**「反馈模板」标签页也复用了这套抬头**）；卡片自动编号 `01…`（`#tab-career` 上 `counter-reset: career-card`，编号画在 `.card > label::before` / `.flex-row > label::before` / `.career-collapse-btn::before`）；KPI 卡改成等宽大数字 + 右上角刻度线（`.career-kpi::after`）；报表页**关掉了卡片的斜纹底**（`#tab-career .card::after { display:none }`）。
- **统计页的「紧凑信息条」（2026-10 加，用来替代成段说明文字）**：
  - `.stat-chips` + `.stat-chip`（含 `k-accent` / `k-warn` / `k-danger` / `k-plain` / `k-op` 变体）=「**一片一件事**」，数字用 `b` 强调；JS 里用 `statChip(text, cls, title)` / `statChips([...])` 两个 helper 生成（**它们内部会 `escapeHtml`，别再手动转义**；要放 HTML 就传 `{ html: "…" }`）。
  - `details.stat-fold` = 默认收起的格式说明 / 口径说明（原来的长段落都折进去了）。
  - `.card-sub` = 卡片标题右边那截极小的副标（替代原来一整句 `hint-text`）。
  - **统计页「分段导航」（2026-10 重构，替代原来的页内跳转条）**：两个统计页顶部都是 `.seg-bar` + `.seg-btn`（`data-for="tab-career|tab-overseas"`、`data-seg`、`data-n` 编号）——
  - **客服生涯 4 段**：`overview` 总览（总览卡 + 排班休息面板）/ `detail` 逐项明细（工单统计 + 海外统计）/ `trend` 趋势与分析（指标详情 + 趋势·月度 + 周维度）/ `data` 数据与补录（数据质量 + 补录 + 粘贴导入）；**海外 3 段**：`overview`（岗位总览 + 详情图表）/ `detail`（逐项 + 月度 + 周 + 人员 + 每日）/ `data`（粘贴导入那张卡）。
  - **开关机制**：卡片上挂 `data-seg-card="overview|detail|trend|data"`，`statsSetSeg(tabId, seg)` 只给当前段的卡片加 `.seg-on`；CSS `[data-seg-card]{display:none}` / `[data-seg-card].seg-on{display:block}`。⚠️ **内联 `style.display` 仍然优先**（排班休息面板靠这个收起，`renderCareer` 按身份隐藏两侧卡片也靠它），所以别把显示逻辑全搬进 CSS。
  - **切标签页回第一段**：`.tab-btn` 的 onclick 里对 `career` / `overseas` 调 `statsSetSeg(…, 'overview')`，免得停在上次的明细段。
  - **「活动查询」页（2026-11 用户要求整合；2026-11 又去掉糖葫芦 → 只剩两段）**：`.seg-bar[data-for="tab-activity"]` **两段** —— `01 七日任务进度`（`#genSevendayPane`）/ `02 吉运节节高（下午茶）`（`#genTeaInfoPane`），`statsSetSeg('tab-activity', 'sevenday')` 初始化；⚠️ **切标签页不强制回第一段**（停在用户上次看的那段，跟话术生成页一个规矩）；**这一页的分段条也不吸顶**（`#tab-activity > .seg-bar { position: static; }`）。⚠️ 2026-10 时它们曾并进「话术生成」页，2026-11 用户说「糖葫芦和七日、吉运可以整合进活动查询的标签页里」→ 搬成独立标签，之后又说「糖葫芦去掉」→ 第 1 段变七日任务。⚠️ 这几段**不在**「回第一段」名单里。⚠️ **分段条不吸顶**：`.seg-bar` 默认 `position: sticky; top: 0`，这条夹在卡片中间，吸顶时滚动会把下面的文本框 / 卡片切成两半（2026-10 用户截图「网页的这个条感觉有点奇怪」）；统计页那两条**仍然吸顶**。
  - **「集卡分析」页也用了这套**（2026-10 用户：「抽卡详情和卡组收藏要在集卡分析里单开一页」）：`.seg-bar[data-for="tab-card"]` **三段** —— `01 集卡话术`（生成结果卡 `data-seg-card="speech"`）/ `02 集卡日志`（`#cardLogCard` + `log`）/ `03 卡组收藏`（`#cardGroupCard` + `group`）；上传 CSV 与星级筛选两块**不分段**（三段共用），`statsSetSeg('tab-card', 'speech')` 初始化。详见上面「集卡分析」一节。
  - ⚠️ **旧的 `.jump-bar` / `.jump-chip` / `bindJumpBar()` 已整段删除**（冒烟/静态断言锁着「不该再出现」），别再捡回来。

  - `.career-scroll table.career-table` 现在**表头吸顶 + 首列吸左**（宽表横向拖动时不跟丢）。
  - ⚠️ 冒烟对这些块用的是 `textContent` 精确/正则断言（如 `工单侧 17 + 海外侧 53 = 累计 70`、`Top3 集中度：`、`合计占`、`待确认 1 天`、`异常线 μ+2σ`、`活动 / 版本峰值标注`、`只存在这台设备的浏览器里`、`不上传服务端`）—— 改芯片文案要同步改断言。
- **统计页紧凑化（2026-11 用户：「优化统计页的 UI 设计，目前的太冗杂了」）**：
  - 新版式集中在 CSS 末尾「统计页 · 紧凑化」一段：`#tab-career .card` / `#tab-overseas .card` 上边距收到 10px、卡片标题 13.5px、卡片副标 11px；`.career-kpi-grid` 间距 8px；`.stat-chips` / `.stat-chip` 变小一号。
  - **`.stats-toolbar`**＝工具条容器（浅底、细边、圆角）：`<span class="st-label">数据 / 范围 / 导出</span>` + 控件 + 右侧 `hint-text`，一行一件事，替代原来散在 3 个 `.flex-row` 里的按钮 + 下拉。问题分析卡现在是「标题行（含来源芯片）→ 折叠口径说明 → 数据条 → 粘文本（折叠）→ 范围条 → 导出条 → 芯片」；粘贴周报卡的按钮行也换成了 `.stats-toolbar`。
  - **`.seg-mini`**＝时间范围那种小胶囊按钮组（`全部 / 近 7 天 / 近 30 天 / 近 90 天`），选中态黄底黑字；`#ovbizIssueRangeAll` 不再带 `.secondary`（样式由 `.seg-mini > button` 管，冒烟只看 `.is-on`）。
  - ⚠️ 折叠说明 `details.stat-fold` 放在工具条**外面**（在工具条里 flex 会把它挤成窄条）；`details.issue-paste` 默认收起，粘文本那条路收进去后整卡矮了一半。
- **报告式「一句话摘要」+ 工具条收拢（2026-10）**：两个统计页顶部 `.stat-headline`（`#careerHeadline` / `#ovbizHeadline`）由 `renderCareer()` / `ovbizRender()` 填 —— 「累计 X · 日均 Y · 最高单日 Z（日期）· 在岗 N 天 / 区间 M 天（休 K）」一行读完；没数据时回落成一片提示芯片。KPI 卡左侧加了一根 2px 强调条（主指标黄、次指标灰），表格首列加粗、行高收到 1.6。
  - **工具条**：客服生涯总览卡只留「🗂️ 归档今日日报」+「🗓️ 排班休息」两个主按钮，导出CSV / 导出JSON / 导入JSON / 清空本机 折进 `details.card-more`（点「⋯ 更多」展开）——**按钮 id 没变**，测试照旧能点。
    - ⚠️ **「⋯ 更多」展开的是一块浮层，不是把工具条撑高**（2026-10 用户：「点击更多出来的这几个选项有点乱」）：`details.card-more > div` 改成 `position: absolute; top: calc(100% + 6px); right: 0; z-index: 30`（父级 `details.card-more` 要 `position: relative`）+ `display: grid; grid-template-columns: 1fr; gap: 6px; min-width: 176px`，卡片面 + 细边 + `--shadow-2`；里面每个按钮 `display: flex; width: 100%; text-align: left; font-size: 12.5px; padding: 6px 10px !important`，`.ic` 图标 `margin-right: 7px`。**别再改回默认的 `details` 竖排展开**，那样 4 个按钮会把工具条往下顶歪。
    - 浮层会**自动收起**：`bindAll` 里挂了一条 `document` 级 `click` 监听 —— 点浮层外面收起，点浮层里任意 `button`（导出/导入/清空）也收起；`themePanel` 那套开合逻辑不受影响。
    - ⚠️ **浮层必须真的盖在卡片外面**（2026-10 用户截图：「这一块被盖住了」——4 个按钮被下面的统计行压住 / 被卡片裁掉，点不到）：`.card` 默认 `overflow: hidden`，而且「暗色收口层」里有 `.card > * { position: relative; z-index: 1 }`，所以浮层会被裁 + 被后面的行压住。修法是展开时用 `:has()` 放开那两条：
      ```css
      .card:has(details.card-more[open]),
      .inline-card:has(details.card-more[open]) { overflow: visible; }
      .card > .flex-row:has(details.card-more[open]) { z-index: 40; }
      ```
      **别删这两条**（`verify.mjs` 3j-2 有断言）；也别为了这个把 `.card` 的 `overflow: hidden` 全局改掉（卡片圆角 / 斜纹靠它收口）。
    - **日历小片不再出框**（2026-10 用户：「日历的小图标出框了」）：`.career-rest-day` 改 `padding: 5px 8px 7px !important` + `overflow: hidden; box-sizing: border-box`；`.career-rest-day b`（日期数字）去掉负 margin、改 `padding: 0 3px; max-width: 100%`；`.career-rest-day i`（「休」/ 班次小片）加 `max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`。**这三条一起锁着「小片不能溢出格子边框」**，`verify.mjs` 有断言。
- **🗓️ 排班休息（2026-10 用户要求，后改成微软日历样式）**：客服生涯工具条上的「🗓️ 排班休息」按钮（`#careerRestBtn`）展开 `#careerRestCard` 面板。
  - **月历版式（2026-10 用户要求：「按微软日历的样式排布，要有星期」）**：`#careerRestGrid` 里先画一行星期表头 `.rest-cal-week`（`CAREER_WEEK_LABELS` = 日 / 一 / 二 / 三 / 四 / 五 / 六，**周日排最前，跟 Windows / Outlook 中文日历一致**；周末两列 `.wd.is-weekend` 标红），下面 `.rest-cal-grid` 是 **7 列网格**，每天一格 `.career-rest-day`（数字在左上）。
    - **对齐**：月初按 `firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()` 补 `.rest-cal-blank` 空格子，月末再补到整周，所以 1 号永远落在它自己那一列、格子不会塌。
    - **标记**：周末格带 `.weekend`（`--surface-2` 底）；今天带 `.is-today`（数字反色成黄底黑字）；休息格带 `.rest`（黄淡底 + 黄边）并露出「休」小片 `.career-rest-day i`（平时 `visibility:hidden` 占位，尺寸不跳）。
    - **切月份**：`‹` `#careerRestPrev` / `›` `#careerRestNext` 走 `careerStepRestMonth(±1)`（跨年也对），中间抬头 `#careerRestTitle` 写「YYYY 年 M 月」；右边的 `#careerRestMonth`（`type="month"`）留作**跳到某个月**，改它也会重画（冒烟就是直接改它的 value）。
    - **口径那套没动**：`careerRestLoad/Save/Toggle`、`careerRestSet`、`.rest` 类名、`data-rest` 属性全都保留（冒烟 8m 靠它们），只是外观换了；「周末全休」(`#careerRestWeekendBtn`) /「清空本月」(`#careerRestClearMonthBtn`) 照旧。
  - **测试**：`tools/smoke.cjs` 第 **8p** 节 **13 条**（星期表头「日一二三四五六」/ 只有日与六标周末色 / 2026-06 共 30 天且前后补齐成整周（月初空 1 + 月末补 4）/ 6/1 落在「一」下面 / 周末 8 天带 `.weekend` / 抬头「2026 年 6 月」/ 非当月没有「今天」/ `›` 到 7 月 / `‹‹` 退到 5 月 / 当月「今天」那格带 `.is-today` / 休息格显「休」且 `aria-pressed` / 提示「休息 1 天」/ 再点取消）；上面 8m 那 15 条（休息日不进统计）也照旧跑。
  - ⚠️ 全局 `button` 在「收口层」里带 `clip-path: var(--clip-btn)` 和 `letter-spacing: .14em`，日历格子与 `‹ ›` 按钮都显式 `clip-path: none; letter-spacing: 0` 盖掉了 —— 改这块别把这两条删了，否则格子会变成切角 + 字距散开。
  - **存哪儿**：只写本机 `localStorage['careerRestDays']`（`YYYY-MM-DD` 数组，`careerRestLoad` / `careerRestSave` / `careerRestToggle`），**不进 `/api/data`** —— 跟 `careerData` 一个规矩。
  - **统计口径（`careerStats` 里只有这一处）**：`const restSet = careerRestSet()` 之后 —— ① **断档只数工作日**（`gapWorkDays()` 跳过休息日）；② **连续记录不休息日打断**（中间全是休息日就继续连续）；③ 新增 `restDays`（记录区间内的休息天数）与 `dutyDays = spanDays - restDays`（**在岗天数**），KPI「记录区间」副标与「数据质量」芯片都会显示「在岗 / 休息」。
  - **归档体检也跳过休息日**：休息日不报「漏登记」，另起一片「休息 N 天（不算漏登记）」。
- **🕒 排班（2026-10：只靠日历上手改 + 同步到日报）**：排班休息卡里原来那块 `.shift-import`（粘排班日历 + `🔍 识别并应用` / `👀 先看认出什么` / `🧹 清空排班` + 班次图例 `#careerShiftLegend` + 生涯班次芯片 `#careerShiftStats`）和 **截图 OCR**（`POST /api/ocr` + `tools/ocr-win.ps1` + tesseract 兜底）**已按用户要求整块删掉**（2026-10 用户：「去掉识别排班的部分」）；**唯独「📋 同步到日报」这个动作按用户要求留了下来**（「日历同步到日报的功能还是要的」），挪到排班卡工具条上，见下。
  - **删掉的东西**：`careerParseShiftText` / `careerApplyShift` / `careerShiftParseApply` / `careerOcrNormalize` / `careerShiftCode` / `careerShiftDefs*` / `careerShiftDefText` / `careerShiftStats` / `careerRenderShiftLegend` / `careerOcrSay` / `careerOcrReadFile` / `careerOcrImage` / `CAREER_OCR_MAX`；`server.js` 的 `/api/ocr`、`OCR_PS1`、`findTesseract`、`ocrImage`、`require('os')`、`require('child_process')` 一起没了，`express.json` **收回 `2mb`**；`tools/ocr-win.ps1` 已删。⚠️ **别再捡回来**（`verify.mjs` 3b-4 有反向断言：这些名字 / `id="careerShiftInput"` / `shift-import` / 「识别排班」都不该再出现）。
  - **剩下的口径**：班次只存本机 `localStorage['careerShiftDays']`（`{ 'YYYY-MM-DD': 'H' }`，休息 = `'O'`），**不进 `/api/data`**；读写入口是 `careerShiftLoad` / `careerShiftSave` / `careerShiftOfDate(date)` / `careerShiftCount(ym)`；合法班次代码 `CAREER_SHIFT_CODES`（A / A1–A4 / B / D / F / H / W / O）。
  - **日历格**：`.career-rest-day` 多挂 `data-shift` 与 `.has-shift`，`<i>` 里显示班次代码（休息仍显示「休」；`.has-shift i` 让平时藏着的那个小片显形）；提示写「休息 N 天 · 排班 M 天」。
  - **📋 同步到日报（2026-10 用户：「日历同步到日报的功能还是要的」）**：排班卡工具条的 `#careerShiftTodayBtn`（「同步到日报」，在「周末全休」前面）把**今天**的班次写进 `dailyData.ticket.shift` / `.overseas.shift` / `.online.shift`，`dailySaveLocal()` 后 `DAILY_TAB_KEYS.forEach(k => renderDailyForm(k))` 重画三栏；今天没排班时只在 `#careerRestHint` 里提示「先在「点日期：改班次」模式下点今天挑一个班次」，不瞎写。⚠️ 海外栏本来就没有「班次」输入框，写 `.overseas.shift` 是给生涯归档（`careerFoldDaily`）用的。
  - **自动匹配班次**：① 日报表单的「班次」下拉在空值时按**当天排班**带出（`val = (f.key === 'shift' ? careerShiftOfDate(careerToday()) : '') || f.default || …`）；② 在线客服日报抬头写 `（H班）` 时也读当天排班；③ 归档进生涯时 `careerFoldDaily()` 在日报没填班次时用当天排班补 `rec.shift`。
  - **✏️ 日历上手改班次（2026-10 用户：「日历的班次也要可以手动修改」）**：排班卡工具条多了 `.rest-mode` 两个切换按钮 `#careerRestModeRest`（点日期：标休息，**默认**）/ `#careerRestModeShift`（点日期：改班次），模式存本机 `localStorage['careerRestMode']`（`careerRestModeSet` / `careerRestModePaint`）。改班次模式下点某天 → 弹出 `#careerShiftEditBox` 面板：抬头 `#careerShiftEditDate` = 那天、`#careerShiftEditCodes` 里 `CAREER_SHIFT_CODES` 每个班次一个按钮（`O` 标「休息」）+ 一个「不排班」，当前班次是 `.is-on` 选中态。挑完 → `careerShiftEditPick(code)` 写 `careerShiftDays[date]`（空 = 删掉这天），**挑 `O` 会顺带进 `careerRestDays`**，然后重画日历 / 生涯并刷新面板；`#careerShiftEditClear` 清空这天、`#careerShiftEditClose` 收起，操作结果写在排班卡的 `#careerRestHint` 上。⚠️ **默认模式必须是标休息**（`smoke` 8m/8p 都是按「点日期 = 切休息」写的）；`.rest-mode-btn` 样式在圆润层里，按钮用 `!important` 盖掉全局按钮样式。
  - **测试**：`tools/smoke.cjs` 第 **8v** 节 **7 条**（识别那块整个不在了 / 排班卡上没有「识别排班 · 截图识别」字样 / 「同步到日报」按钮还在 / 手排的班次换月再回来还在 / 全程 0 请求，只写本机 / 「同步到日报」把今天 H 班写进日报「班次」/ 同步后给一句提示）；第 **8x** 节 **14 条**（6 个工具条按钮都是内联 `svg.ic` 且没有 emoji / 两种点日期模式与默认值 / 点日期弹 12 个班次面板 / 挑 H 写进本机且格子显示 / 挑 O 顺带标休息 / 清空这天 / `#careerRestHint` 提示 / 「⋯ 更多」浮层开合与自动收起）；`tools/verify.mjs` 3b-4 有静态断言（含反向断言）。
- **归档体检 / 漏登记提醒（2026-10）**：客服生涯总览卡里的 `#careerAuditBox` 由 `renderCareerAudit()` 填 —— 看**最近 7 天（不含今天）**有哪些日子 `careerData.records` 里没有，有就出 `k-warn` 芯片点名（「漏登记 N 天」+ 每个日期一片 + 指路「去每日日报归档或下面补录」），齐了就一片「最近 7 天都归档了」。日期用 `careerRecentDays(7)` 按 UTC 递减算，不依赖时区。
- ⚠️ 想再换回暗色：把 `:root` 的 `--bg-0/--surface*/--ink*/--line*/--accent*` 换回深色值即可，但**要同时删掉/改掉「浅色收口层 · 柔和白」这一段 + `color-scheme: light` + select 箭头 SVG 的 `%23c89500`**，否则会有浅底白线。

## 每日日报（`data-tab="daily"` · 表单分组）

**三栏**：📋 工单日报（25 项：姓名/班次 + 正文三行 + ⑧初七的心跳回忆·抖小，表单与正文一一对应）/ 🌐 海外日报（19 个数值字段 + 姓名 = 20 个输入）/ 💬 在线客服日报（10 字段，2026-10 新增）。三栏的字段 / 分组 / 自定义项 / 渲染都挂在同一张 `DAILY_TABS` 表上（`{ formId, btnId, fields, groups, customKey, label }`），**加第四栏只要改这张表 + 一个 form div**。

- ⚠️⚠️ **每日日报的数据（`dailyData`）只存本机浏览器，不走服务端**（2026-12 用户报「A 设备换个浏览器就看到 B 设备写好的日报」后改的）：启动时 `applyState()` 写死 `dailyData = asObject(dailyLoadLocal()) || cloneDefault(DAILY_DEFAULT_DATA)`（**不看服务端 bundle**），启动的 `Promise.all` 里**不再有** `loadData('dailyData')`；`debouncedSaveDaily` / 重置 / 切栏 / 自定义项增删 / 同步到日报都调 `dailySaveLocal()`（**6 处**直接调用），`verify.mjs` 有静态断言锁着「`index.html` 里不再出现 `loadData`/`saveData('dailyData')`」。服务端 `server.js` 的 `LOCAL_ONLY_KEYS` 加上了 `'dailyData'`，`/api/data/dailyData` 的 GET/POST 一律 **410**（错误文案在 `LOCAL_ONLY_LABELS`）。旧浏览器 `localStorage['dailyData']` 里原来同步下来的那份会当成本机数据保留（不自动清）；`data.json` 里历史 `dailyData` 键已经没人读。`smoke.cjs` 第 7 节（自定义项只写本机、不发请求）+ 第 **8z-4** 节（服务端摆一份别台设备的 `dailyData`，新浏览器打开表单仍是空的、不请求 dailyData、本地填写只落 localStorage 不覆盖服务端）。

- **在线客服日报（用户给的模板）**：`DAILY_ONLINE_FIELDS` = 客服 / 班次 / **53会话量** / **支付宝在线** / **邀评数** / **评价数** / **好评数** / **差评数** / 特殊问题 / 差评分析；分组 `DAILY_ONLINE_GROUPS` = 基础信息 / 💬 会话量 / ⭐ 邀评与评价 / 📝 问题与差评。
  - ⚠️ 它的「支付宝在线」与工单日报的「支付宝在线」**同名但两个字段**（`online.alipay_session` vs `ticket.alipay`，前者是会话量、后者是在线量），统计时各算各的，别合并。
  - 正文（`generateDailyReport` 的 `online` 分支）逐行就是用户的模板：`M月D日工作日报（H班）：` / `客服` / `53会话量：N` / `支付宝在线：N` / `邀评数：N` / `评价数：N` / `好评数：N` / `差评数：N` / `特殊问题：…` / `差评分析：…`；**有评价数时额外补一行「好评率：xx%」**（模板里没有，是顺手算的备注）。
  - `careerItemsFromDaily(t, o, n)` 多了第三栏参数；`CAREER_ONLINE_LABEL_TO_KEY` 让「粘贴在线客服日报文本」也能导入（`hasOnline` 只清在线侧，工单/海外两边不动）。
- **工单日报 25 项 / 海外日报 19 个数值字段原来是平铺的一个 auto-fit 网格**，用户反馈「每次填的时候都要找一下对应项在哪」（2026-10），现在按业务**分组**渲染 —— **只改排版，字段一个不合并、不删、不改名**（用户后来又强调过一遍「每个要填的项不合并删改，只是希望可以更方便查看填写」）：

- **分组定义**：`DAILY_TICKET_GROUPS`（**11 组，顺序就是日报正文的顺序**：基础信息 / **1、SSO工单 · 53客服在线 · 支付宝在线** / ① 繁花 / ② 乐缤纷（微信 · 抖音 · **CP后台**）/ ③ 你的江湖 / ④ 梦幻消除战 / ⑤ 伙伴弹途 / ⑥ 异世界勇者 / ⑦ 梦幻抖店 / ⑧ 初七的心跳回忆（抖小）/ 待跟进）与 `DAILY_OVERSEAS_GROUPS`（**7 组**：基础信息 / 评价与来访 / **📮 邮箱（来访）** / SDk 工单 / 工单 / 监控 / 群维系）。**数组顺序 = 表单里从上到下的顺序**；字段靠自身的 `group` 归组（`DAILY_TICKET_FIELDS` / `DAILY_OVERSEAS_FIELDS` 里每个字段都带 `group`，**除此之外一个字都没动**）。
- **渲染**：`renderDailyForm()` 按组出 `<section class="daily-group" data-group="…">` —— 组头 = 两位数编号 `.dg-n` + 标题 `.dg-title` + 副标 `.dg-sub` + 右上「已填 n/m」`.dg-fill`；组内 `.daily-group-grid` 自己一套 `repeat(auto-fit, minmax(150px,1fr))`。`.daily-form` 外层改成 flex 竖排，不再是全局网格。
- **字段本身不动**（用户 2026-10 明确：不合并、不删、不改名，只是更方便查看填写）：组内照旧显示原来的完整 `label`（`①繁花·微信` / `SDk工单·梦幻`…），字段顺序、数量、key、日报正文、统计标签全都没变；`CAREER_TICKET_ITEMS` 与 `CAREER_TICKET_LABEL_TO_KEY` 读的还是同一份 `label`。
- **已填片**：`updateDailyGroupFill(container, tab)` 在渲染后 + 每次输入时刷新：`0/4`（灰）/ `1/4`（部分，`.is-part` 橙）/ `4/4`（齐，`.is-full` 黄底）。数值字段按「> 0」算、文本按「非空」算，所以带默认值的「班次」一开始就算已填。
- **海外日报「后台工单」那一片（2026-11 用户：「海外日报的 05 工单改成后台工单，增加一个 AI Help 的后台」）**：`DAILY_OVERSEAS_GROUPS` 里 `work` 的标题从「🎫 工单」改成 **「🎫 后台工单」**（sub 写「海外 CP 后台 / 国内 / AI Help」），片里三个字段 = `cp_ticket` 海外CP后台工单 / `cn_ticket` 国内工单 / **`ai_help` AI Help**（新增，默认 0）。日报正文里 **`AI Help：N例` 紧跟在「SDk工单：N例」下面，并计入「来访 总计」**（2026-11 用户：「AI 这个放在 sdk工单下面，计入总量」「FB·月光不算进总计」；**这个总计 = FB·梦幻 + 邮箱 + SDk + AI Help**，后台工单那一片的 CP后台 / 国内工单、以及 FB·月光 都不进）。
  - ⚠️ **AI Help 目前是「其中项」**：`CAREER_AIBACKEND_BREAKDOWN` 把它挂进 `CAREER_BREAKDOWN`（跟 SDk / 邮箱明细同一套），在生涯海外侧以**子行**展示、**不重复计入合计** —— 所以工作量口径没变（要算进工作量，就把它挪进 `CAREER_OVERSEAS_ITEMS` 并换成常规 kind，重跑 verify）。
- **兜底**：以后新增字段忘了写 `group`，会落进 `data-group="misc"` 的「其他」片照旧渲染（`verify.mjs` 3b-2 同时断言「每个字段都归了组」和「misc 兜底存在」）。
- **📋 工单日报正文 = 2026-11 用户给的新模板**（`generateDailyReport` 的 `ticket` 分支，别改回旧的那套「爱江山/繁花/不差钱 CP后台 + 每行带 dy在线」）：
  ```
  11月12日工作日报（H班）：
  名字：
  1、SSO工单0，53客服在线0，支付宝在线0
  2、乐缤纷CP后台0
  3、①繁花微信【0】，抖音【0】，手Q【0】
        ②乐缤纷微信【0】，抖音【0】
        ③你的江湖微信【0】，抖音【0】
        ④梦幻消除战微信【0】，抖音【0】，支付宝后台【0】
        ⑤伙伴弹途微信【0】，抖音【0】
        ⑥异世界勇者微信【0】，抖音【0】
        ⑦梦幻抖店在线【】，服务工单【】，售后工单【】
        ⑧初七的心跳回忆抖小【0】

  11.12待跟进：xxx
  ```
  - **①~⑦ 的号码整体挪了一位**：③ 不差钱退场 → **③ 你的江湖 / ④ 梦幻消除战 / ⑤ 伙伴弹途 / ⑥ 异世界勇者**，**⑦ 让给新加的「梦幻抖店」**（在线 / 服务工单 / 售后工单，key `dshop_online` / `dshop_service` / `dshop_after`）。
  - **2026-12 用户：「工单日报增加“初七的心跳回忆”这个游戏的抖小」**：新增字段 `g8_dx` = `⑧初七的心跳回忆·抖小`（分组 `g8`，标题「⑧ 初七的心跳回忆」/ 副标「抖小」）；正文在 ⑦ 后多一行 `⑧初七的心跳回忆抖小【N】`（没填按 0）；`CAREER_TICKET_LABEL_TO_KEY` 的圆号扩到 ⑧，粘贴解析的平台列表加了「抖小」；工单侧统计项 21 → 22。
  - ⚠️ **key 一个都没改**（你的江湖仍是 `g4_*`、梦幻消除战 `g5_*`、伙伴弹途 `g6_*`、异世界勇者 `g7_*`、不差钱 `g3_*`），只改 `label` 上的圆号 —— 老记录 / 老日报里的数字不会串到别的游戏上。
  - **2026-11 用户：「填写的内容也按这个模板格式来」→ 表单也跟着收紧**：`DAILY_TICKET_FIELDS` 只剩**正文里会出现的那 25 项**（姓名/班次 + 1、/2、两行 + ①~⑧ + 待跟进），**dy在线（6 个）/ 爱江山·繁花·不差钱 CP后台 / 不差钱三平台（共 12 项）已从表单删掉**；分组只剩 `line1` 一个行片（标题「1、SSO工单 · 53客服在线 · 支付宝在线」）；**乐缤纷CP后台 并进 ② 乐缤纷 那一片**（用户 2026-11：「cp后台只保留乐缤纷，放进乐缤纷那一列里吧，生成的时候还是根据模板来」），字段名是 `②乐缤纷·CP后台`，正文第 2 行仍然是 `2、乐缤纷CP后台0`（`CAREER_TICKET_LABEL_TO_KEY` 里补了 `乐缤纷CP后台` / `乐缤纷·CP后台` 两个别名，老日报照样能导）。
  - ⚠️ 删的是**界面项**，历史 `careerData.records` 里那些 key 原样还在 JSON 里（JSON 导出还能看到），只是生涯明细表 / 补录表单不再列它们 —— 以后要恢复的话，把字段加回 `DAILY_TICKET_FIELDS`（key 别改名）就会自动回到统计里。
  - ⑦ 那三项在正文里没填就是空【】（`${d.dshop_online || ''}`，不带 `|| 0`），其余行照旧填 0；末行是 `月.日待跟进：xxx` **同一行**（不再「待跟进：」后面换行）。
  - **导入旧日报文本仍然认**：`CAREER_TICKET_LABEL_TO_KEY` 对「游戏名 + 平台」的写法**所有圆号都兼容**（`④你的江湖·微信` 和 `③你的江湖·微信` 都映射到 `g4_wx`），组行容忍空【】`【(\d*)】`，⑦ 那一行的「服务工单 / 售后工单」不带游戏名前缀也认（`mk` 兜底分支）。
- **测试**：`tools/smoke.cjs` 第 **8o** 节 **21 条**（工单 11 组 / 组标题跟正文对齐（1、… / ①~⑧）/ 01…11 编号 / **25 项**（跟正文一一对应）/ ① 繁花 3 项 / **1、那一片 = sso/kf53/alipay** / **② 乐缤纷三格 = 微信/抖音/CP后台** / **⑦ 梦幻抖店三项** / **⑧ 初七的心跳回忆·抖小** / **正文外的那 12 项已从表单去掉** / 组内标签仍是全称 / 没有 misc / 待跟进 0/1 → 填了 1/1 并高亮 / ① 繁花 1/3 / 海外 7 组 / SDk 四项同一片 / **邮箱四项（梦幻 / 爱江山 / 月光 / 猫旅馆）单独占「📮 邮箱（来访）」一片、「评价与来访」只剩 商店评价 + 两个 FB** / 海外 19 数值字段 / 切回工单仍是 11 组 25 项）；第 **7b** 节 10 条锁着新正文模板（1、2、3 行 / ①~⑧ 顺序 / ⑦ 空【】 / ⑧ 的 0 / 末行同行的待跟进）。
- ⚠️ **邮箱四项自己占一片**（2026-10 用户：「海外日报的邮箱三个单独列一列」，后又加了猫旅馆）：这四个字段的 `group` 是 **`email`**，对应分组 `{ id: 'email', title: '📮 邮箱（来访）' }`（紧跟「评价与来访」后面），**别再塞回 `review`** —— `smoke` 8o 有断言锁着（`[data-group="review"]` = `ios,google,fb,fb_yl`，`[data-group="email"]` = `email_mh,email_ajs,email_yl,email_mnl`），`verify` 断言海外 **7 组**且第 3 组是 `📮 邮箱（来访）`。
- **海外日报的「邮箱」拆三项（2026-10，用户要求「增加月光的邮箱，可以和梦幻、爱江山分开来」）**：`DAILY_OVERSEAS_FIELDS` 里原来那格 `email`（邮箱（来访））换成 **`email_mh` 邮箱·梦幻 / `email_ajs` 邮箱·爱江山 / `email_yl` 邮箱·月光** 三个输入框，2026-10 又加了 **`email_mnl` 邮箱·猫旅馆（来访）**（用户：「海外日报增加猫旅馆的 sdk 和邮箱」）→ 邮箱片**四项**，海外日报数值字段 **19**（含 2026-11 新增的 AI Help；表单含姓名共 20 个 `input,select`）。
  - ⚠️ **日报正文仍然只写一行**（用户紧接着要求「邮箱和 sdk 的各自三项都合并成邮箱和 sdk 计算」）：正文是 `邮箱：4例` / `SDk工单：12例` 这个粒度 —— **表单分开填，正文合并成「邮箱」「SDk工单」各一个数**，不新增三行。改这块别把 `邮箱：${careerEmailTotal(d)}例` 又拆回三行。
  - **合计**：`careerEmailParts(o)` / `careerEmailTotal(o)` 把四项加起来，正文那行和「来访总计」都用合并后的数；`overseas.email`（旧总量）保留做兜底 —— **四项都空时按 `email` 算、记在梦幻那项**，所以历史日报 / 老数据不丢。
  - **统计**：海外侧「海外邮件（全产品）」`ov_email` 读四项之和（**不新增统计项、总量口径不变**）；四项明细走 `CAREER_EMAIL_BREAKDOWN`（跟 `CAREER_SDK_BREAKDOWN` 一样属于「其中项，不重复计入合计」），在海外侧明细表里以子行展示、补录里也能单独填。两者合起来是 `CAREER_BREAKDOWN`，`CAREER_SUB_KINDS` 让两组明细都按子行渲染（虚线、不计百分比）。
  - **老日报导入**：`CAREER_OVERSEAS_LABEL_TO_KEY` 里 `邮箱` → `email`（合计）、`邮箱·梦幻` / `邮箱·爱江山` / `邮箱·月光` / `邮箱·猫旅馆` → 四个 key（万一有人贴的是三行写法也认）。
- ⚠️ 字段数组只新增了一个键（`group`），不影响统计：`CAREER_TICKET_ITEMS` 仍按 `f.type === 'number'` 过滤；但 `verify.mjs` 里那个 `numKeys()` 的正则已放宽成 `type: 'number'[^{}]*}`，否则认不出带 `group` 的字段。

## 工单回复（`data-tab="reply"` · ⭐ 高频回复自动统计）

选开头 / 正文 / 结束语 → 「✨ 生成回复」→ 「📋 复制」，另有标签预设。**2026-10 用户要求加了「高频回复」**：

- **口径**：不存玩家 openid、不认人，只统计「**这台设备生成 / 复制过的话术**」哪几句最多；生成算一次、复制也算一次（含从高频列表里点复制）。只写本机 `localStorage['replyTopUsage']` = `[{ text, count, gen, cop, last }]`，**不进 `/api/data`**，上限 `REPLY_TOP_KEEP = 60` 条原始统计。
- **展示**：卡片 `#replyTopList` 按 `count` 降序、同次数按 `last` 新的在前，**只显示 `REPLY_TOP_MAX = 10` 条**（用户要求「至多十条」）；新的句子用得多了自然会挤进前 10。每行有「用 N 次 / 生成 N / 复制 N / 最近 日期」芯片 + 📋 复制 + 🗑 删；右上「🧹 清空统计」(`#replyTopClearBtn`)，清空/删除都带 confirm。
- ⚠️ 不到 4 个字的回复不记（`replyTopTrack` 里 `t.length < 4` 直接 return），免得分隔符/一句话灌满统计。
- ⚠️ 它是**纯本机统计**：换设备就没了，也不该同步（跟 `careerData` / `ovbizData` 是一个规矩）。

## 反馈模板（工单信息提取器）

**「📮 反馈模板」标签页**（`data-tab="feedback"` / `#tab-feedback`，侧边栏在「工单回复」下面）—— 口径**照搬用户给的《反馈模板生成器》单页工具**（文件名 `test - 多选生成(🆕) - 修改异世界区服无法正常显示的问题.html`）：选模板 + 选来源 + 粘原始字符串 → 出反馈格式文本。

- **四种模板**（`FB_TEMPLATES`，单选片 `.fb-chip`）：`menghuan` 梦幻消除战 / `changwu` 常规游戏 / `lebifen` 乐缤纷CP后台 / `gongdan` 内部工单。⚠️ **没有单独的「工单」模板** —— 喜扑工单反馈是**来源＝工单**触发的行为（见下），用户 2026-10 明确纠正过「不是单独开个模板」。
- **来源 11 个**（`FB_SOURCES`，**已按用户要求删掉「电话」**）：抖音小店 / 抖音后台 / 53 / 工单 / 支付宝在线 / 支付宝后台 / 微信后台 / 爱江山CP后台 / 繁花CP后台 / 乐缤纷CP后台 / 企微。
  - ⚠️ **每个模板能选的来源不一样**（`FB_TEMPLATE_SOURCES` + `fbAllowedSources()`，用户明确要求）：
    - `menghuan` 梦幻消除战 → **8 个**：抖音小店 / 抖音后台 / 53 / 工单 / 支付宝在线 / 支付宝后台 / 微信后台 / 企微（**不要爱江山 / 繁花 / 乐缤纷CP后台**）。
    - `changwu` 常规游戏、`gongdan` 内部工单 → 全部 11 个。
    - `lebifen` 乐缤纷CP后台 → **只有「乐缤纷CP后台」**这一个。
    - 谁的列表里都没有「电话」。
  - 实现：11 个来源片都在 DOM 里，`fbRenderChips()` 按当前模板把不该有的 **`style.display='none'`** 掉（**别用 `hidden` 属性**：`.fb-chip` 有 `display` 样式，`hidden` 会被盖掉）；换模板时若当前来源不在新模板的列表里，**自动落到该模板的第一个来源**（乐缤纷只有一个，所以自动就切过去了）；`fbSetSource` 会拒绝不在列表里的来源；`fbLoadState` 读本机记录时也按这套校验（老记录里的来源可能已经不合法）。抬头「来源总数」= **当前模板**的可选数。
- **四种解析**（`fbBuildOrderText` / `fbBuildGameText` / `fbLebifenRows` / `fbTicketBlocks`）：
  - **内部工单**：按行 `字段名 值` 提取，字段表 `FB_ORDER_FIELDS`（工单号 / 来源 / 游戏 / 区服 / UID / 账号 / 角色ID / 角色名 / 类型 / 问题描述 / 当前组 / 提交人 / 提交时间 / 工单状态 / 联系人 / 手机号码）；输出 `工单号：… 提交者：… 游戏：… 账号：… uid：… 角色名：… 角色id：… 区服：… 问题：… 来源：<选的来源> 编号： 联系方式：<手机号优先，没填才用联系人>`。
  - **梦幻 / 常规**：把整行按空格拆（`\s+`），`parts[0]=UID`、`parts[1]=游戏名`、`parts[3]=平台区服`；找 `YYYY-MM-DD` 当发生时间、找第 4 位起第一个「4 位以上纯数字」当角色ID；角色ID 之前那段拼成区服名、之后到日期之前拼成角色名。渠道 = 游戏名里最后一个 `-` 之后、去掉中英文括号内容。
  - **乐缤纷CP后台**（`fbLebifenRows` / `fbLebifenText`，**输入跟其它模板不一样**）：
    - **输入是后台表格里复制出来的一行**（用户给的原文，制表符分隔）。列序固定：**账号 / 渠道 / 版本号 / 类型 / 问题 / 提交时间 / 状态 / 回复 / 回复人 / 回复时间 / 编辑**。原文样例：
      `92930999⇥weChat (wechat)⇥2.1.7.62⇥问题反馈⇥没有显示也没有发掘币⇥2026-10-02 10:05:53⇥未查看⇥⇥⇥2026-10-02 10:05:53⇥回复 删除`
    - 取 **第 1 列当角色ID**（要匹配 `/^\d{4,}$/`）、**第 2 列当渠道**（照抄，不转换写法，所以是 `weChat (wechat)`）、**第 5 列当问题**。
    - ⚠️ **可以一次复制多行**（用户就是这么用的）：**每行出一段**，段与段之间**空一行**（`join('\n\n')`），提示里写「生成 N 段」。
    - ⚠️ 复制时**带上表头行也认**（首列是「账号」、或同时出现「账号」「渠道」→ 跳过那行）。
    - ⚠️ **只复制了少数几列**（不足 5 列）时按内容认：第一个「4 位以上纯数字」当角色ID、命中 `FB_LB_CHANNEL_RE`（wechat/微信/抖音/手q/taptap/支付宝/ios/安卓/b站…）的当渠道、剩下的最长那句当问题；`FB_LB_NOISE_RE` 用来排除表头词与状态词（未查看/已回复/回复/删除…）。
    - 输出固定五行（`来源：` 仍是选中的来源，默认「乐缤纷CP后台」）：
      ```
      乐缤纷
      渠道：
      问题：
      角色ID：
      来源：乐缤纷CP后台
      ```
    - ⚠️ 它**不走 `fbBuildGameText`**（那套是空格分隔的游戏日志）：`fbGenerate` 里对 `lebifen` 单独分支，**一行都认不出来时不生成**，提示「没认出乐缤纷后台的行：请把后台表格里复制出来的整行…」。
    - 选这个模板时来源只剩「乐缤纷CP后台」一个，所以 `fbSetTemplate` 会把它**自动切成乐缤纷CP后台**（换模板时来源跟着落到新列表的第一项）；`fbMismatch` 对乐缤纷只拦一种：内容是内部工单（首词是「工单号」）。
  - **区服特例（用户给的规则，照搬）**：`唱舞星计划` 且区服名是数字（`isFinite`）→ 用 `parts[3]` 那个数字区服；`异世界勇者` → 固定 `001`，其中 `联盟契约` / `taptap` → 固定 `000`。**这就是原文件名里说的「异世界区服无法正常显示的问题」的修法**。
  - **来源＝工单 → 喜扑工单反馈格式**（2026-10 用户要求：「反馈模板增加工单模板，来源仅有工单，没有模板对应的部分的信息的话，可以后续粘贴玩家信息数据填充进去。【设备信息】和【发生时间】可以空着」；**随后用户纠正**：「不是单独开个模板，而是选择原有的模板，加上来源是工单的话，就按这个逻辑生成反馈」→ 现在**模板还是原来 4 个**，只看 `fbSource === '工单'`）：
    - **触发**：`fbGenerate` 里先判断 `if (fbSource === '工单')` —— 能认出喜扑工单（工单整块 / 工单列表行）就按**当前模板**渲染并 `return`；**认不出就照旧落到原模板**（比如粘的是内部工单、或普通游戏日志，行为跟以前一样）。
    - ⚠️ **跟原有「内部工单」互不干扰**（2026-10 用户：「不要和原有的内部工单冲突了」）：⑧ 喜扑工单靠 `主体` / `游戏名称` 两列认，内部工单没有这两列 → 不会被抢；⑨ 卡片上粘文本时 `fbLooksTicketPaste` 只认「**真能解析出东西**」的（`fbTicketBlocks` / `fbTicketTableRows` / `fbTicketPlayer(v).uid` 三者之一），并且**首行是「工单号⇥…」但没有 主体/游戏名称 的直接 return false**（内部工单文本照旧按普通文字粘，不会被吞掉）；⑩ 内部工单模板 + 来源「工单」粘内部工单 → 还是内部工单格式。
    - **粘工单但来源没选工单**：`fbMismatch` 里 `looksTicket`（有 `主体` + `游戏名称`）会提示「请把来源切成「工单」」。
    - **输入** = 喜扑后台复制的「工单：工单号⇥1536243 (近一个月来单：1)」那一整块（制表符分隔，字段：主体 / 类型 / 游戏名称 / 区服名称 / 角色ID / 绑定的手机 / 问题描述 / 工单状态 / 接管人 / 创建时间 / 发生时间 / 联系人电话）。
    - **块切分（`fbTicketBlocks`）**：从「工单：工单号」那行起（**也认直接以「工单号⇥…」开头的那种**，正则 `/^(工单[:：]\s*)?工单号([\t ]|[:：])/`），到下一个工单块或「玩家数据：」之前；**只认带 `主体` / `游戏名称` 的喜扑工单**（内部工单没有这两列，所以不会被误吃）。**一次粘多块 = 多段**（段间空一行，巨多模式下正好一卡一条）。
    - **字段（`fbTicketFields`）**：按「字段名⇥值」提取，`问题描述` 那种**多行字段**把后面的行整段收进来；再从里面用 `fbTicketDescParts` 拆 `【问题类型】/【问题描述】/【棋子名称+等级】/【详细描述】`，**具体描述取【详细描述】**（没有就【问题描述】，再没有就整段第一行）。
    - **玩家数据补齐（`fbTicketPlayer`）**：把 `玩家数据：176674940⇥番糖-梦幻消除战-支付宝小程序⇥android …` 那一坨一起粘进来 → **喜扑UID** = 渠道之前最近的那个 6 位以上数字、**渠道** = 带「-」那串的最后一段（`支付宝小程序`），**角色ID 兜底**用渠道之后最近的 6 位以上数字（工单里有角色ID 时以工单为准）。
      - ⚠️ **没写「玩家数据：」前缀、直接粘后台那一坨也认**（2026-10 用户：「选中卡片再粘贴玩家数据不会填充」）：靠「渠道那串含平台词（小程序 / 安卓 / android / ios / app / 官网 / 应用宝 / taptap …）」来认，**认不出平台词就不认 UID**，免得把工单号当成喜扑UID。
      - ⚠️ **只粘玩家数据时点「生成」不会新开卡**：`fbGenerate` 在 `fbBulkOn` 下如果只解析出玩家数据（没有工单块 / 列表行），就 `fbTicketMerge` 进**唯一那张卡或唯一勾选的那张卡**；没勾选也没唯一卡时提示「先勾选一张卡（只勾一张）」。
    - **输出格式跟模板走**（2026-10 又一轮纠正：「反馈结果发格式不对…**按照原来的反馈模板**」）：工单只是**数据来源**，`fbTicketText(rec)` 按当前模板回原来那套 ——
      - `menghuan` 梦幻 → 用户给的九行：`【<游戏名>问题反馈】`（游戏名取「游戏名称」最后一个「-」之后）/ `【喜扑UID】` / `【角色ID】` / `【渠道】` / `【设备信息】：`（留空） / `【发生时间】` / `【具体描述】` / `来源：工单` / `编号`。
      - `changwu` 常规 → 常规那套：`游戏：` / `UID：` / `角色名：` / `角色ID：` / `区服：` / `问题：` / `来源：` / `编号：`。
      - `gongdan` 内部工单 → 内部那套：`工单号：` / `提交者：` / `游戏：` / `账号：` / `uid：` / `角色名：` / `角色id：` / `区服：` / `问题：` / `来源：` / `编号：` / `联系方式：`。
      - 字段来源：`fbTicketRec`（整块）/ `fbTicketRowRec`（列表行）→ 归一成一条记录（工单号 / 游戏名 / 区服 / 账号 / 角色ID（空则用账号）/ 角色名 / 喜扑UID（玩家数据优先，其次账号）/ 渠道（只认玩家数据，列表里那列「微信/普通」不用）/ 发生时间 / 具体描述（`【详细描述】` > `【问题描述】` > 首行）/ 电话）。
    - ⚠️ 没粘玩家数据时 `【喜扑UID】`/`【渠道】` 空着，提示会写「粘上再点一次就补上」；认不出工单时**不生成**，提示「没认出工单…」；粘的是工单但来源没选「工单」，`fbMismatch` 会提示把来源切成「工单」。
    - **工单列表整段 → 快速开卡（2026-10 用户要求：「开着巨多，工单如果粘贴这种格式的话可以快速开卡，不够的信息可以选中对应的卡片后再在上面粘贴补充」）**：
      - 列表整段（制表符分隔）用 `fbTicketTableRows` 解析：**第一格可能是空勾选框**，所以先 `findIndex` 找 `/^\d{4,}$/` 那格当**工单号**，再按 12 列往下排（工单类型 / 渠道 / 问题类型 / 主体 / 问题描述截断 / 游戏名称 / 区服 / 工单状态 / 接管人 / 电话 / 创建时间）。
      - 每行 → `fbTicketRowRec` 归一成一条记录（编号 = 工单号、游戏名、区服、电话；**角色ID / 角色名 / 账号 / 具体描述 先空着**，等粘详情补），再按当前模板渲染；`fbGenerate` 的两条路：`blocks`（整块）优先，没整块才走 `rows`（列表行）。
      - ⚠️ **列表里那格「问题描述」是被截断的（`…`），别往卡片里塞** —— 留着空白，等用户粘详情。
      - **卡片格式也跟着模板**：`fbTicketText` 渲染出来的卡片，梦幻模板是九行、常规模板是「游戏/UID/…」，`fbCardKind` 认这个。
      - **在卡片上粘一次就补（`fbCardPaste` + `fbTicketMerge`）**：按卡片自己的格式写回（九行走 `fbFeedbackParse`、常规走 `fbGameParse`），只填空着的格子。卡片 `paste` 里先用 `fbLooksTicketPaste` 判断这段文本能不能**真的解析**成喜扑工单 / 玩家数据（`fbTicketBlocks` / `fbTicketTableRows` / `fbTicketPlayer().uid` 三者之一；首行是「工单号⇥…」但没有 主体/游戏名称 的直接放行）——是才 `preventDefault`，把**这张卡**的九行读成字段表（`fbFeedbackParse`），**只填空着的格子**（粘玩家数据补 喜扑UID / 渠道；粘工单整块补 角色ID / 发生时间 / 具体描述 / 编号；标题只在还是默认「梦幻消除战问题反馈」且真的会变时才改），再 `fbFeedbackText` 写回；**一个都没补上就提示「这张卡里这些信息已经有了」**，不会把原文糊进卡片。原有的「粘图片」逻辑在它后面，不受影响。
      - 测试：`tools/smoke.cjs` 第 **8t** 节 **29 条**（列表 4 行 → 4 张卡 + 提示「工单列表行」/ 第 1 张标题与编号 / 第 4 张唱舞全明星标题 / 拿不到的字段先空着 / 文本框也是 4 段 / 往第 1 张粘玩家数据 → 只有这张补上 喜扑UID + 渠道 / 往第 2 张粘工单整块 → 角色ID + 发生时间 + 具体描述 / 编号不被覆盖 / 同一份再粘提示「已经有了」/ **第一行直接是「工单号⇥…」的整块按一整块解析（只 1 段，不再被当成 3 行列表开空卡；编号 = 工单号不是手机号；巨多开/关都填满字段）** / **只有「字段名⇥值」几行、没有工单号的那种不会误开卡** / **卡片上粘内部工单文本不会被拦下（不误吞）** / **常规模板 + 工单：卡片是常规格式、粘工单整块也能补（区服/编号不覆盖）** / **卡片上粘「没有玩家数据：前缀」的那一坨也能补** / **只勾一张卡时粘玩家数据点生成 → 补进那张卡、不多开卡** / 全程 0 请求）；`tools/verify.mjs` 3o 另有 6 条静态断言。

- **模板对不上时不生成**（`fbMismatch`）：内容像内部工单却选了常规/梦幻/乐缤纷、或选了内部工单但没「工单号」行，都会清空结果 + 在 `#fbHint` 里说明该换成哪个模板（原工具是 `confirm` 弹窗 + `return`，这里换成不打断的提示，**行为仍是「不给错格式」**）。乐缤纷模板只拦一种：内容是内部工单（后台表格行不会被误判）。
- **只存本机**：选中的模板/来源存 `localStorage['feedbackTplState']`（`fbLoadState`/`fbSaveState`），**不进 `/api/data`**；页面启动（`bindAll`）和切到该标签页时都会 `fbRenderChips()` 把选中态画回来。
- **抬头**：复用 `.career-report-head`，`#fbReportSub` = 当前模板/来源/可选来源数，`#fbReportMeta` 三格 = 模板 / 来源 / 来源总数。
- **按钮**：`⚡ 生成反馈格式`（`fbGenerate`）/ `📋 复制结果`（`fbCopy`，走 `safeCopy`，空结果只提示不抛错）/ `🧹 清空`（`fbClear`）。
- **测试**：`tools/smoke.cjs` 第 **8h** 节 **29 条**（标签页 + 4 模板 + **来源片 11 个且不含「电话」** + **梦幻消除战默认藏掉爱江山/繁花/乐缤纷CP后台** + 默认选中 + 抬头 3 格 / 常规游戏各区服特例（001 / 000 / 唱舞数字 / 普通取服务器名）/ 切来源后结果跟着变 + 记住 `feedbackTplState` + **换回梦幻消除战时来源没变（企微在它的列表里）且「来源总数」= 8** / 梦幻正文与渠道去括号 / **乐缤纷CP后台：用户原文那行逐字比对 + 来源只剩它自己且自动切过去 + 一次多行出两段（段间空一行）+ 带表头跳过 + 只复制三列也能认 + 认不出来不生成 + 内部工单会被拦** / 模板选错不生成并提示 / 内部工单字段提取（手机号优先、没手机号用联系人）/ 清空 / 空输入提示 / 复制按钮不抛错 / 整场不往服务端存）；`tools/verify.mjs` 另有静态断言（标签页、来源 11 个含乐缤纷CP后台且**已无「电话」**、**工单（反馈）模板：来源只有「工单」+ 块切分 + 字段/小字段解析 + 玩家数据补 UID 渠道 + 九行格式 + 缺玩家数据提示 + 选错模板提示**、旧名「抖音在线」已不存在、模板 4 种、**每个模板的来源表（梦幻 8 个 / 乐缤纷只有它自己）+ 按模板隐藏来源片**、两套正文、**乐缤纷五行格式 + 后台表格行解析（制表符分列/第 5 列是问题/跳表头/多行拼多段）+ 少数几列按内容认**、切模板时来源落到列表第一项、区服特例、字段表、只存本机、容器、按钮与标签页刷新）。

- **开关是 iOS 那种滑钮**（2026-10 用户：「切换类的选项可以参考 iOS 系统的开关样式」）：`.sw` + `.sw-track`（44×26 轨道、22px 白色圆钮、`aria-pressed="true"` 时轨道变 `--accent` 且钮 `translateX(18px)`）。
  - 「顶不住鸟」（内部代码 / id 仍叫 `fbBulk*`、doc 里仍写作「巨多」）：`<button id="fbBulkBtn" class="sw" role="switch" aria-pressed>` 里放 `.sw-track` + `#fbBulkLabel`，**JS 只改 `#fbBulkLabel` 的文字**（别再用 `btn.textContent = …`，那会把滑钮 span 冲掉）。⚠️ **界面上叫「顶不住鸟」（2026-10 用户改名：「把巨多改成顶不住鸟」）**：标题写 `⑤ 顶不住鸟 · 卡片模式`、滑钮写「顶不住鸟：关 / 开」、提示写「顶不住鸟已打开 / 已关闭」，`verify` 3c-2 有断言锁着（`巨多：开|巨多：关` 不该再出现）。
  - 「全选」：`<label class="fb-all"><input type="checkbox" id="fbCardAllBox"><span class="sw-track"></span><span class="sw-label">全选</span></label>`，靠 `input:checked + .sw-track` 换色 / 挪钮；**半勾**由 `fbBulkPaneTail` 给 label 加 `.is-half`（钮挪到中间）。原生 input 被 `.fb-all input[type="checkbox"] { position:absolute; opacity:0 }` 藏掉，但**仍是真的 checkbox**（测试照旧读写 `.checked`）。

- **📚 「顶不住鸟」（原名「巨多」）卡片模式（2026-10，用户要求：「来访很多会来不及反馈 → 增加一个「巨多」开关，打开后生成的反馈会变成卡片在下面显示，卡片内容支持编辑粘贴图片，可以勾选多选一键复制在钉钉飞书等应用内一键发送，发送时按一个卡片是一条信息」）**：反馈模板页多一块 `#fbBulkCard`（`⑤ 顶不住鸟 · 卡片模式`，`#fbBulkBtn` 是 iOS 滑钮（`.sw` + `aria-pressed`，`#fbBulkLabel` 写「顶不住鸟：开/关」），**默认关**）。
  - **开关**：`fbBulkOn` + `#fbBulkPane`（`style.display` 收放）。关着就是原来的 `#fbOutput` 文本框；打开后 `fbGenerate` 除了照旧写文本框，还调 `fbPushCards(text)` **追加**成卡片（不覆盖，已有卡片留着）。
  - **一段一张卡**：`fbSplitCards()` 按**空行**拆（乐缤纷模板本来就「一行一段、段间空行」→ 一卡一条正好）。
  - **卡片**：`#fbCards` 里每张 `.fb-card` = 勾选框 + 编号 `#N` + 「📋 复制这张」+「🗑 删」+ `.fb-card-body`（`contenteditable`、`white-space: pre-wrap`）。正文直接改，input / blur 回写 `fbCards` 快照（`fbCardsSyncFromDom`）并防抖存本机。
  - **粘图**：`fbCardPaste` 只拦剪贴板里的图片（`clipboardData.files` 或 `items[].getAsFile()`），转 dataURL 用 `fbInsertAtCursor` 插到光标处；超过 `FB_CARD_IMG_MAX`（1.6MB）拒绝并提示；纯文字 / HTML 仍交给浏览器默认粘贴。
  - **复制口径（⚠️ 关键，别改成「一次全复制」）**：浏览器**没法**替用户往钉钉 / 飞书发 N 条消息，只能控制剪贴板。所以「复制选中」= **一条一条**：`fbCardCopySelected` 用 `fbCardQueue` / `fbCardQueuePos`，**点一次只复制一张**，按钮变成「📋 复制下一条（还剩 N 条）」，粘出去发完再点下一次 → **一张卡 = 一条消息**；「📋 合并复制成一条」是另一颗按钮（真要合并时才用）。没勾选时默认按顺序全发。
  - **复制内容**：`fbCopyRich` 优先 `ClipboardItem` 富文本（`text/html` + `text/plain`，截图能跟着过去），环境不支持或没有 `navigator.clipboard` 时退回 `safeCopy(纯文本)`（`fbCardText` 把 `<img>` 变 `[图片]`、`<br>` 变换行）。
  - **增删清**：`＋ 空白卡片`（手写一条，最多 `FB_CARD_MAX = 40` 张）/ 每张单独删 / `🧹 清空卡片`（带 confirm）。
  - **「全选」是一个可勾选的切换项**（2026-10 用户：「这里合并成一个可勾选切换的项」）：`<label class="fb-all"><input type="checkbox" id="fbCardAllBox"><span class="sw-track"></span>… 全选</label>`（iOS 滑钮），勾上 = 全部选中、取消 = 全部取消；**只选了几张时是半勾状态**（`all.indeterminate` → label 的 `.is-half`），单张勾选后由 `fbBulkPaneTail()` 回写。⚠️ 原来的 `#fbCardAllBtn` / `#fbCardNoneBtn` 两颗按钮已删，别加回来（`verify` 断言 `!/fbCardAllBtn|fbCardNoneBtn/`）。
  - **只存本机**：`localStorage['feedbackBulk'] = { on, items: [html…] }`（`fbBulkLoad` / `fbBulkSaveNow` / `fbBulkSaveLater`，超配额 try/catch 提示「存不下了」），**不进 `/api/data`**。
  - **测试**：`tools/smoke.cjs` 第 **8r** 节 **21 条**（默认关 → 点开 `aria-pressed` + 卡片区 / 乐缤纷粘两行 → 2 张卡且内容各是各的 / 正文可编辑 / Ctrl+V 贴图变 dataURL `<img>` / **「全选」一个勾选项就能全选 / 取消（只选一张时半勾）** / 勾选 → 「复制选中」**第一次只复制第 1 张**、按钮变「复制下一条（还剩 1 条）」→ 再点复制第 2 张「全部复制完了」/ 「合并复制成一条」/ ＋空白卡 3 张 → 删第 1 张回 2 张 / `feedbackBulk` 只在本机（on + 2 张）/ 关掉收起、再打开还在 / 清空 → 空状态 / 全程 0 个请求）；`tools/verify.mjs` 3m 另有 **10 条**静态断言（容器与按钮 id + 默认收起 / 空行拆卡 / `contenteditable` / `ClipboardItem` 富文本 + `safeCopy` 兜底 / 粘图 `getAsFile` + 1.6MB 上限 + `readAsDataURL` / 逐条复制队列与「复制下一条（还剩 N 条）」/ 增删清 + `FB_CARD_MAX` / 只存本机 / 生成流程两处 `fbPushCards` / 卡片墙样式）。

## 🗓️ 七日任务（并进「话术生成」页 · 任务进度话术）

**「🗓️ 七日任务」并进了「话术生成」页**（`#tab-gen` 里的**第二段**；2026-10 用户问「七日任务进度的功能可以合并到话术生成页吗」→ 合并）。页内 `.seg-bar[data-for="tab-gen"]` 两个 `.seg-btn`：`01 话术生成`（原来的两块 `data-seg-card="reply"`）/ `02 七日任务进度`（`<div id="genSevendayPane" data-seg-card="sevenday">` 包住那几张卡）。⚠️ **侧边栏没有单独的「七日任务」标签了**（`data-tab="sevenday"` / `#tab-sevenday` 已删，`verify` 3l 锁着「不该再出现」）；开关走同一套 `statsSetSeg('tab-gen', 'reply' | 'sevenday')`，`bindSegBar` 末尾初始化成 `reply`，**切回「话术生成」时停在用户上次看的那段**（不在「回第一段」名单里）。

**任务表是固定的**：用户 2026-10 先给了整张表（35 个任务 `2486`–`2520`）、又给了**当期**那张（35 个任务 `2416`–`2450`）、后来又给了 `2521`–`2555`（客户端进度 / 客户端状态两列是「-」），**2026-11 又给了最新一期 `2766`–`2800`**（第 1–7 天各 5 条，客户端进度 / 客户端状态两列都有数），四张都并进了 `SD_TASK_DEFAULT`（**四期 ID 不重复，共 140 条，四期的日志都认**；最新的那期放在前面）。**界面上完全不出现这张表**（用户看图说「这一块也不要」），所以平时只需要粘 **进度日志**。按**任务ID** 去内置任务表判定：这个任务是第几天、干什么、现在到多少、**还差多少完成**、**完成了能领什么奖励**。**只在本机处理，一个请求都不发。**

- **主区（平时只用这个）**：① `#sdLogInput` 进度日志（列序 `创建时间 · 活动排期ID · 事件UUID · 任务ID · 老进度 · 新进度 · 老状态 · 新状态`）→ ② `⚡ 生成话术`（`#sdGenerateBtn`）/ `📋 复制结果`（走 `safeCopy`，空结果只提示）/ `🧹 清空` → ③ `#sdOutput` 结果。
- **内置任务表 `SD_TASK_DEFAULT`**（TSV 字符串数组 `.join('\n')`，列序 `任务ID · 天数 · 任务描述 · 目标 · 进度 · 客户端进度 · 客户端状态 · 状态 · 积分 · 奖励`）：
  - `sdInputs()` 直接 `sdParseRows(SD_TASK_DEFAULT, SD_TASK_ALIASES, SD_TASK_ORDER)` —— **页面上没有任何任务表 UI**（`#sdTaskFold` / `#sdTaskInput` / `#sdTaskSub` / `sdInitTaskTable` / `#sdTaskResetBtn` / `sdClearTask` 全删，`verify` 3l 锁着「都不存在」）。
  - ⚠️ **要改任务就改 `SD_TASK_DEFAULT`**（只能改代码，界面上没有入口）。
  - ⚠️ 表头写的是 **`客户端进度` / `客户端状态`**（不是「客户进度」），`SD_TASK_ALIASES` 两个写法都认。
- **期次换算（2026-10 优化：偏移量不写死，从表里算）**
  - 用户最早给的说法是「每个任务代码加 140 就是下一期的对应任务，减 140 就是上一期」；后来又贴了 `2521`–`2555` 这一期才发现**相邻两期其实只差 35**（`2486+35=2521`、`2416+105=2521`），±140 只是「隔 4 期」的特例。所以原来是写死的 `SD_PERIOD_STEP = 140`，现在改成**算出来的**。
  - `sdPeriodInfo(tasks)`：按 ID 升序扫一遍，**「天数往回走」= 下一期开始**（第7天之后又出现第1天），于是量出「一期多少条」（现在是 35；表里只有一期时就用总条数；整表没写天数时兜底用最长连号）。结果带 `sig` 缓存，表没变就不重算。
  - `sdTaskById(id, byId, tasks)`：先精确查 ID；查不到就在表里找**同位置的另一期** —— 候选 = 跟某个已知 ID 的**差值是一期的整数倍**（`Math.abs(delta) % info.len === 0`，最多 `SD_PERIOD_MAX = 20` 期），取差值最小的那一行（一样近取**较新**那期，目标值只会往上走）；命中就照抄那一行的「天数 / 描述 / 目标 / 积分 / 奖励」，**进度与状态仍用日志里的**。`sdBuildLog` 里取任务那行是 `sdTaskById(id, byId, tasks) || {}`。
  - 所以 **±35 / ±70 / ±105 / ±140… 全都自动成立**；表里这四期留着是为了「目标值取对哪一期」，新期照旧整张贴进来最准（不贴也能按最近的期估着答）。
  - 全都换不到（比如 `9999`）才照旧回落成「任务NNNN」+「未标天数」+「已进行 N」+「可领取活动奖励」。
  - **「-」当空值**（`sdCell`）：新一期表的「客户端进度 / 客户端状态」两列是 `-`，既不算进度也不算目标；日志里「新进度」是 `-` / 空时，用任务表「进度」列兜底（`const prog = sdCell(it.newP) || sdCell(it.t.progress)`）。
  - 测试：`tools/smoke.cjs` 8q 用 `2556`（2521+35）、`2276`（2416−140）、`2528`（新表本期）、`2560`（2525+35）四条日志锁着；另有两条锁「日志进度是 `-` → 用表里的进度兜底」；`tools/verify.mjs` 3l 有 2 条静态断言（算出来的期次长度 + `sdCell`）。
- **判定（`sdBuildLog`）**：
  - 先按任务ID **合并日志**（同一任务粘了多行：老进度取**最早**那条、新进度与状态取**最新**那条），再**按任务表的天数分组**（`第1天` … `第7天` 按天数排；任务表里没有的落 `未标天数`）。
  - 一行一条（**不带任务ID**）：`1. 10-22 09:56 收集16000个道具：已收集 11417/16000，还差 4583`
  - 完成的那条：`1. 10-22 09:55 使用100个道具：已使用 100/100，已完成，可领取 积分 50 + 竹丝匣×1`
  - **时间点** = 这个任务日志里最新那条的「创建时间」，`sdClock()` 规整成 `MM-DD HH:MM`（认不出就原样）；**说法** = 一律「已{动词} 进度」（**句式只有这一种，别混写「进度 11417」**）：动词取任务描述开头（`SD_VERBS`：收集/获取/获得/使用/合成/登录/服务/进行/完成）→「已收集 11417」/「已使用 100」；认不出动词（任务表里没这套ID、或描述不是动词开头）一律回落成「**已进行** 11417」。**老进度不写进话术**（只留当前进度，避免「10797 → 11417」这种噪音）。
  - **完成判定** = `新状态 === '2'` **或** `新进度 >= 目标`（后台状态还没翻成 2、但进度已经满了，实际很常见，所以按「够目标」也算完成）。
  - **没完成** → `，还差 N`（`目标 - 新进度`，用**客户端进度**那个目标值）；没目标也没状态就说 `未完成` / `进行中`（按新状态）。
  - **奖励只在完成时写**（客服最常被问「能领什么」）：`可领取 积分 X + 道具×N`，道具ID 走 `itemNameMap`（`30701×1` → `竹丝匣×1`、`101×35` → `体力×35`）；表里 `×` / `+` / `*` 三种写法都认。
  - 任务表里没有的任务ID：名字回落成 `任务9999`（**不重复带括号 ID**），落「未标天数」，没有目标 / 奖励，但**句式照样统一**——`任务9999：已进行 2，未完成`；已完成时补一句 `可领取活动奖励`（具体奖励不知道，但这半句不缺）。
  - ⚠️ **两种写法的根因（2026-10 用户问「不同设备话术格式不一样」）**：不是版本/设备差异，而是**日志里的任务ID 在内置表里有没有**。紫色那页是 `2498 / 2508 / 2509…`（上一期 2486–2520 里有），另一页是 `2423 / 2428 / 2429…`（当期 2416–2450 里有）。用户当时说「先不加表，统一句式」，所以先把认不出的 ID 也统一成 `已进行 N，未完成` / `…，已完成，可领取活动奖励`；**随后（同一天）用户把 `2416`–`2450` 整张表贴了过来，已经并进 `SD_TASK_DEFAULT`**，于是那批 ID 现在也有「第几天 / 描述 / 目标 / 还差多少 / 可领取什么」。**两期都留着**（ID 不重复）：删掉旧的那期，之前存下的 `2498 / 2509…` 日志又会回落成「任务2498」。
  - 只粘任务表、没粘日志 → 退化成 `七日任务表 · 共 N 个任务` 清单（`sdBuildOverview`，只列不判；界面已只读，正常用不到）。
- **解析（`sdParseRows` + `sdSplitRow`）**：制表符优先；否则按逗号（吃全角 `，`、支持 `"…"` 引号）；再不然按空白拆。首行命中 ≥3 个中文表头词就当带表头（`SD_TASK_ALIASES` / `SD_LOG_ALIASES`，键是「去空白 + 小写」），否则按页面原列序（`SD_TASK_ORDER` / `SD_LOG_ORDER`）；**没有任务ID 的行跳过**。
- **抬头**：`#sdReportSub` = 口径 + 任务表/日志条数；
- **内置活动排期表（2026-11 优化）**：`SD_SCHEDULE`（35 条，`id|起~止`，从 GM 玩家页「七日任务进度日志」的排期下拉抄下来）+ `sdScheduleOf` / `sdScheduleTail`。抬头写「活动排期 34：2026/10/19 8:00~2026/10/28 7:59」（认不出排期就只写 id）。**一次粘多期日志 → 按排期分段**（抬头变成「共 N 个任务」，每段一行「活动排期 N：时间窗 · X 个任务」），不再把几期混在一起按天排。`#sdReportMeta` 三格 = 任务表（**140 条**）/ 进度日志 / **活动排期**（取日志里的 `活动排期ID`）。
- **只存本机**：`localStorage['sevendayTaskState'] = { log }`（`sdSaveStateLater` 300ms 防抖）—— **只记日志，不记任务表**（表在代码里），老记录里的 `task` 字段读的时候直接忽略。**不进 `/api/data`**，跟 `careerData` / `feedbackTplState` 一个规矩。
- **测试**：`tools/smoke.cjs` 第 **8q** 节 **42 条**（**侧边栏已没有「七日任务」标签 + 页内分段能切到「七日任务进度」（话术生成那两块同时收起）** / 抬头 3 格 / **页面上已经没有任务表那一块**（`sdTaskFold` / `sdTaskInput` / `sdTaskSub` 全删）+ 抬头写「任务表 140 条（内置）」/ 粘用户给的真实 4 行日志 → 首行 `（活动排期 34：2026/10/19 8:00~2026/10/28 7:59） · 共 4 个任务` + 按天分组并排序（第4天 → 第7天）+ **`1. 10-22 09:55 使用100个道具：已使用 100/100，已完成，可领取 积分 50 + 竹丝匣×1`（且整段不含任务ID）** + **`10-22 09:56 收集16000个道具：已收集 11417/16000，还差 4583`** + 2514/2519 各算各的差多少 / **新状态还是 1 但够目标也算完成（2487 → 体力×35）** / 同一任务两条日志合成一句（只留最新进度 `100/100`） / 任务表没有的 `9999` 落「未标天数」、回落成 `任务9999` 但句式仍是 `已进行 2，未完成` / 认不出的 `9998` 完成时补 `可领取活动奖励` / 🧹 清空只清日志与结果、内置表照旧 / 本机只记 `log`、不再存 `task` / **全程 0 个请求** / 切走切回内容还在且仍停在七日任务那段 / 空结果复制只提示）；`tools/verify.mjs` 3l 另有 **10 条**静态断言（**并进话术生成页：`.seg-bar[data-for="tab-gen"]` 两段 + `#genSevendayPane` + 已无独立标签 + `statsSetSeg('tab-gen','reply')` 初始化**、那一段的容器按钮、主区只有日志、**页面上没有任务表那一块（`sdTaskFold` / `sdTaskInput` / `sdTaskSub` / `sdInitTaskTable` / `sdTaskResetBtn` / `sdClearTask` 都不存在）**、`SD_TASK_DEFAULT` 首尾行 + 解析直接用常量、解析三件套且「客户端进度」也认、**判定口径（合并日志 / 天数分组 / 还差 / 达成 / 可领取）**、奖励换道具名、只存本机且只记 log、三个按钮 + 日志防抖存档）。

## 🍡 糖葫芦对决 —— **已删除**（2026-11 用户：「糖葫芦去掉」）

这一块原来是「活动查询」页的第 1 段（`data-seg="tangkulu"` 面板 `#genTanghuluPane` + `THL_*` / `thl*` 一整套：按 GM 的【结算】/【进度】两张表认列 → 按排期分组 → 出一句能回玩家的话 + 核对明细）。
2026-11 用户要求「糖葫芦去掉」，**整块已删**（面板 / 解析 / 话术 / 明细 / 绑定 / 8q-2 那节冒烟 / 静态断言一起没了），`verify.mjs` 留了反向断言锁着「别再捡回来」。

**留下的只有数据**：活动类型映射 `87 糖葫芦2v2`、来源映射 `263 糖葫芦比拼活动奖励`、物品名 `805 糖葫芦积分` / `806 糖葫芦胜点` / `500714 糖葫芦` —— 这些是 GM 后台的枚举，映射表要跟页面一致，**别跟着一起删**。
要恢复就 `git show <删它之前那个提交>:public/index.html`（`git log --oneline -- public/index.html` 找「糖葫芦」，最后一处是 2026-11 的「侧边栏分组 + 常用网址」提交之前）。

## 🎨 涂色游戏（小游戏页 · 照 Poki「Anycolor」反推）

用户给了 Poki 上 **Anycolor**（`poki.com/zh/g/anycolor`）的整页源码，要求「逆向在这个网页源代码，在小游戏中增加涂色游戏」。从源码自带的「如何玩 Anycolor」反推出的玩法：**从图库选一张线稿 → 点空白区域就填充 → 换调色板颜色 / 画笔 / 橡皮 → 撤销 / 重做 → 缩放 → 滤镜与描边 → 下载分享**。这里做成离线版（不联网、不碰玩家数据）。

- **位置**：`#tab-script`（小游戏）里的**独立子页** —— `.sub-tab[data-sub="color"]`（🎨 涂色）→ `#sub-panel-color`，跟「🖼️ 拼豆图纸 / 炸小人」并排（2026-11 用户：「涂色游戏要在小游戏里单独一个页」）；里面是 `#coloringCard`。
- **图都来自三本涂色书（2026-11 用户：「将原来的图去掉，内置这几本书里的线稿图」→ 又要求「把含书名、前言、目录的页删了，图片再放大两三倍」）**：手画的几何线稿（原来 9 + 20 + 14 张，`COLORING_MORE` / `COLORING_HEAVY` / `coloringTierOf` 那一整套）**已整段删除**，`COLORING_PICS` 保持空数组，`coloringRenderPics` 只渲染「📚 内置图库」。
  - 三本书：**《梦境花园》（蜜桃老师）/《时尚的诞生》(韩) 姜旻枝 /《童色年华·幻想卷》（名绘堂）**，各 12 页共 **36 张**，在 `public/coloring/`（`dream-008…022` / `fashion-008…022` / `child-012…023`）。
  - **已剔掉的页**：`fashion-007`（页面上叠了书名「时尚的诞生」）、`child-007`（书名页）、`child-009`（前言）、`child-011`（目录）—— 剔除表写在临时脚本 `tools/out/build-coloring-from-pdf.mjs` 的 `EXCLUDE = { fashion: [7], child: [7, 9, 11] }` 里；保险起见以后挑页先出一张联系表（`tools/out/contact-sheet.mjs`，12 张拼 4×3 带文件名）肉眼过一遍。
  - ⚠️ **版权**：买来的电子书内页，**只在这台机器 / 内部涂着玩，别外发、别进公开仓库或线上演示**；`public/coloring/coloring-sources.json` 记了书名 + 页码 + 「书内页（内部使用，勿外发）」。
  - **尺寸（2026-11 用户先说「图片再放大两三倍」，又说「再放大 2.5 倍」）**：900px → **2000px** → **5000px**（`resize({width:5000, kernel:"nearest"})`，源 JPEG 只有 2800px 宽，所以 5000 是上采样；二值化后线还是硬的）。输出仍是**二值化**（`grayscale().threshold(180)` + `png({palette:true,colors:2})`）—— 线干净、flood fill 没灰边，一张 150–360KB，36 张共 **8.7MB**。
  - **画布跟着放大**：`#coloringCanvas` 内部 600 → **1200** → **3000×3000**（900 万像素），显示 `max-width` 520 → 780 → **1600px**。⚠️ 因为画布变大：① **撤销栈存 PNG dataURL 快照**（`cv.toDataURL("image/png")`，最多 12 步；`coloringImgPutSnapshot` 异步还原）—— 3000² 的 `ImageData` 一张就 36MB，绝不能改回 `getImageData`；② **flood fill 换成扫描线**（`coloringImgFill` 里 `same` / `paint` + 按行推进，逐像素四邻域在 900 万像素上会卡）。
  - **怎么抽的（`tools/extract-pdf-images.mjs`）**：这几本 PDF 每页就是一张 `DCTDecode`（JPEG）图，本机没有 pdftoppm / ghostscript / magick / python，所以直接扫 `stream` 前后的字典，认 `/Subtype /Image` + `DCTDecode`，按 JPEG 结束符 `FFD9` 截断抽出来（98 + 98 + 96 张）。
  - **怎么挑页（`tools/out/build-coloring-from-pdf.mjs`，临时脚本没入库）**：sharp 缩 320px 算指标 —— 墨迹占比（`lum<200`，3%–50%）、彩色占比（≤10%）、**4×4 格子墨迹离散度**（文字页只有几格有墨，`spread>1.05` 甩掉）、空白格 ≤4；再跳过前 6 页（封面 / 版权 / 前言）和 `EXCLUDE` 里那几页。
  - **sharp 是临时装的**（`npm i sharp --no-save`，没进 `package.json`）：重抽图时再装一次，抽完可以删。
  - 图库读取：`coloringLoadLibrary()` 异步取 `coloring/manifest.json` → `coloringRenderPics()` 只渲染这一组；一张都没有时显示「内置图库还空着：把图片放进 public/coloring/ 再跑 npm run coloring:manifest」。点一张 → `coloringOpenLibPic(slug)` → 同源 `Image` → canvas 位图模式（黑线当边界，点哪儿填哪儿）。
- **调色板** `COLORING_PALETTE`：14 色（含白），另加 `<input type="color" id="coloringCustomColor">` 自定义取色；点色块/取色器只是换「当前颜色」，真正的上色在 `coloringImgFill`。
- **交互**：点图 → 铺到画布 → 点区域填当前颜色；`🧽 橡皮` 开着时点 = 填回白色（`aria-pressed` 标状态）；`↩️ 撤销` / `↪️ 重做` 走 dataURL 快照栈；`🧹 清空` 重画原图（连撤销栈）；`⬇️ 下载` 出 PNG。
- ⚠️ **下载 / canvas 在 jsdom 里都不存在**：`coloringDownloadStep` 先判 `navigator.userAgent` 含 `jsdom` 只给提示；`coloringCanvasCtx()` 用 try/catch 且初始化不碰 `getContext` —— 别删这些守卫，否则冒烟最后那条「页面无未捕获异常」会红。
- 状态只在内存（`coloringImgEl` + `coloringImgUndo` / `coloringImgRedo` 快照栈），**不写 localStorage、不上服务端**，刷新就白。
- ⚠️ **别人的素材不要内置**：HP Printables / Anycolor 那类站点只授权「自己打印」；内置只用买来的书页（现在这三本）或公有领域素材。
- **测试**：`tools/smoke.cjs` 第 **8z-2** 节 **17 条**（独立的「🎨 涂色」子页 / 卡片上 图库·调色板·画布·提示 都在 / **选图区已经没有手画的 `[data-pic]`** / **内置图库列出 ≥30 张、抬头写张数、按钮带书名**（fetch mock 直接喂真实 `manifest.json`）/ 14 色调色板 + 点色块换色 / 橡皮 `aria-pressed` / 没有画布时清空与下载只给提示 / **「📥 导入图片」入口确实没了（没有 file input / 回到内置线稿）、画布 1200 显示 780px** / 没导入图片时点画布不动（jsdom 没 canvas 2d 也不报 Not implemented）/ 回到内置线稿 / 这页只请求自己的 `coloring/manifest.json`）；`tools/verify.mjs` 有静态断言（页面元素、`COLORING_PICS` 空、`COLORING_MORE`/`COLORING_HEAVY`/`coloringTierOf` **必须不存在**、图库三件套、manifest ≥30 张且每张都有 license、`coloring:manifest` 脚本、位图模式那几个函数）。

## 海外业务统计（岗位周报整表粘贴）

**「🌏 海外业务统计」标签页**（`data-tab="overseas"` / `#tab-overseas`）——海外岗的岗位级统计：把《群维系+监控+海外工单+FB塔防周报》**整张表粘进来**，按天 / 按月算总量与逐项，并带详情图表。

- **数据模型**：`overseasBizData`（**只存本机 localStorage，键同名**）`= { rows: { '日期|人员': {date,name,shift,items,total,note,at} }, updatedAt, clearedAt }` —— **一行 = 某天某人**。
  - ⚠️⚠️ **这份数据只存在这台设备的浏览器里**（用户明确要求，2026-10 改的）：**不碰 `/api/data`、不碰服务端**，规矩跟 `careerData` 一样。原来走 `/api/data/overseasBizData` 三个人共用一份，**那一整套（`ovbizPushServer` / `ovbizSyncFromServer` / `ovbizManualSync` / `ovbizMergeData` / `ovbizRowSig` / `clearedAt` 挡旧行 / 「🔄 同步服务端」按钮）已整段删掉，别再捡回来** —— `verify.mjs` 3d 有断言锁死「代码里不出现这些名字」。换设备用「📊 导出CSV」再粘回来。
  - 服务端 `data.json` 里可能还留着历史的 `overseasBizData` 键，**已经没人读它**。
  - **2026-12 追加兜底**：`server.js` 的 `/api/data/overseasBizData` 现在一律 **410**（`LOCAL_ONLY_KEYS` / `denyLocalOnlyKey`），旧缓存页面想再读/写也同步不了；**2026-12 又把每日日报 `dailyData` 加进了同一个 `LOCAL_ONLY_KEYS`**（见「每日日报」一节；服务端冒烟再加 3 条 → **48**）。其它 key 行为不变。`smoke-server.cjs` 加 3 条（GET/POST 410 + 没落盘），服务端冒烟 **42 → 45**（`dailyData` 之后 → 48）；`verify.mjs` 3d 加静态断言锁着。
- **10 个统计项** `OVBIZ_ITEMS`（周报的列，**已按用户要求删掉「邮件+SDK（猫旅馆物语）」**）：异世界群维系 / （繁花+乐缤纷+梦幻）群维系 / 海外SSO工单量（全产品）/ 海外CP后台工单（全产品）/ 海外邮件（全产品）/ 海外FB（全产品）/ 商店回复 / SSO国内工单 / 监控禁言 / 监控封号。**独立于客服生涯的项表**（自己一套 key，两边互不影响）。
  - ⚠️ 「邮件+SDK（猫旅馆物语）」在**客服生涯**里还有一个同名项，那是 `CAREER_HIDDEN_ITEMS` 里**只存档、不计入统计**的列（登记表口径），跟这里的删除无关，**别一起删**。
  - ⚠️ 这里的「海外FB（全产品）」是**周报表里那一列**（一个数）；**日报侧（海外日报 → 客服生涯）2026-10 起已把 FB 拆成 `FB·梦幻` / `FB·月光` 两个字段、两项统计各自独立**，两个 tab 数据源不同，别互相套用。
  - ⚠️ 老表头里若还留着这一列，列名对不上就**整列忽略**（那几行的「总计」可能因此对不上 → 走下面的提示逻辑）。
- **解析**（`ovbizParse` + `ovbizSplitLine`）：**CSV 和 TSV 都吃**（含制表符按 TSV，否则按 CSV，支持 `"…"` 引号与 `""` 转义）；**表头按列名对齐、顺序随意**；比对前用 `careerNormHeader` 归一（去空白、全角括号→半角），并**去掉括号内容再匹配一次**（「海外SSO工单量（全产品）」和「海外SSO工单量」都认）。
  - ⚠️ **这份周报表头第一格写的是 `22` 而不是「日期」**，所以 `OVBIZ_COLUMNS['22'] = '@date'` 是必须的；日期复用 `careerParseDate`（`2026/1/1`、`2026-01-01`、Excel 序列号都行）；不带表头时按原列序（日期,人员,班次,10 项,总计,特殊问题）。
  - ⚠️ **懒加载**：`applyState()` 在初始化早期就会跑（那时本模块的 `const` 还在 TDZ），所以由 `ovbizEnsureLoaded()` 在首次用到时读一次**本机缓存**。**别把 `ovbizData = ovbizNormalize(ovbizLoadCache())` 塞回 `applyState`**（会 `ReferenceError: Cannot access 'OVBIZ_KEY' before initialization`，整个工作台初始化失败、冒烟直接红）。
- **合并规则**：key = `日期 + '|' + 人员` → 同一天同一个人**覆盖**、不同人保留（**同一天两个人同班是常态**，文件里 111 天都是两行）；**空白行自动跳过**（不计入「跳过」数）；「总计」与各项之和对不上时**提示一句并仍按各项之和入账**。
- **统计口径**（`ovbizStats`）：**先按天合计**（同日多人的项与总量相加，`names` 记当天都有谁）再算指标，跟客服生涯同一套公式 —— 累计 / 日均 / 中位数 / 最高单日+日期 / 最低单日 / 标准差+变异系数 / 最长连续+当前连续 / 记录区间+断档 / 近 7·30 记录日日均 / **μ+2σ 异常日**；另有**月度**（含逐项）、**周维度**（周一为起点，周环比 +「4 周前」同比代理）、**按人员**（记录天数/总量/日均/最高单日/占岗位比/结构条）、**逐项**（累计/占比/结构条 + Top3 集中度）、**每日明细**（日期/人员/总量/10 项/特殊问题，最新在上）。
- **图表**（2026-10 用户要求「海外业务也需要有详情的图表展示」）：
  - 岗位总览卡里的 **`#ovbizTrend`** 走势条：最近 30 个记录日的单日柱，**异常日涂红**（`.anomaly`）、备注命中 `OVBIZ_PEAK_RE`（`活动|版本|开服|更新|维护|上线|联动|新服`）的**涂橙**（`.peak`），图例跟客服生涯那张一样（`.career-legend`）。
  - 新增 **「🔎 详情图表」卡**（跟客服生涯的指标详情同构）：`#ovbizDetailItem`（全部工作量 + 10 项，`ovbizDetailOptions` 只建一次）+ `#ovbizDetailGrain`（按日 / 按月）→ `#ovbizDetailSummary` 5 张汇总卡（总量 / 日均 / 按日时中位数、按月时月均 / 最高 / 记录天数·月数）+ `#ovbizDetailChart` 柱状（按日只画最近 90 个记录日）+ `#ovbizDetailTable`（期间 / 合计 / 日均 / 占总量 + 合计行）。取值走 `ovbizDetailValue(day, sel)`（`all` = 当天总量，其余 = `day.items[key]`）。
  - ⚠️ 图表与表格都建立在**按天合计**后的 `s.days` 上（跟卡片口径一致）；某一期该项是 0 就跳过。
  - ⚠️ **`ovbizRender()` 末尾会调 `renderOvbizDetail()`**（导入 / 清空 / 切标签页都会一起刷新），两个下拉各自绑了 `change`。
  - ⚠️ 备注判橙用的是新加的 **`OVBIZ_PEAK_RE`**（客服生涯那个 `PEAK_RE` 是 `renderCareer` 里的局部 const，拿不到，别混用）。
- **📌 只导入新日期（增量导入，2026-10 用户要求）**：`ovbizImportNew()` —— 同样吃粘贴框里的整表，但**本机已经有那个日期的行就整段跳过**（不覆盖、不重复），提示写「增量导入 N 行（新增 M 天）· 跳过 K 行」；一天都没有新的时提示「没有新日期可导入（最新数据到 YYYY-MM-DD）」。状态行 `#ovbizSyncHint` 多一片「最新数据到 YYYY-MM-DD」（`ovbizLastDate()`）。
- **落盘/导出**：`📥 解析导入`（`ovbizImport`，**只写本机缓存 `ovbizSaveCache()`**）、`📊 导出CSV`（`ovbizCsvText`，带 BOM + 表头，导出的文件能再粘回来）、`🧹 清空本机数据`（`ovbizClearAll`，只清本机，confirm 文案已改成「只影响本机」）。报表抬头 `#ovbizReportSub` / `#ovbizReportMeta`；状态行 `#ovbizSyncHint`（文案：只存在这台设备的浏览器里 / 不上传服务端 / 换设备用导出CSV）。
- **真实数据对账**（用户给的这份周报，402 行原始数据）：解析出 **392 行 / 271 天**（10 行空白跳过），**1 行总计对不上**（2026/8/14 陈智锋，表里 92、各项之和 91）→ 提示并按 91 入账；**累计 40,685**、日均 150.1、中位数 143、最高单日 623@2026-04-11、异常 8 天（最高 2026-04-11 的 8.2σ）；三人 温泽鸿 156 天/17,444（42.9%）、陈智锋 152 天/17,436（42.9%）、姚宏杰 84 天/5,805（14.3%）；月度 9 个月、周 40 周。⚠️ 这是**删「邮件+SDK」之前**的数字（那一列原本全是 0，所以口径不变）。
- **测试**：`tools/smoke.cjs` 第 **8g** 节 **30 条**（乱序表头 + 同一天两行 → 3 行入账 / 2 天 / 单行 85+67 按各项之和 / 累计 277 / 最高单日 152 / 每日表带人员与备注 / 人员表 2 人 / **逐项 10 行合计 277 且不含「邮件+SDK」** / 月度 2 行 / 抬头 5 格 / **导入与清空全程一次请求都不发、服务端自始至终没有这份数据、同步按钮已删** / 状态行与汇总行都讲「只存在这台设备」/ 切标签页只重画 / 走势条 2 根且带「活动」的备注涂橙 / **详情图表：可选 11 个范围、默认全部 5 张汇总卡 277、柱 2 根、切按月 → 月均、切「监控禁言」→ 总量 31** / 重复导入覆盖不翻倍 / 总计对不上提示 / 清空 → 本机归零且不发请求）；`tools/verify.mjs` 另有 12 条静态断言（标签页、10 项、**没有「邮件+SDK」**、CSV+TSV+「22」表头、**只存本机**（断言里不存在 saveData / GET / 并集那一套）、**服务端 /api/data/overseasBizData 也拒绝（410）**、懒加载、按天合计+周+异常线、15 个容器、**详情图表实现**、走势条上色、按钮与刷新挂载）。

- **2026-12-18 修复（用户：海外业务统计错误，群维系没加上、数据对不上）**：① `OVBIZ_ITEMS` 恢复 `short`（之前把日报表单的 short 一起清掉时误删了海外统计项的 short，每日明细 / 月度表列名空白）；② `ovbizParse` 增加容错：表头是 10 项简化版、数据却是完整周报（多出 猫之城ios&B站评论回复 / 国内动物领主VIP / 邮件+SDK（猫旅馆物语）/ 塔防FB 4 列）时，按表头位置会把群维系 / 工单 / 监控整体错位（76 而不是 106）；现在数据列 ≥18 且比表头宽时，再按完整周报固定列序（`fullCols`）算一遍，哪个跟「总计」对得更齐用哪个（`realigned` 为 true 时提示里写明）。**已导入的旧错行要重新粘一次（覆盖导入）才会更正**，本机缓存里的旧 items 没法反推。
- **🔎 问题分析（2026-11 用户：「海外业务里增加问题分析的页，可以粘贴或者导入数据统计各渠道各个问题类型的量，趋势等」）**：海外业务分段从 3 段变 **4 段**（`01 总览` / `02 逐项明细` / `03 导入与导出` / `04 问题分析`，`data-seg="issue"`），卡片 `#ovbizIssueCard`（输入）/ `#ovbizIssueMatrixCard`（矩阵 + Top）/ `#ovbizIssueTrendCard`（趋势）。
  - **输入**：粘贴，或「📥 导入 CSV」（`#ovbizIssueFile`，`accept=".csv,.txt"`，`FileReader.readAsText`）—— 吃的是导出的《海外（梦幻消除战）SDK和邮件回复.csv》：`日期 / 来访地区 / 来访渠道 / 问题类型 / 问题类型（账号类型） / 工单号 / 玩家问题 / 回复内容 / 备注`，后面那一长串空列自动忽略。
  - ⚠️ **必须整段按 RFC4180 解析**（`ovbizIssueGrid`）：玩家问题 / 回复内容里有换行和引号，按行 `split(/
/)` 会把一条拆成好几行（实测 1.7 万条会多出上千条垃圾「渠道」）。分隔符按首行有没有 `\t` 定。
  - 口径：渠道为空记「(未填)」；「问题类型」空就用「问题类型（账号类型）」，都空记「(未填)」；日期认 `11月1日` / `2026-11-01` / `11-01` / `11/1`，**认不出的 8 条只计入总量和渠道/类型，不进趋势**（芯片里单出一片「无日期 N 条」）。
  - **时间范围（2026-11 用户：「统计增加可选定时间范围计算显示各项数据」）**：`全部` / `近 7 天` / `近 30 天` / `近 90 天` 四个按钮 + 自定义起止两个 `<select>`（选项就是数据里**真实出现过的日期**，所以没有年份的「11月1日」也能选）。
    - 「近 N 天」**以数据里最晚的那天为锚点**（不看今天）；过滤只改范围、**不重新解析**（`ovbizIssueRowsAll` 存全量，`ovbizIssueRefilter` 过滤后重算重画，`ovbizIssueAnalyze` 不变）。
    - 选择状态在 `ovbizIssueRange = { mode: "all"|"last7"|"last30"|"last90"|"custom", from, to }`；「近 N 天」的起止存成 `day:<天数>`（`ovbizIssueDayNum` 把 `0000-MM-DD` 当 2000 年算），自定义存原始日期 key。
    - 范围一变，**芯片 / 矩阵 / Top3 / 趋势全部跟着重算**，芯片里「共 N 条」「覆盖 X 天」和表格合计都是范围内口径；提示写「当前范围 11-2 ~ 11-3：共 3 条」。
    - ⚠️ **日期认不出的行（无日期）在「全部」里计入总量，一切范围就不计入**（`ovbizIssueInRange` 对 `null` 天数直接 false）。
    - 🧹 清空会把范围复位回「全部」并清掉两个下拉。
  - 产出：芯片（共 N 条 / 渠道 M 个 / 问题类型 K 类 / 覆盖 X 天 / 峰值日 / 地区数 / 无日期）+ **渠道 × 问题类型矩阵**（行渠道、列按总量降序最多 12 列，多出来的并成「(其他 N 类)」，行尾与表尾都有合计）+ **每渠道 Top3 问题类型**（带占比）+ **按天趋势**（日期倒序、总量 + 条形 + 每渠道分解）。
  - **💾 存本机（2026-11 用户：「问题分析导入会卡死，能不能弄成像其他数据一样的保存在本地」）**：导入 / 分析成功后写本机 `localStorage['ovbizIssueData']`，**字典编码**（`days` / `chs` / `tys` / `rgs` 四份字典 + 每行 `[日, 渠道, 类型, 地区]` 四元组），17.8k 行的整份 CSV 编码后约 300KB（原始 6.2MB），刷新后 `ovbizIssueRestore()` 自动读回来并直接出矩阵 / 趋势；🧹 清空会把本机那份一起删。⛔ 不进 `data.json`、不同步服务端（跟 `careerData` / `ovbizData` 一个规矩）。存不下（quota）时提示「存本机失败（数据太大 / 空间不够）」，但界面照常能用。
  - ⚠️ 卡片右上 `#ovbizIssueSource` 显示「文件名 · N 条 · 已存本机」，没数据时是「还没数据」。
  - 实测：6.2MB / 17817 条的整份 CSV，解析约 1s、统计 20ms（`ovbizIssueParse` + `ovbizIssueAnalyze`）；渠道分布 SDK / 邮件 / FB 三个主渠道。
  - **🔎 按问题类型 / 问题类型（账号类型）筛选（2026-11 用户：「增加对问题类型，问题类型（账号类型）的筛选分析」）**：
    - 筛选条（`stats-toolbar` 里的「筛选」那一行）两个下拉：`#ovbizIssueTypeSel`（问题类型）/ `#ovbizIssueAccSel`（问题类型（账号类型）），各自「全部」+ 数据里真实出现过的值；改任一个都走 `ovbizIssueOnFilter()` → `ovbizIssueRefilter()` 重算重画，提示写「筛选：问题类型 游戏问题 · 账号类型 游客，共 1 条」。
    - **两个维度分开存**：行模型 `{ day, channel, type, acc, region }` —— `type` 是「问题类型」（为空时才拿账号类型兜底，**口径没变**），`acc` 是原始「问题类型（账号类型）」（空记 `(未填)`）；`ovbizIssueMatch(r)` 同时按两个筛选过。
    - **账号类型分析卡**（`#ovbizIssueAccCard`，第 4 张卡）两张表：**账号类型分布** `#ovbizIssueAcc`（条数 / 占比 / 条形 / 主渠道）与 **问题类型 × 账号类型** `#ovbizIssueTypeAcc`（行 = 问题类型取前 20、列 = 账号类型取前 8，行尾 + 表尾合计）。芯片多一片「账号类型 N 类」。
    - **导出也带筛选**：`ovbizIssueExportPick` 同时按范围 + 两个筛选过滤，`pick.label` 追加「 · 问题类型 X · 账号类型 Y」、文件名追加 `_X_Y`（`ovbizIssueFilterKey`）；报表多了「账号类型分布 / 问题类型 × 账号类型」两节，结论里多一句账号类型占比；聚合 CSV 也多了这两块。
    - ⚠️ 本机存储跟着变：`ovbizIssueData` 升到 **v2**（多了 `acs` 字典、`idx` 变五元组），读 v1 老数据时账号类型按 `(未填)` 补，不会崩。
  - **🐢 不卡死（2026-11 用户：「问题分析导入会卡死」）**：两道口子一起改 ——
    - **大文件不进 textarea**：文件 > 200000 字符时只把文本放内存（`ovbizIssueRawText`），textarea 清空并在 placeholder 写「已导入 xxx.csv（6.2 MB）—— 不用再粘，点「🔎 分析」即可」。**6MB 文本塞进 textarea 本身就是几十秒卡死的元凶**，别再改回去。
    - **解析分片**：`ovbizIssueGridChunked(text, onProgress)` 每 256K 字符 `setTimeout(0)` 让出主线程，跨片保留 RFC4180 状态（引号 / 转义引号跨片也对），进度写到 `#ovbizIssueHint`（「解析中 42%（已读 1.2 万行）」）；`ovbizIssueParseAsync` = 分片扫描 + `ovbizIssueRowsFromGrid`（同步版 `ovbizIssueParse` 保留给其它调用）。
  - **📊 导出报表（2026-11 用户：「统计的导出是要计算好的数据图表，而不是单纯的罗列业务流水，参考网易腾讯等游戏公司的报表」）**：问题分析卡多了两个按钮 —— `#ovbizIssueExportBtn`（📊 导出报表）/ `#ovbizIssueExportCsvBtn`（📄 导出聚合CSV），统计卡（周报那块）多了 `#ovbizReportBtn`（📑 导出报表(HTML)）。
    - **问题分析报表 = `ovbizIssueReportHtml(st)`**（`ovbizReportCss` 自带一套打印友好的浅色排版 + `ovbizReportBars` 条形分布）：抬头 + 口径行（数据源 / 时间范围 / 生成时间）→ **7 张 KPI**（总条数 / 日均 / 覆盖天数 / 渠道数 / 问题类型数 / 地区数 / 峰值日）→ **关键结论**（`<ul>`，共 N 条覆盖 X 天、主渠道占比、主类型占比、主渠道 Top 问题）→ 问题类型分布 / 渠道分布（条数 + 占比 + 条形）→ **渠道 × 问题类型矩阵**（行合计 + 表尾合计）→ 每渠道 Top 问题 → 按天趋势（总量 + 条形 + 各渠道）→ 地区分布。**全是算好的聚合**，玩家问题原文一条都不带（尾注也写了这句）。
    - **聚合 CSV = `ovbizIssueExportCsv()`**：抬头（时间范围 / 总条数 / 覆盖天数 / 日均）+ 矩阵 + 按天趋势 + 每渠道 Top3，`\ufeff` BOM + CRLF，文件名 `海外问题分析_聚合.csv`。原来那种「把流水原样倒出来」的导出**没有加**（用户要的是报表）。
    - **周报报表 = `ovbizExportReport()`**：把页面上**已经算好**的 `#ovbizHeadline` / `#ovbizReportSub` / `#ovbizKpi` 与月度 / 周 / 人员 / 每日四张表 `outerHTML` 搬进同一套排版，文件名 `海外业务统计报表_YYYY-MM-DD.html`。
    - 下载统一走 `ovbizReportDownload(filename, html, say)`：`URL.createObjectURL` + `<a download>`，**jsdom 里直接提示「这个环境不支持下载」并返回 false**（`say` 决定提示回哪张卡的 hint，问题分析 / 统计卡各一片）；真浏览器里另给「已导出（HTML，可直接打开 / 打印成 PDF）」。
    - ⚠️ 报表里不能出现原文 / 不能把明细整表塞进去 —— 用户嫌「单纯罗列业务流水」，加内容前先想清楚是不是「算出来的」。
    - **⏳ 导出也能筛时间范围（2026-11 用户：「导出的也要支持可以筛选时间范围导出」）**：导出按钮旁边多了 `#ovbizIssueExportRange` 下拉 —— `follow` 跟随上面的筛选（默认）/ `all` 全部 / `last7`·`last30`·`last90` 近 N 天 / `custom` 自定义（取上面的两个起止下拉）。
      - 选完立刻在 `#ovbizIssueHint` 里报口径与条数（「导出范围：近 7 天（11-1 ~ 11-3），共 3 条（不影响上面的显示）」），**不动页面上的矩阵 / Top / 趋势**（`ovbizIssueExportPick` 每次重新 filter + `ovbizIssueAnalyze`，只给导出用）。
      - `ovbizIssueInRange(r, range)` / `ovbizIssueRangeLabel(range, withName)` 都支持传入范围（不传就用页面上的 `ovbizIssueRange`）；报表抬头与 CSV 第一行的「时间范围」用的是**导出范围**，文件名也带范围（`海外问题分析报表_近7天_10-28_11-3.html` / `海外问题分析_聚合_11-2_11-3.csv`，`ovbizIssueRangeKey`）。
      - ⚠️ 「近 N 天」的起止存的是 `day:<天数>`，显示时用 `ovbizIssueDateFromDay` 换回真实日期（以前页面上会直接显示 `20510` 这种天数，顺手修了）；🧹 清空会把导出范围复位回 `follow`。
      - ⚠️ 范围里一条都没有时导出**不瞎出空报表**，提示「「…」里没有数据，换个导出范围」。

  - **测试**：`tools/smoke.cjs` 第 **8z-3** 节 **41 条**（多了「04 问题分析」段 / 切过去只显示问题分析那四张卡 / 带**跨行引号字段**的 5 行样本 → 「认出 5 条（按表头对齐）」+ 芯片 5 条·3 渠道·3 类型·3 天 / 矩阵表头与 SDK 行合计 / 表尾合计 / Top3 表 / 趋势倒序 + 3 根条形 / 范围默认全部高亮 / 自定义下拉列出真实日期 / 近 7 天仍 5 条 / 自定义 11-2~11-3 → 3 条且趋势只剩 2 天、矩阵合计变 3 / 点回全部回到 5 条 / **三个导出入口都在、按钮文案对得上、无头环境只给「不支持下载」兜底** / **导出范围默认跟随筛选、选自定义 → 报「自定义（11-2 ~ 11-3）共 3 条」且页面仍是 5 条、选近 7 天/全部 → 报条数** / **换成带「问题类型（账号类型）」的 3 行样本 → 账号类型 2 类、两个下拉各 4/3 项、账号类型分布表（游客 2 条 · 主渠道 SDK）、问题类型 × 账号类型表头、筛问题类型 → 1 条、筛账号类型 → 2 条、两个叠加 → 1 条、导出提示带筛选口径** / 清空 / 空输入提示 / 0 请求）；`tools/verify.mjs` 有静态断言（段按钮、输入 / 文件 / 三张表 id、四个函数、绑定、**报表导出的章节与文件名**）。
## 📅 活动日历 —— **已删除**（2026-11 用户：「活动日历去掉」）

原来是侧边栏「梦幻消除站」组里的一个标签（`data-tab="calendar"` / `#tab-calendar`），把各家活动的排期（`CAL_KINDS` / `CAL_TABLE`，七日任务那一路复用 `SD_SCHEDULE`、厨王争霸按周生成）画成月历 + 「接下来 30 天」，纯展示、只在本机算。
2026-11 用户要求「活动日历去掉」，**整块已删**（标签 / 面板 / `CAL_*` / `cal*` 函数 / 绑定 / `.cal-*` CSS / 8z-4 那节冒烟 / 静态断言一起没了），`verify.mjs` 留了反向断言。

⚠️ **`SD_SCHEDULE` 没删**（七日任务抬头与「按排期分段」还要用），只是不再有月历去读它。

## 🔗 常用网址（`data-tab="links"` · 2026-11 新增）

用户：「增加新的标签页功能，常用网址」—— 侧边栏「常用工具」组里的 **常用网址**（`#tab-links`），一条网址 = **名称 / 网址 / 分组 / 备注**，用来收 GM 后台、工单后台、工作台线上地址这类天天要开的链接。

- **入口**：`data-tab="links"` → `#tab-links`；切到这个标签才 `linkLoad()`（不占首屏那 9 个请求）。
- **存哪儿**：`/api/data/quickLinks`（`saveData` / `loadData`，key 走服务端那套正则白名单，不用改 `server.js`）→ **同事之间共用一份**；`loadData` 还是老的「localStorage 优先、服务端兜底」，所以断网也能看上次那版。第一次用（服务端没存过）落 `QUICK_LINKS_DEFAULT` 四条：GM 玩家查询 / GM 订单查询 / 工作台（线上）/ 工作台（本机）。
- **能干的事**：➕ 添加（网址不写 `http(s)://` 会自动补 `https://`，补完再校验一遍）/ ✎ 改（点 ✎ 把那条回填到表单、按钮变「💾 保存修改」，`✖ 取消修改` 复位）/ 🗑 删 / 📋 复制网址（`safeCopy`）/ 搜索框（名称 + 网址 + 备注 + 分组一起搜）/ 分组芯片（`全部` + 每个分组，带条数）/ `恢复默认`（带 confirm）/ 点名称直接 `target="_blank" rel="noopener noreferrer"` 新标签打开。
- **抬头**：`#linksSub` 写「共 N 条 · M 个分组 · 存服务端，同事共用一份」，`#linksMeta` 三格（网址 / 分组 / 显示状态）。
- **样式**：`.links-form`（auto-fit 网格）+ `.link-row`（一行：名称 · 分组徽标 · 网址 · 备注 · 右侧 📋 ✎ 🗑）+ `.link-badge` + `.link-group-chip`（复用 `.stat-chip`）。
- **测试**：`tools/smoke.cjs` 第 **8x-9** 节 **16 条**（标签页能开 / 默认四条 / 抬头副标 / 添加变 5 条 / 网址自动补 https / POST `quickLinks` / 搜索过滤 / 分组芯片筛选与「全部」/ ✎ 回填 + 保存修改 / 🗑 删 / 恢复默认回 4 条 / 外链都是真实 http(s)）；`tools/verify.mjs` 有静态断言（DOM id 一整套 + `QUICK_LINKS_KEY` / `QUICK_LINKS_DEFAULT` / link* 函数 + `saveData`/`loadData` + 切标签 `linkLoad()` + `rel="noopener noreferrer"`）。

## 下午茶投票（跨设备 · ⚠️ 走服务端）

**「🧋 下午茶」标签页**（`data-tab="tea"` / `#tab-tea`，侧边栏在「海外业务统计」下面）—— 统计「今天点哪家奶茶」，**每台设备自己投一票、结果合在一起**，还能把**只投票的链接**发群里让手机直接点开投。

- ⚠️⚠️ **这是唯一一份「必须走服务端」的业务数据**（跟 `careerData` / `overseasBizData` 只存本机**相反**）：要的就是跨设备统计。别把它改成只存本机。
- **数据（服务端 `data.json`）**：
  - **`teaShops`** = `{ shops: [{ id, name }], updatedAt }` —— 预设店家（**用户明确说：只存店家、不做菜单/单品；后来又说「备注不用了」**，所以现在**只有店名**，界面上没有备注输入框/列）。谁都能增删改，带「复制店家 JSON / 粘贴导入」兜底（导入也吃 `["蜜雪冰城", …]` 这种纯店名数组）。
    - ⚠️⚠️ **店家永远不随投票一起清**（用户明确要求）：23:00 清的只是 `teaPoll_*`，`teaShops` 原样保留；「🧹 清空票」也只动当天那份投票。
    - 除了服务端那份，**本机另存一份备份 `localStorage['teaShopsCache']`**（`teaSaveShopsCache` / `teaLoadShopsCache`）：`teaLoadShops` 发现**服务端一家店家都没有**而本机备份还在时，**自动用备份恢复并推回服务端**（Render 重新部署会丢 `data.json`），提示「已用本机备份恢复 N 家」。⚠️ 只有「服务端空 + 备份非空」才恢复 —— 用户主动删光店家（保存时缓存也一起清空）不会被复活。
  - **`teaPoll_YYYYMMDD`** = `{ id, date:'YYYY-MM-DD', title, status:'open'|'closed', deadline:'HH:MM'|'', shopIds, shopNames:{id,name}, createdAt, updatedAt, closedAt, votes:{ voterId: { voterId, shopIds, at, updatedAt } } }` —— **一天一份**（key 里带日期）。⚠️ **投票里存 `shopNames` 名字快照**，所以以后改名/删店不影响历史票的显示（`teaShopName()` 找不到就回落到快照）。⚠️ `deadline` 是**北京时间的「HH:MM」**（前端 `type="time"` 输入，可空 = 不按时间截止、到 23:00 才结束）。
  - **本机（localStorage，不上服务端）**：`teaVoterId`（`v-xxxx`，**一台设备一票**，再投=覆盖自己那条）；`teaPollCache`（结果离线兜底展示）。⚠️ **不存投票人姓名**（用户要求「只看数量」）。
- **服务端两个端点**（`server.js`，都是新增的，没动 `/api/data` 的语义）：
  - `GET /api/vote/:key` → `{ value, expired, closed, closedReason }`，**顺手清理过期的**（删除 `data[key]`）；`closedReason` = `''`（还能投）/ `'manual'`（发起人手动截止）/ `'deadline'`（到截止时间了）。
  - `POST /api/vote/:key`（body `{ voterId, shopIds }`）→ **原子合并**：只写 `votes[voterId]` 那一条，返回合并后的整份。
    - ⚠️ **为什么不能让前端直接 POST `/api/data/teaPoll_…`**：两台设备同时提交时后写的会整份覆盖前一份 → **丢票**。`readData/writeData` 是同步的、Node 单线程，所以这个端点里读改写不会互相覆盖。
    - 校验：key 必须 `^teaPoll_\d{8}$`、`voterId` 必须 `^[A-Za-z0-9_-]{1,64}$`、`shopIds` 必须是数组（≤50、去重）；投票不存在 → 404、已截止/已到截止时间 → 409、已过期 → 410。
  - 发起 / 截止 / 清空 / 改店家仍是发起人**用普通 `/api/data/:key` 整份写**（`saveData`，低并发）。
- ⏰ **可设截止时间（用户要求：截止后只展示结果、不能继续投，直到 23:00 才清除）**：`poll.deadline` = **北京时间的 `'HH:MM'`**（前端 `type="time"` 输入，可空 = 不按时间截止）。
  - 判定函数：服务端 `voteClosedReason(poll)` / 前端 `teaClosedReason(poll)` —— `status==='closed'` → `'manual'`；`deadline` 合法且「北京时间当前 `HH:MM` ≥ deadline」→ `'deadline'`（`'HH:MM'` 的字典序就是时刻序，所以直接字符串比较）；格式不对的 deadline **当没设**（不误锁）。
  - 到点后：**服务端 409 拒写**（`closedReason:'deadline'`，错误文案带 `HH:MM 截止`），**数据一条不动**；前端把 **`#teaVoteOpenBox`（多选片 + 提交/撤销）整块收起来**，露出 `#teaVoteClosed` 的说明「🔒 已在 HH:MM 截止 —— 现在只能看下面的「📊 实时结果」…」，`#teaResultMeta` 也补一句「结果保留到 23:00」。**只投票页（`?vote=`）同样会收起**，手机上打开就是「只看结果」。
  - 发起时**填了已经过去的时间会被拦下**（提示「已经过了，换个晚点的时间或留空」），否则一发就是「已截止」。**把截止时间改回未到点就能继续投**（数据从没被删，`发起 / 更新` 按钮可以直接改 deadline）。
  - ⚠️ 别把「到点」写成删数据：**23:00 才由 `isVoteExpired` 惰性删除**，到点只是「只读」。
- ⚠️ **按天作废（用户要求：到当天 23 点就清除、不保留）**：`isVoteExpired(poll)` = 北京时间的 `poll.date` 那天过了 **23:00**（或日期早于今天）→ 真；GET/POST 命中时**把 `data[key]` 删掉**再返回 `expired`/410。「谁访问谁触发」的**惰性清理**（Render 免费实例会休眠，常驻定时器不可靠）。前端同一口径：`teaAfter23()` 提示「今天已过 23:00」，状态行也写明「当天 23:00 自动清除」。
- **页面**（现在只有两块 + 一个折叠的店家管理，用户说「界面有点乱」后收干净了）：
  1. **🧋 今天的下午茶**（主卡）：上面是 **我要投**（多选店家片 + 提交 / 撤销 / `#teaVoteHint`）→ 到点或手动截止就整块收起、换成 `#teaVoteClosed` 的说明；下面是虚线分隔的 **`#teaPollAdminBox`「发起 / 管理」**（勾今天开哪几家 → `teaStartPoll()` 写 `teaPoll_<今天>`；标题 + 截止时间 `#teaPollDeadline`（`type="time"`）；「🚀 发起 / 更新」「⏹️ 截止」「🧹 清空票」；分享行 `#teaPollShareInput` + 复制链接 / 复制分享文案）；末尾 `#teaPollStatus` 状态行写「进行中（15:30 截止，还有 42 分钟）」或「已在 15:30 截止（只展示结果）」。⚠️ **只投票页藏的是 `#teaPollAdminBox`（这一块），我要投那块照常留着**。
  2. **📊 实时结果**：只按店家统计票数 + 占比（分母是投票设备数）+ 结构条 + 「最热」标记；`teaResultText()` 可复制成纯文本贴群。**不显示谁投了什么**。
  3. **🍵 预设店家**（`<details class="card tea-shop-card" id="teaShopCard">`，**默认收起**，标题上带「（N 家）」）：表格（店家 / 操作；**没有备注列**）+ 店名输入框 + 「＋ 添加」+ 复制店家 JSON / 粘贴导入；编辑时把店名读进输入框，再点添加 = 原地更新（`teaShopEditId`）。店名重复不再有备注可区分，删店仍有 confirm。
- **分享链接 → 只投票页**：链接形如 `https://work-bad.onrender.com/?vote=teaPoll_20261002`（用 **query 参数**，不用给 server 加路由，`express.static` 直接托管）。
  - 启动最早期算 `TEA_VOTE_ONLY`（`URLSearchParams(location.search).get('vote')` 匹配 `^teaPoll_\d{8}$`）→ 给 `<html>` 打 **`data-vote-only="1"`**，CSS 把 `.tabs`（侧边栏）/`#teaShopCard`/`#teaPollAdminBox`/`#teaReportHead` 都 `display:none`，只留投票页（单列、大按钮，手机友好）。
  - 同时**跳过** `bootstrapData()` 那 9 个请求（`if (!TEA_VOTE_ONLY) (async function bootstrapData() { … })();`）—— 手机上打开更快；并把 `teaPollKey` 设成链接里那一天（不是「今天」）。
  - ⚠️ 只投票页里 `teaPollKey` 用链接里的 key，别的设备打开旧链接会拿到 `expired` → 页面显示「这次投票已经作废并清除了」。
- **测试**：`tools/smoke.cjs` 第 **8j** 节（**47 条**）：店家存服务端（**只有店名、不再写备注**）+ **店家管理是默认收起的 `<details>`、标题带家数** + **本机备份 `teaShopsCache`** + **服务端店家被清空时用备份自动恢复并推回去** + **投票被 23:00 清掉后店家原样还在** / 发起 today 的投票 + 名字快照与默认标题 / 分享链接格式 / 复制分享文案 / 第一次投票生成 voterId / **投票走 `/api/vote` 服务端合并** / 结果按店家计数且**不出现人名** / 另一台设备投票合并进同一份 / 改票覆盖不翻倍 / 撤销 / 复制结果 / 手动截止后 409 挡住 / 过期 GET 连数据删掉 / 状态行讲 23:00 清除；**截止时间 12 条**（`type=time` / 存进 `deadline` / 状态行写「HH:MM 截止」/ 过了的时间不让发起 / **到点后投票区收起 + 只留说明 + 数据还在 + 结果照常** / 到点后前端挡下不发请求 / 绕开前端直接 POST → 服务端 409 `closedReason:'deadline'` / 改回未到点又能投 / 手动截止也是「只能看结果」）；**另起一个 jsdom**（URL 带 `?vote=`）验 `data-vote-only` / 侧边栏与店家管理被藏 / **没发那 9 个启动请求** / 能选店能投 / 与自己 voterId 不同 / 两台设备统计在一起 / **到点后只投票页也收起投票区且点提交不发请求**。`tools/smoke-server.cjs` 另有 **23 条**（合并语义、改票、非法 voterId/shopIds/key、404/409/410、**过期投票被真的从 data.json 删掉**、当天 23:00 前不误删、**deadline 到点前后各一遍 + `closed/closedReason` + 格式不对的 deadline 忽略**）。`tools/verify.mjs` 3g 有 15 条静态断言（含「备注整段拿掉 + 店家折叠 + 本机备份/自动恢复」两条）。
  - ⚠️ 冒烟里的 fetch mock（`makeFetchMock(store, log)`）**照着真服务端实现了 `/api/vote` 的合并与过期清理**，两个 jsdom 共用同一个 `serverData` 来模拟「两台设备连同一个服务端」—— 改服务端语义时这里要一起改。

## 🎊 吉运节节高 → 话术（`#teaInfoCard` · 反推 GM 玩家页，2026-10）

⚠️⚠️ **这里的「下午茶」是游戏内活动「吉运节节高」在 GM 后台的显示名，跟「🧋 下午茶投票」那一页毫无关系**（用户明确纠正过：「这个下午茶和原来的下午茶投票不是一个东西」）。所以这块**挂在「话术生成」页的第三段**（`.seg-bar[data-for="tab-gen"]` 的 `03 吉运节节高（下午茶）`，`#genTeaInfoPane` + `data-seg-card="teainfo"`，紧跟在 `02 七日任务进度` 后面），**不在 `#tab-tea` 里**（`verify.mjs` 3g-2 有反向断言：下午茶投票那一段里不该出现 `teaInfoCard` / 「吉运节节高」）。

用户给的 GM 玩家页快照（`Summer.html`）里，「礼品」下拉下有一个 **`gift/afternoonTeaInfo/<playerId>`「下午茶信息展示」** 页，正文就是一块 **「玩家下午茶信息」**（游戏内活动名是 **「吉运节节高」**，来源映射里对应 `245 下午茶礼包购买` / `246 下午茶礼包免费领取`）。用户要求：**照着这块反推，加一个话术生成功能**。

- **GM 那块长什么样**（原样摘下来，别臆造字段）：
  - 抬头 `玩家下午茶信息（固定 6 层，绿色奖励表示已抽取）`；Redis 里没有进度时会多一句 `Redis 中没有该玩家的下午茶抽取进度，以下仅展示反查到的 6 层奖励配置。`
  - 摘要表 4 组：**下午茶档位** `configId=15 / groupId=3803`（最近一条下午茶触发记录）· **当前层**（数字或 `-`）· **是否有抽奖次数** `是（2 次）` / `否（0 次）` · **大奖** `已抽取` / `未抽取`。
  - 6 个层块（DOM 顺序是 **第 6 → 第 1 层**）：`第 N 层` + 状态（`未解锁` / `已解锁`）+ `商品 380306 / 价格 0 / 已抽 0/1` + 若干奖励盒：`<strong>名字</strong> × 数量` + `ID xxx / 奖励位 n`（可能带 `升层奖励`），**已抽取的盒子挂 `.is-drawn`（绿色）**。
- **界面**：卡 `#teaInfoCard`「🎊 吉运节节高 → 话术」——粘贴框 `#teaInfoInput` + 「🔍 解析并生成话术」`#teaInfoParseBtn` / 「📋 复制话术」`#teaInfoCopyBtn` / 「🧹 清空」`#teaInfoClearBtn` + 提示 `#teaInfoHint` + 汇总芯片 `#teaInfoSummary` + 分层展示 `#teaLayerBox` + 话术框 `#teaInfoOut`（只读）。整块包在 `#genTeaInfoPane`（`data-seg-card="teainfo"`）里，靠分段条切；**只投票页不用管它**（它根本不在那页）。
- **解析**（`teaInfoPrep` / `teaInfoParse` / `teaInfoLabel`，`public/index.html` 里的 `TEA_INFO_MAX = 200000`）：
  - **纯文本、网页源码都能贴**：源码里先把 `.afternoon-tea-reward.is-drawn` 的盒子标成「已抽取」再剥标签（`teaInfoPrep`），所以「哪些奖励已经抽到」认得出来。
  - 归一化后压成一行，按 `第 N 层` 切开（`src.split(/第\s*(\d+)\s*层/)`，**层号排序成 1→6**）；每层用 `商品 x / 价格 y / 已抽 a/b` 与 **`× 数量 ID id / 奖励位 n [已抽取][升层奖励]`** 抓奖励（奖励名 = 上一段尾巴，剥掉「未解锁/已解锁」「商品…」前缀）。
  - ⚠️ **源码版的「已抽取」标在整条奖励盒后面**（在下一个奖励名前面）→ 解析时把它算回**上一条**（`trailDrawn`），否则「已抽到」会整体错位一条。
  - 奖励名：GM 页有时只写 `道具 2000029`，`teaInfoLabel()` 会拿 `itemNameMap[id]` 换成真名（认识就换，不认识照原样）；**`2000049` 用户指定先写作「随机奖励宝箱」**（`TEA_ITEM_ALIAS`，加进物品名表后可以删这条别名）。
- **话术**（`teaInfoScript`）—— **用户给的模板，别自己改句式**：
  ```
  【下午茶 · 吉运节节高】
  核实该活动目前您共获得了 X 次抽奖次数，已使用了 X 次抽奖。
  抽到了第 X 层的…，第 X 层还未解锁 / 已获得第 6 层的最终大奖。
  ```
  - **次数怎么来**（`teaInfoUsage`）：**已使用 = 各层「已抽 a」加起来**；**剩余 = GM 的「是否有抽奖次数 N 次」**；**共获得 = 已使用 + 剩余**（GM 没显示剩余时才退回「当前层及以前各层上限之和」兜底）。面板上那一片芯片也写「抽奖 已用 X / 共 Y 次（剩 Z）」。
  - 「抽到了第 X 层的…」= **本层已经抽到的奖励**（按 `.is-drawn` 列，`名字 ×数量` 用顿号连）；**本层还没抽到就退成「（目前已抽到：…）」**（全文已抽到的），一条都没有就写「（本层还没抽到奖励）」。
  - 结尾二选一：**大奖已抽取**（GM 的「大奖 = 已抽取」）→ `，已获得第 <最大层> 层的最终大奖。`；否则 → `，第 <下一个未解锁层> 层还未解锁。`（后面没有层了就写「本层奖励还能继续抽」）。
  - ⚠️ **不写价格**（内部价，`价格` 只在解析时读、面板和话术都不展示）；**奖励数量一律按粘进来的数据走**，不同玩家可能不一样，别写死。
  - ⚠️ **`当前层 = -` 或 Redis 里没进度时走另一条分支**：`这边没查到您有下午茶（吉运节节高）的抽取记录～` + `麻烦发一下角色ID + 区服（有截图更好）…`，**别瞎报层数**。
- **只在本机**：纯前端解析，**不写 `/api/data`、也不改 `teaShops` / `teaPoll_*`**（跟别的粘贴解析一个规矩）；页面上不持久化，清空就没了。
- **测试**：`tools/smoke.cjs` 第 **8y** 节 **14 条**（第三段按钮在、切过去只有这段亮 / **下午茶投票页里没有这块** / 卡片与按钮齐全 / 粘一整块认出档位·当前层·次数·大奖·层数 / 当前层那格高亮 / 升层奖励单独标 / **道具代码按映射换人话（2000049 → 随机奖励宝箱）+ 数量照数据走** / **话术就是用户模板那两句、且不含价格** / 纯文本里的「已抽取」标灰并写进「抽到了第 X 层的…」 / **大奖已抽取 → 换成「已获得最终大奖」** / **贴源码认 is-drawn 不串到下一条** / 没进度时改「没查到记录」/ 空输入只提示 / 清空全清 / 全程 0 请求）；`tools/verify.mjs` 3g-2（6 条）+ 3l（分段条现在三段）有静态断言。

## 🃏 集卡分析（`data-tab="card"` · 集卡话术 + 集卡日志 + 卡组收藏）

页面原来只有「上传集卡 CSV → 出话术」；2026-10 加过「抽卡详情（几抽出新卡）/ 我要烟牌」与「卡组收藏」。
**2026-11-26 用户：「把抽卡详情去掉，看看能不能加个识别粘贴的集卡日志生成话术的」** → 抽卡详情 + 我要烟牌整块删掉（DOM / JS / CSS / 断言全清，`verify` 有反向断言），换成**集卡日志**：粘 GM「集卡日志」的开卡包记录 → 出一样的话术。

- **数据模型（集卡 CSV 那条路没变）**：集卡 CSV 一行 = 开一次卡包 = **1 抽**；必填列 `卡包ID / 卡包星级 / after / 创建时间`（`parseCSVEnhanced`），**可选列「来源」**（表头叫 `来源` / `来源ID` / `来源id` / `来源 ID` / `opFrom` / `from` / `source` 都认，值可以是来源 id 也可以是名字）。`after` 是 `{卡id: 1|0}`，`1` = 这一抽是该卡的**新卡**；`卡包星级` 是等长的星级码数组（`1–5` 普通星、`23–25` 霞光 3/4/5 星、`32–35` 幻狐 2–5 星）。
  - ⚠️ **来源=「集卡活动-结算」（来源 id `252`，以及 `251` 幻狐牌集结算这类同族）→ 话术写「上一期卡包已过期」**：`cardIsSettledRecord(record)` 两条路认（直接是 id `252` / `251`，或来源名里同时含「集卡活动」和「结算」），`generateCardExpiredSentence` 出 **`在2026/12/20 10:00:00，上一期卡包已过期`**；`processCardCsv` 里**先判结算、再判兑换**。抬头下面 `#cardSkipHint` 写「N 条来源是「集卡活动-结算」…」。
  - ⚠️ **一次开包 > 10 张 = 「兑换重复卡牌」**：`CARD_EXCHANGE_MAX_CARDS = 10` + `cardIsExchangeRecord(record)`（按 `after` 里的卡数判断）。集卡话术那条只写 **`在2026/11/01 10:30:00，兑换重复点数 61 点`**（`generateCardExchangeSentence`：点数 = 每张按星级折算之和，跟 `CARD_DUPE_POINTS`（1–5 星 = 1–5 点/张）同一套；一个星级码都没有时退回「兑换重复卡牌 N 张」，不瞎编点数）；**卡组收藏**里 `cardCsvIndex()` 跳过它（不算获得、时间不覆盖），芯片多一片「兑换记录 N 条」。
  - ⚠️ **未知卡包 + 只开 1 张 = 使用了无相牌**：`cardPackNameOf(packId, cards)` 查不到卡包名时，`cards === 1` 返回「无相牌」、否则「未知卡包」；话术写「使用了无相牌获得1张卡牌，为…」；`cardIsWuxiangRecord(record)` 留作判断入口。
- **页内三段**（`#tab-card` 顶部 `.seg-bar[data-for="tab-card"]`）：`01 集卡话术`（`data-seg-card="speech"`）/ `02 集卡日志`（`log`，`#cardLogCard`）/ `03 卡组收藏`（`group`），`statsSetSeg('tab-card', 'speech')` 初始化。⚠️ **上传 CSV + 星级筛选不分段**（没有 `data-seg-card`），三段共用。切换靠既有的 `.seg-btn` + `[data-seg-card].seg-on`，别写 `display` 内联样式。
- **🆕 集卡日志（2026-11-26，`cardLogRecords` / `cardLogRecordOf` / `cardLogSentenceOf` / `cardLogRender` / `cardLogClear`）**：
  - **输入形态**：GM「集卡日志」里「集卡活动-开卡包」的记录 —— **一行一格（一列一列粘）和一行一整条（全 tab 分隔）都认**。一条记录长这样：
    ```
    66669147	90015	157	2010105 x 1        ← UUID / 活动排期 / 卡包ID / 第 1 张卡
    2010308 x 1
    2011302 x 1 new                     ← 带 new = 新卡
    2011404 x 1
    1 / 2 / 3 / 4                       ← 每张卡的星级码（按卡序）
    2010105 x 20 … / 2010105 x 21 …      ← 每张卡的「获得前 / 获得后」张数
    集卡活动-开卡包	2026-11-26 22:24:53
    ```
  - **切块**：`CARD_LOG_DT_RE`（`YYYY-MM-DD HH:mm[:ss]`）**按时间切记录**；**来源 = 紧挨时间前面那一格**（纯数字 / `{"group":…}` JSON 除外）—— 2026-12 起不再靠关键词表（`CARD_LOG_SRC_RE` 已换成 `CARD_LOG_SRC_GENERIC_RE`，只用来判断「是不是通用来源」），别塞进奖励 token。
  - **逐格**：`CARD_LOG_CARD_RE`（`^\d{6,}\s*[x×✕]\s*\d+(\s*new)?$`）认卡；长度 ≥6 的纯数字 = UUID，`^9\d{4,5}$` = 活动排期（90002–90015，别当卡包/张数），≤3 位 = 卡包ID（**哨兵是 `packId === null`，不是 `!packId`** —— GM 里「卡牌必得礼包」那条的卡包ID 就写成 `0`，用 `!packId` 会把后面的星级码 `4` 吞成卡包ID，星级就变「星级未知」），`{"group":[…]}` 这类 JSON 跳过，**其余纯数字 = 星级码（按卡序对齐）**。
  - ⚠️⚠️ **同一张卡第二次出现 = 「获得前 / 获得后」张数，不是又抽到一张**（`pairNums[id] || cards.some(…)`）：不这么判的话一包 4 张会被算成 12 张，话术直接写成「兑换重复卡牌 12 张」。新卡判定：日志里带 `new`，或 **`获得后 === 1`**，或 **`获得前 0 → 获得后 > 1`**。
  - **话术**（跟 CSV 那条一个口径）：`在2026/11/26 22:24:53，开启【4星百戏锦囊】获得4张卡牌，分别为01组第05张（1星，重复），03组第08张（2星，重复），13组第02张（3星，新卡），14组第04张（4星，重复）`；卡数 > `CARD_EXCHANGE_MAX_CARDS` → 走兑换那条（「兑换重复点数 N 点」/「兑换重复卡牌 N 张」）；卡包名走 `cardLogPackNameOf(rec)`：`PACK_NAME_MAP[卡包ID]` 优先 → 认不出时用「来源」那格（「卡牌必得礼包」就直接当卡包名，写 `开启【卡牌必得礼包】`），`集卡活动-开卡包 / 结算 / 兑换 / 签到` 这类通用来源不当名 → 兜底「卡包ID 认不出 + 只有 1 张 = 使用了无相牌」、多张 = 未知卡包。
  - **UI**：`#cardLogInput` + `#cardLogParseBtn`（🔍 解析并生成话术）/ `#cardLogCopyBtn`（📋 复制全部 → `safeCopy`）/ `#cardLogClearBtn`；`#cardLogHint` 写「认了 N 条开卡记录 · M 张卡（其中新卡 K 张）」；`#cardLogPreview` 用 `<mark class="hl-new">` 把「NN组第MM张（…，新卡）」整段高亮；`#cardLogArea` 是复制源（多条之间空行）。**认不出来时只提示、不出话术**。
  - ⚠️ 集卡日志**不看本期时间窗**（跟集卡话术一样，粘什么出什么）。
- **本期卡牌活动的时间窗（内置）**：`CARD_SEASON_START_MS = new Date(2026, 11, 9, 11, 0, 0, 0).getTime()`（**2026-12-09 11:00**，2026-12-12 按新一期排期 `90016` 换期）+ `CARD_SEASON_DAYS = 40` → **2027-01-18 11:00**，窗口 `[开始, 结束)`；`cardInSeason(record)` / `cardSeasonText()` / `cardSeasonShort()`。
  - **只影响卡组收藏**：`currentCardRecords = allRecords.filter(cardInSeason)`，`cardOutSeasonCount` 只给卡组收藏用；**集卡话术 / 集卡日志走 `allRecords`**（用户明确要求话术不受时间规则影响）。
  - 展示：上传框上方 `#cardSeasonHint`（「本期卡牌活动：… · 卡组收藏只算这一期（往期不混算），集卡话术 / 集卡日志不受时间规则影响」）；卡组收藏芯片开头写「本期 12-09 11:00 → 01-18 11:00」，有往期排除时再加「已排除往期 N 条」。
  - ⚠️ 换期只改这两个常量；**别把窗口判断挪进 `cardCsvIndex`**（入口过滤一次就够）。
- **星级标签统一走 `cardStarLabel(code)`**（1–5 普通 / 23–25 霞光 / 32–35 幻狐），集卡话术、集卡日志、卡组收藏共用同一套写法。
- **🗂️ 卡组收藏**：
  - **卡组数据内置**：`CARD_GROUP_DATA` = **15 组（20101–20115）× 每组 9 张**，不用粘；`cardGroupCardsOf()` 取值顺序 = 粘贴数据 > 内置 > 按「组号 + 01…09」推；`cardGroupOfId` 反推。
  - **粘贴框 `#cardGroupInput` + 「🔍 解析并展示」/「🧹 清空」**：只粘「未收集的卡组信息」`{"20101":["2010108"]}` 就够；把「卡组数据」一起粘也认。`cardJsonBlobs()` 按花括号配对切块，前面带中文标题也认。
  - ⚠️ **两个 JSON 靠「整段语义」区分**：每组数组都是整组 9 张 → 卡组数据；有一组是零散几张 → 整段当未收集表（`allFull` 判定）。
  - **收集情况以集卡 CSV 为准**：出现过 = 已获得，时间取最近一次，星级取该次 `after` 里对应的星级码；CSV 里没有的，粘了未收集表 → 不在表里 = 已获得（没时间就不写时间）；没粘未收集表时判断不了（`canJudge`）。
  - **冲突**（CSV 有、未收集表也有）→ 以 CSV 为准，芯片写「CSV 与未收集表冲突 N 张」。
  - **组数 = 内置 15 组 ∪ 粘进来的组 ∪ CSV 里出现过的组**；**版式**：`.card-groups` 严格每行 3 组，点一格在下面展开 9 张（`aria-expanded`，再点收起），已收集 `.card-cell.is-on`（实线黄边 + `MM-DD HH:mm`），未收集灰虚线 + 「未收集」。
  - **重复获得**：`dup = count - 1` → 卡格上 `.cc-dup` 写「重复 N」，芯片汇总「重复获得 N 张」，`title` 写「共获得 X 次，重复 Y 张」。
  - ⚠️ `.card-group-btn` 用 `!important` 盖掉全局按钮样式 —— 别删。
- **只在本机**：三块都只读内存（CSV 解析结果 / 粘贴文本），**不写 localStorage、不请求服务端**，刷新后要重新上传 / 重粘。
- **测试**：`tools/smoke.cjs` 第 **8b-2** 节 **43 条** —— 三段按钮与切换（log 那一段点过去只有它亮）/ **`#cardPityCard`、`#cardOddsCards`、页面上「抽卡详情 / 我要烟牌」字样都不在了（反向断言）** / **集卡日志：用户那条真日志 → 「开启【4星百戏锦囊】获得4张卡牌…」，星级码按卡序（1/2/3/4 星），带 new 那张写「新卡」、其余「重复」；「获得前 20 → 后 21」不被当新卡；提示写「1 条 · 4 张卡（新卡 1 张）」；预览 `<mark class="hl-new">`** / **同一批数据一行一整条（全 tab）照样认** / **卡包ID = 0 的「卡牌必得礼包」→ 按礼包名出话术、星级码 4 不丢（不再是无相牌 / 星级未知）· 通用来源 + 1 张仍旧走无相牌兜底** / **两条记录 → 两句** / **一次 11 张（没星级码）→ 「兑换重复卡牌 11 张」** / **乱写只提示、清空全清** / 集卡话术 6 条（含兑换那条「兑换重复点数 61 点」）/ 卡组收藏 15 组 · 4/9 · 展开 9 张 · 未收集 · 重复 1 · 兑换记录不覆盖时间 · 再点收起 / 粘未收集表 · 冲突 1 张 / 并集 18 组 · 8/9 与 0/9 / 清空 / 无相牌 / 本期时间窗 · 话术 5 条 · 卡组收藏「已排除往期 3 条」 / 来源 252 → 「上一期卡包已过期」 / 全程 0 请求；`tools/verify.mjs` 另有 **20 条**静态断言（集卡日志的 DOM / 四个解析函数 / 卡牌正则与「同一张卡第二次出现当张数」/ 排期 ID 不当卡包 / 星级码取卡序 / 新卡两条判定 / 解析·复制·清空都接好 + 预览高亮 / `cardStarLabel` 共用 / 内置卡组 15 组 / 两个 JSON 的整段判定 / 每行 3 个的 CSS + **`.pity-chart` 已删** / 三段 `speech,log,group` + **`pity` 与「我要烟牌」反向断言** / 兑换 10 张分界 / 结算来源 / 重复获得 / 无相牌 / 本期时间窗）。


用户 2026-10：「删掉游戏数据功能，仅保留棋盘镜像」——原来「游戏数据」页里的 **资源核对 / 资源流水对账 / 操作记录 / 判定芯片 / 思维导图 / 结论横幅 / 对账表** 全部删掉，页面只剩棋盘镜像；**侧边栏标签也改成「棋盘镜像」**（仍在「梦幻消除站」组、不带图标）。

- **删掉的东西（别再加回来，`verify` 3g-3 有反向断言）**：`#mergeInput/#mergeParseBtn/#mergeSummary/#gdItemInput/#gdItemTime/#gdItemVerdict/#gdItemOut/#gdItemMap/#gdFlowBox/#gdFlowTable/#gdBanner/#gdBars/#gdLegend/#gdRecon/#gdOpInput/#gdResTable`；JS 侧 `mergeParse / mergeRender / mergeJson / mergeTsText / mergeDailyUsage / mergeItemScript / mergeItemMap* / mergeItemConclusion / mergeSelfCheckLines / mergeItemVerdict / mergeConsumeHits / mergeOp* / gdFlow* / gdRecon* / gdVerdict* / gdJsonOf / gdDetectKind / gdRoute / gdAutoFrom / gdAutoTimer / gdCsvToTabs / mergeRenderDiff`；页内 `.seg-bar[data-for="tab-gamedata"]` 与整段 `data-seg-card` 也不再需要（棋盘镜像现在是这一页唯一内容）。
- **连带删掉的联动**：「智能解析 / CSV 上传」解析完把流水同步给游戏数据的那一段也去掉了（`smartParseAndFill` / `processFlowCsv` 里已无 `gdFlowImport`）。
- **抬头**：`.crh-kicker` = `BOARD MIRROR / 棋盘镜像`，`#boardReportSub` / `#boardReportMeta` 由 `boardRender` 填。
- **自动解析**：只保留 `#boardInput` 的 400ms 去抖自动解析（粘完不用点按钮）。
- **测试**：`tools/smoke.cjs` 第 **8z** 节 **32 条**（是「梦幻消除站」组子项 / 标签就是「棋盘镜像」/ 页内 0 个 seg-btn 且没有 mergeInput、gdItemInput、gdFlowBox、gdBanner / 三块默认收起 / 解析出主棋盘·棋子·背包·仓库 / 主棋盘 3×2 画 6 格 / 其它棋盘 / 临时背包与仓库列表 / **stackData 四个栈 + backpack 数量 0 的空位** / 输名字·输 id·查不到 / 坏 JSON 只提示 / 清空 / 0 请求）；`tools/verify.mjs` 3g-3 另有 **12 条**静态断言（DOM 与绑定、抬头、解析函数、主棋盘、三处数量、**背包认 stackData**、三段式话术、只在本机 + **4 条反向断言**：资源核对的 DOM / 分段条 / JS / 流水联动都删干净了）。

## 🧩 棋盘镜像（`#tab-gamedata` 唯一内容 · 粘 GM 镜像 JSON，2026-10）

用户要求：「增加一个棋盘镜像功能，可以粘贴棋盘镜像数据生成类似展示主棋盘，背包，仓库的页面，还可以输入道具名称或者 id，来生成有几个 xx 在棋盘上，几个 xx 在临时背包，几个 xx 在仓库这样的确认道具棋子的状态的话术」。

- **位置**：侧边栏「梦幻消除站」组里的 **「棋盘镜像」** 子项（`data-tab="gamedata"`，`tab-btn-sub`，在 `话术生成` / `集卡分析` 后面，**不带图标**）。2026-10 用户要求「删掉游戏数据功能，仅保留棋盘镜像」后，**它就是这一页唯一的内容**：没有分段条、没有 `data-seg-card`。**跟「下午茶投票」「吉运节节高」都无关**。
- **五块**（id 都别改）：
  1. `#boardInput` 粘贴框 + `#boardParseBtn`（🔍 解析并展示）/ `#boardClearBtn`（🧹 清空）+ 提示 `#boardHint` + 汇总芯片 `#boardSummary`。
  2. `#boardMainCard`：主棋盘 `#boardMainGrid`（`.board-grid`，`--bw` 控制列数）+ 其它棋盘 `#boardOtherGrids`。
  3. `#boardBagCard`：**背包 `#boardStackList`**（`stackData` 四个有序栈，`#boardBagSub` 写「棋子栈 1 项」这种副标）→ 临时背包 `#boardBagList` + 仓库 `#boardWareList`（`.board-chip` 一片一个，栈分组用 `.board-stack` / `.board-stack-title`）。
  4. `#boardAskCard`：`#boardAskInput`（道具名或 id）+ `#boardAskBtn` / `#boardAskCopyBtn` + `#boardAskHint` + 话术框 `#boardAskOut`（回车也能查）。
  5. 抬头：`.crh-kicker` 写 `BOARD MIRROR / 棋盘镜像`，`#boardReportSub` / `#boardReportMeta` 由 `boardRender` 填。
- **⑤ 最近一次操作 / 在跑订单（2026-11 用户：「其他的功能呢」）**：`lastInstruction` / `orderData` 以前**只解析不展示**（死字段），现在镜像页多一块 `#boardExtraCard`（`#boardExtraBox`）：
  - 字段名换中文（`BOARD_FIELD_LABELS`：opId 指令ID / **op 操作码** / opFrom 来源 / chessboardId·**cbId** 棋盘 / cellId 格子 / **bCellIdx 起点格 / aCellIdx 落点格 / uid 玩家UID** / eventUUID 事件UUID / pieceId 棋子 / orderId 订单ID / orderType 订单类型 / refreshAt 刷新时间 …），认不出的键原样显示；
  - `opFrom` 走 `resolveSource()` 换成来源名（如 13 → 完成订单）；`pieceId` / `goodsId` 走 `boardNameOf()` 换成道具名；秒级 / 毫秒级时间戳都转成 `YYYY-MM-DD HH:mm:ss`；
  - 每块都带 `<details>`「看原始 JSON」（`pre.thl-detail`，最高 240px），字段认不全时还能看原文；
  - **多一块「🎯 当前活动棋盘」**（`activityChessBoardData`，只挑标量字段：排期ID / 活动类型（走 `activityTypeMap` 换名字）/ 棋盘）；全是嵌套对象就当没有（`boardScalarObj`），免得冒出一块「没有可读字段」；
  - 三块都没有时整块收起（`boardExtraOn(model)` = lastInstruction / orderData / 有标量的 activityChessBoardData 任一存在）。
  - ⚠️ 为什么要它：客服排查时最常见的问题是「玩家的道具是不是被订单吃掉 / 被合成消耗了」，订单与最近一次操作就是答案。
  - **⚠️ 2026-11 用户：「镜像无法正确识别背包等数据」→ 现在四种写法都认（`boardEntryList` / `boardNumOf` / `boardIdOf` / `boardPickList`）**：
    - **map**（`{"3000004": 3}`）、**对象数组**（`[{goodsId: 3000004, num: 5}]`，认 `goodsId/goodsID/goods_id/goods/id/itemCodeStr/itemCode/pieceId/propId` 和 `num/count/n/nums/quantity/amount/value/inventory/pieceNum`）、**id 数组**（每个算 1 个）、**`[id, n]` 二元组**；多包一层 `{"分组": {"10101": 3}}` 也拆得开。
    - **临时背包**：`backpack` / `backpackData` / `backpackList` / `backpackItems` / `tempBackpack` / `tempBackpackData` 都试，`backpackGoodsIds`（或 `backpack.goodsIds`）兜底 —— 以前**只认 `backpack` 是 map**，其它写法一律 0 项，所以用户看到「临时背包是空的」。
    - **⚠️ 2026-11 用户贴了真实镜像 JSON：「背包还是没有正确识别」→ 背包真正的内容在 `stackData` 的四个有序栈里**（`BOARD_STACK_LABELS`：`cardStack` 卡包栈 / `pieceStack` 棋子栈 / `activityStack` 活动棋子栈 / `chessMapStack` 地图棋子栈），而 `backpack` 往往只有空位（`{"3000004":0,"":0}`）。现在的口径：
      - 四个栈都读，每个条目算 1 个、**同 id 合并成 ×N**（`activityStack:[50801,50801]` → 一片 ×2）；空栈不出空分组。
      - **`backpack` 里数量 0 的只当「空位」**（进 `model.bagZero`，汇总条写「backpack 空位 N 个」，背包列表写「临时背包是空的（backpack 里 N 个位置数量为 0）」），**不再用 `(x.n || 1)` 把 0 当成 1 件**；`backpackGoodsIds` 兜底也要跳过这些明确写 0 的 id（`bagZeroIds`）。
      - 栈里的东西算「背包」（`inBackpack`），所以「查道具在哪」那句「临时背包有 N 个」把栈里的一起算。
    - **仓库**：`warehouseData` / `warehouse` 里依次找 `pieceDataList` / `pieces` / `pieceList` / `list` / `items`（活动仓库同理，`activityChessBoardData.warehouse.*` 或 `activityChessBoardData.pieces`）；仓库条目带 `num` 时按数量算件数，渲染显示 `×N`。
    - **货币**：`currencies` / `currency` / `currencyData` / `money` 都认；**根是数组 / `{data:{…}}` 也拆**（取第一个对象 / `.data`）。
    - 计数口径：棋盘每格 1 个、仓库按 `n`（默认 1）、背包按 `n`（默认 1）；`empty` 判定把「只有货币」也算有数据。
- **数据来源**（GM 玩家页镜像 JSON，原样贴；前面带「镜像数据：」之类的文字也认 —— `boardJsonText()` 取第一个 `{` 到最后一个 `}`）：
  - `chessboardDataList[]`：每块 `{ chessboardId, cellNumW, cellNumH, cellTotalNum, expirationTime, cells[] }`；`cells[].pieceData` = 棋子（`pieceType` / `goodsId` / `itemCodeStr` / `inventory` / `capacity` / `spawnList` / `others.uniqueId`）。**主棋盘 = `chessboardId === 1`**，没有就取第一块；其余当「其它棋盘」（活动棋盘 9 之类）。
  - `warehouseData.pieceDataList[]` = 仓库棋子；`activityChessBoardData.warehouse.pieces[]` = 活动仓库（有就一起算仓库）。
  - `stackData`（`{ cardStack: [...], pieceStack: [...], activityStack: [...], chessMapStack: [...] }`）= **背包的有序栈**（元素是 id 数字或 `{goodsId, num}` 都认）；`backpack`（`{ goodsId: 数量 }`）= **临时背包**（经常全是 0）；`backpackGoodsIds` 里出现的空 key（`""`）要跳过。
  - `currencies`（`{ 101: 16, 102: 86130, … }`）= 货币芯片。
- **汇总芯片**：只留「主棋盘 W×H / 另有 N 块 / 棋子 N / 格 M / 临时背包 N 项 / **有序栈 N 项（backpack 空位 K 个）** / 仓库 N 件」—— **货币（101/102/103）不在这显示**（那是「玩家数据」那边的事，对账行会用）；背包 / 仓库的芯片**只写名字 + ×数量 / 库存**，id 收进 `title`（认不出名字的才把 id 写在脸上）。
- **棋盘怎么画**：按 `cellNumW × cellNumH` 铺格子（7×9 = 63 格），按 `cellIdx` 定位；三种样子 —— 有 `pieceData` = 棋子（名字来自 `itemNameMap`，产出棋 `pieceType` 11/12/31/32 标黄底并显示 `库存/上限`）、`lockState !== 2` = 未解锁（虚线「锁」）、其余 = 空位（虚线「·」）。`title` 里有 id / 库存 / 类型 / 格号。
- **查询 / 话术**（`boardIdsOfQuery` + `boardAskScript`）：
  - 全数字 → 直接当 id；否则用 `itemNameMap` 反查：**先精确匹配名字，再不精确到「真名里包含查询」**（⚠️ 反过来「查询里包含真名」不行 —— 会让「不存在的道具」命中名字叫「道具」的那几条）。
  - 话术（用户要的三段式，别改句式）：
    ```
    【棋盘镜像 · <名字>（<id>）】
    棋盘上有 X 个，临时背包有 Y 个，仓库有 Z 个。
    ```
  - **计数口径**：棋盘上 **每格算 1 个**（两块棋盘一起数）；仓库 **每件算 1 个**（`warehouseData` + 活动仓库）；临时背包 **取 `backpack` 里的数量值**（数量 0 = 空位，不算 1 个）**+ `stackData` 四个栈里每一条算 1 个**。三处分开存 `model.counts[id] = { onBoard, inBackpack, inWarehouse }`。
  - 名字对不上时话术直接说 `镜像里没找到「…」这个道具 / 棋子`，提示里也写「换个写法或直接输 id」。
- ⚠️ **只在本机内存里**（`boardModel` 变量）：不写 `/api/data`、不塞 localStorage，刷新就没了（想留就重新贴）。
- ⚠️ 活动棋盘的 `activityPieceIdMap` 里那批 id（826xx / 827xx / 610xx…）**物品名表里没有**，会显示成 `#82601` 这种原 id —— 想显示真名就去「映射管理」里补 `itemNameMap`，补完刷新即可（`boardNameOf()` 读的就是它）。
- **测试**：`tools/smoke.cjs` 第 **8z** 节 **32 条**（是「梦幻消除站」组的子项 / 标签就是「棋盘镜像」/ 页内 0 个 seg-btn 且没有 mergeInput、gdItemInput、gdFlowBox、gdBanner / 三块默认收起 / 汇总芯片不含货币、背包仓库 id 在 title / 解析出主棋盘 3×2 + 棋盘数 + 棋子 4·格 8 + 背包 1 项 + 仓库 2 件 / 三块都显示 / 主棋盘 6 格含 3 棋子·1 未解锁·1 产出棋 / 名字换成「相思鸟」「云栖茶壶」且带 80/80 库存 / 其它棋盘单独画 / 背包「×3」/ 仓库认识换名·不认识写 id 带库存 / **stackData 的三栈都认、空栈不出分组、同 id 合并 ×2、backpack 数量 0 只当空位、汇总条「有序栈 3 项（backpack 空位 1 个）」、查栈里的道具有数量、⑤ 多一块「当前活动棋盘」** / 输名字出话术（棋盘 2·背包 0·仓库 0）/ 输 id 出话术（棋盘 1·背包 0·仓库 1）/ 查不到就说没找到 / 坏 JSON 只提示不炸 / 清空全收 / 全程 0 请求）；`tools/verify.mjs` 3g-3 有 **12 条**静态断言（DOM 与绑定、抬头、解析函数、主棋盘、三处数量、**背包认 stackData**、三段式话术、只在本机，外加 4 条反向断言：资源核对 DOM / 分段条 / JS / 流水联动都删干净了）。

## SOP 助手（**已删除** · 2026-10，用户要求）

「SOP 助手」标签页已**整块删除**：侧边栏入口 / `#tab-sop` 页面 / `.sop-*` 样式 / `sopXxx()` 全部脚本 / 事件绑定都清了，页面上不再出现任何 sop 字样。`verify.mjs` 3h（4 条）与 `smoke.cjs` 8k（2 条）现在断言的是「**它不该存在**」：要恢复就 `git show 60745e5:public/index.html`，配套测试也一起捡回来。

- **服务端没动**：`server.js` 的 `SOP_TOKEN` + `sop*` 前缀口令关、`tools/sop-seed.cjs`（`npm run sop:seed`）都留着 —— 服务端 `data.json` 里那份 `sopBundle` 还在，删前端不等于删数据，而且数据含内部口径与员工姓名/电话，**别裸奔、别入库**（只在本机 `tools/out/sop/bundle.json`，已 gitignore）。
- 想彻底清干净：删 Render 的 `SOP_TOKEN` 环境变量 + `data.json` 里的 `sopBundle` + `server.js` 的 `denySop`/`SOP_KEY_RE`/`tokenEq` + `tools/sop-seed.cjs`（**这几步都没做**，等用户发话）。

## 生管物料订单工作台（`public/pmc.html` · 临时工具，独立单页）

给 **生管/PMC 岗位**做的临时工具页：读公司《H93A 主料计划》主表 → 逐日推演理论库存 → 算缺料日/覆盖区间/建议下单量 → 按供应商拆 CSV。**跟工作台本体零耦合**：不 import、不碰 `index.html` / `server.js` / `data.json` / `/api/data`，数据只在浏览器内存 + 本机 `localStorage['pmcWorkbench_v1']`（只存参数/导入的数据，不上传任何服务端）。

- **打开**：`http://localhost:3000/pmc.html`（本地）／`https://work-bad.onrender.com/pmc.html`（线上，`express.static` 顺带托管，不用改 server）。
- **六个标签页**：① 下单建议（表内可直接改 SNP/保留倍数/缺口天数/提前期/加工周期/送货周期/运输/MOQ/包装倍数，改完立刻重算）② 到货计划 / 调整建议（在途锁定期，见下）③ 逐日库存明细（柱状图 + 触发线 + 原表「库存」行对照 + 到料计划标记）④ 两版趋势对比（加单/减单/保持，阈值可调）⑤ 按供应商导出（CSV/复制文本）⑥ 参数与数据导入。
- **内置样例**是从**真实主表**抽出来的：21 张月度表里取 **26.6（本版）83 条** + **26.5（上版）86 条**材料块，内联在页面里（`<script id="pmc-sample">`，约 75KB）。打开即用，不依赖任何文件。
- **导入真实 xlsx**：浏览器里零依赖解压（`DecompressionStream('deflate-raw')` + `DOMParser`，要 Chrome/Edge），**版式识别规则跟离线验证过的一致**：
  - 列映射（实测主表）：`0=NO 1=物料名/車種 2=颜色/规格 3=项目 4=小计/月初库存 5..35=1..31日 36..=附注/供应商`。
  - 表头行 = **含 Excel 日期序列号（40000~60000）的第一行**；日期 = 序列号 + i。
  - 材料块 = 「项目」列是 `需求`/`生産必要数` 的行（下面 6 行内的 `库存`/`在庫` 行给月初库存，`SNP xxx` 文字给 SNP，`（馨源）`/附注列给供应商）。
  - ⚠️ 实测坑：**「订单」「实际」也要当成块内行收集**，否则 `SNP 180` 那格收不进来（72/83 命中 vs 9/83）。
  - ⚠️ 一个月度表里有两段不同版式（`需求/订单/实际/进度/库存` 与 `生産必要数/累計/…/在庫`），上面的规则同时吃得下。
- **口径**（PRD 3.1/3.2 + 用户 2026-10 补的加工周期）：触发线 = SNP×保留倍数；缺料日 = 理论库存第一次 < 触发线的当天；覆盖区间 = [缺料日, 缺料日+缺口天数−1]；建议下单量 = 覆盖需求 + 触发线 − 到货库存（**仍按缺料日当天日末库存**）→ 包装倍数向上取整 → 不足 MOQ 提到 MOQ。
  - ⚠️ **加工周期（`procDays`，工作日）**：材料不能卡在缺料那天到货 —— **最晚到货日 = 缺料日往前退 N 个工作日**，**建议下单日 = 到货日 − 提前期**（自提再向前挪到最近的周一/周四）。**到货当天不算加工，从次日开始数**；周末跳过，节假日按「参数」页 `holidays`（支持 `2026-06-19` 或 `06-19`）跳过。实现是 `backWorkdays` / `addWorkdays` / `isWorkday` / `isHoliday`，`compute()` 里返回 `procDays / arrivalDate / readyDate`。
    - 用户给的例子（已进冒烟）：缺料 6/19(周五) + 加工 3 工作日 → 最晚 **6/16(周二)** 到货，6/17·18·19 加工完正好接上；提前期 3 天 → 6/13 下单。
  - **主表里没有缺口天数/提前期/加工周期/送货周期/运输/MOQ/包装倍数**，按默认值 + 页面手改（加工周期默认 0 = 老口径，送货周期默认 3 天）；参数按「车型+物料名」认人，**下个月重新导入同一批材料，参数还认**。
  - ⚠️ **送货周期 / 在途锁定期（`transitDays`，自然天数，②tab）**：用户 2026-10 补的规则 —— 「周三已经下了到料计划，今天周二收到新预测，那批材料在路上，取消不了，只能改后面的」。
    - **锁定线 = 基准日（今天）+ 送货周期**；到货日 ≤ 锁定线的批次 = **在途·锁定（改不了）**，> 锁定线的 = **可调**；基准日之前的 = 已到/已过。锁定线同时是**新下单物理上能到的最早日期**。
    - **到料计划**来自主表的「**订单 / 納入指示数**」行（= 已经下的到料计划），导入时按日读进来；粘贴导入可用「到货计划」列写 `2026-06-15:1000;2026-06-22:2000`。②tab 每行显示每个批次带「在途·锁定 / 可调」标签。
    - 每条材料出**状态 + 建议**（`PLAN_STATE`）：`past` ⏱已进入缺口（**缺料日 < 今天**，这一段赶不上，只能靠在途+加急）/ `late` ⚠来不及（需要的到货日 ≤ 锁定线，新单最早也只能锁定线到）/ `covered` 在途已覆盖（锁定期内在需要日前的量 ≥ 建议下单量 → 不用再下单）/ `intime` 还能下单调整 / `flex-earlier` 可把**锁定期外**的批次提前到需要的到货日（锁定期内的批次挪不动）。
    - ②tab 有 7 张 KPI（含「⏱已进入缺口」「⚠来不及」「在途锁定批次」「可调批次」）与状态/供应商/只看要下单 筛选；③逐日明细图上用 `▼数量` 标到料日、表里多「到料计划 / 该批能不能改」两列；CSV 多「送货周期/锁定线/在途锁定数量/可调数量/到货状态/调整建议」。
  - 未定：提前期仍按**自然天数**算，所以下单日可能落周末（自提单才强制周一/周四）——要不要把下单日也挪到工作日，等用户定。
- **自检**：`npm run smoke:pmc`（= `node tools/smoke-pmc.cjs public/pmc.html`，**123 项**）—— 含**在途锁定/调整建议 18 条 + 到货计划页 12 条**（今天周二+周三到料→锁定、锁定线=今天+周期、可调/已过分开、来不及/在途已覆盖/可下单/可提前、周期 0 与 30 天、改基准日锁定线跟着变、逐日明细标到料批次）、**加工周期 16 条**（周五缺料→周二到货、跨周末、节假日、0 与长周期、下单日联动、不影响下单量） / 计算引擎与**独立复算逐条对账**（缺料日·覆盖需求·下单量）/ 包装倍数与 MOQ 与自提周一四 / 趋势公式 / 界面渲染（31 根柱、触发线、导出预览含真实供应商）/ 改参数即时重算并落本机 / 过滤与状态列 / 迷你主表解析；**第 7 节拿真实 8.5MB xlsx 端到端跑一遍**（21 张表 → 83 条材料 → 真的重画成 83 行），**没有那个文件就自动跳过**（找 `tools/out/pmc-xlsx/src.xlsx`，其次找附件原始路径）。**它不在 `npm run verify` 里**（verify 只管工作台本体，别把 pmc 塞进去）。
- **样例数据管线**（都在 gitignore 的 `tools/out/`，要重跑就按顺序来）：`xlsx-full.cjs`（整表导 TSV 看版式）→ `pmc-extract.cjs`（抽材料块 → sample.json）→ `pmc-embed.cjs`（压成紧凑 JSON）→ `pmc-inject.cjs`（注入 `pmc.html` 的 `__PMC_SAMPLE__` 占位符；**注入过就不能再注入**，要重来得先把占位符改回去）。
- **不改主表**：工具只读、只导出新 CSV（PRD 的方案 A）；回填公司 Excel 仍靠人。
- 📄 **实现规范（交付 AI 写代码用）：`docs/pmc-autoplan-spec.md`** —— 口径 / 参数表（作用域 material>supplier>global）/ 引擎 / **新表「按我设定的自动排」（§6：逐日+缺口段伪代码、可行性判定 `R ≤ S`、在途锁定不动、自提吸附周一四、可调批次三策略）** / 导出 / UI / 与现状差距 / 8 个手算验收用例（A–H）/ 待确认 9 条。**改算法先改这份文档**，断言数同步。

## 硬约定

1. `public/index.html` 必须用 **UTF-8** 保存（不能用 GBK）。
2. **不要在编辑器里执行「格式化文档」**：会整篇重排缩进。功能不受影响，但 diff 会变脏，并且会让基于字符串匹配的补丁脚本失效。
3. 改完先 `npm run verify`，再 `git add` + `git commit`。
4. 后端**不需要重启**：`express.static` 每次请求读磁盘，覆盖文件后浏览器 `Ctrl+F5` 即可生效。

## 已定语义（改之前先问用户）

1. `resolveItemName(id, name)`：**日志里已有非纯数字名字时优先用日志的**（映射表被绕过），只有名字是纯数字或空时才查 `itemNameMap`。结果就是**「映射管理」里改的棋子名，对日志中已带名字的记录不生效**。
   - 本轮已确认**保持现状**，并由 `tools/smoke.cjs` 第 **6b** 节用两条断言锁定：A 日志自带名字 → 用日志名且不查映射；B 日志只有纯数字 ID → 查映射。
   - 要改成「映射优先」会改变已有话术输出，**必须先问用户**，并同步改 6b 的断言。
2. **资源类型「选什么就出什么」**：`parseSmartLog` 里 `if (['体力','红钻','金币','好评点'].includes(userSelectedType))` 会把**每一条**记录的 `道具名称` 与 `_资源类型` 都改写成下拉框选中的类型，所以日志里同时有体力和金币时，选「体力」会把金币那行也输出成体力话术。
   - 用户已确认**这是有意行为**，不做「按日志真实类型筛选」。由 `tools/smoke.cjs` 第 **2d** 节两条断言锁定：混合日志选体力 → 两行都按体力出；选金币 → 两行都按金币出。
   - 要改成「按日志真实类型筛选」会改变已有输出，**必须先问用户**，并同步改 2d 的断言。
   - **例外：「活动奖励（集合）」不适用这条**。它不强制单一类型，而是按「时间+来源」把**一次活动结算**的多种资源合并成一句：`在X，通过【来源】获得A*1，B*20`；同一动作只写一次动词，同一组里既有消耗又有获得时各自带动词（`消耗体力*1，获得金币*20`）。时间或来源不同则不合并。见 `tools/smoke.cjs` **2e** 节 3 条断言。
3. **集卡卡包名沿用手写风格，不对齐游戏官方名**：`PACK_NAME_MAP` 里 `176–179` 是 `幻狐2星锦囊…幻狐5星锦囊`（沿用该表 `霞光3星锦囊` 的「系列+星+锦囊」写法），而游戏源码里的官方名是 `2星幻狐锦囊…5星幻狐锦囊`（`DEFAULT_ITEM_NAME_MAP` 用的正是官方写法）。
   - 已问过用户：**保持现状**，不改（改它会改变集卡话术输出）。
   - 所以 `npm run build:data` 的 `diff-report.md` 里，`PACK_NAME_MAP` 这一栏会长期有「名称不一致」条目（幻狐 4 条，霞光 3 条同理）——**看到不要顺手改**。

> ~~「道具被吞」判定口径（`+N` 后跟 `-100 / -99 棋盘上传`）~~ 与 ~~「不使用存档数据」~~ 原属**资源核对**，2026-10 随该功能整块删除（见上面「棋盘镜像页」一节）——**别再按这两条把资源核对加回来**；真要恢复，先问用户。

## 待确认（改之前先问用户）

1. 解析完会自动 `safeCopy(...)` **写入系统剪贴板**（5 处：`5556 / 5565 / 5579 / 5657 / 5819`，会覆盖用户原有的剪贴板内容）。是否需要改成显式按钮触发或加开关，待确认。

## 目录结构

```
public/index.html          全部前端（单文件，约 14500 行：内联 CSS + 内联 JS 的 async IIFE；含「客服生涯」「海外业务统计」「反馈模板」「下午茶」标签页 + ?vote= 只投票页）
public/pmc.html            生管物料订单工作台（临时工具单页：内置 H93A 26.5/26.6 样例 + 浏览器端解析真实 xlsx + 逐日库存/缺料日/建议下单 + 按供应商导出 CSV；只存本机，与工作台零耦合）
server.js                  express：静态托管 public/ + GET/POST /api/data/:key ↔ data.json（含 key 白名单）+ GET/POST /api/vote/:key（下午茶投票：原子合并 + 当天 23:00 过期清理）
data.json                  服务端数据（随使用增长；前端字段缺失会被默认值自动补齐）
tools/                     自检脚本（verify / smoke / smoke-nonblocking / smoke-server / smoke-pmc / print-report / build-game-data）＋ sop-seed.cjs（遗留：SOP 页面已删，只用来把旧 bundle 推给服务端）
tools/fixtures/            build:data / extract:maps 的输入；player-page.html 含玩家隐私已 gitignore，样例已入库
tools/out/                 build:data / extract:maps 的产出（4 张表 + 差异报告 + page-*.json / map-audit.md）＋ pmc 样例数据管线 ＋ sop/（附件抽出来的文本与 bundle，已 gitignore），已 gitignore
package.json               scripts: start / verify / verify:static / smoke:server / smoke:pmc / sop:seed / report / build:data / extract:maps / audit:maps / test
```
## 已完成的关键改动

- **🗓️ 七日任务**（2026-10，用户要求「根据任务id、天数、描述、进度、奖励生成任务进度的话术」→ 改口「任务表是固定的，可以不用展现更改区域」→ 再给了整张固定任务表）**任务表已写死在 `SD_TASK_DEFAULT`（四期共 140 条：2766–2800 + 2521–2555 + 2416–2450 + 2486–2520，界面只读）**，日常只粘进度日志，按任务ID 出「第几天·描述：进度 老 → 新/目标 · 已达成 / 还差 N 完成 · 可领取 积分 X + 道具×N」；只存本机、不发请求；见上「🗓️ 七日任务」一节。
- **日报表单分组**（2026-10，用户要求「填写日报的几个选项不好分辨」）：工单 / 海外日报按业务分组渲染（一组一片 + 编号 + 已填 n/m 片）；**字段本身不合并、不删、不改名**，组内仍是完整 `label`；见上「每日日报」一节。
- **`b459151`** 工作台优化：
  - 日报模板新增 **⑥伙伴弹途 / ⑦异世界勇者**。改动是**三处配套**，少一处会出现「有输入框但报告没这行」或反之：
    1. `DAILY_DEFAULT_DATA.ticket` 加 `g6_wx/g6_dy/g6_dyol/g7_wx/g7_dy/g7_dyol = 0`
    2. `DAILY_TICKET_FIELDS` 加 6 个 `number` 字段
    3. `generateDailyReport()` 里加两行文本（缩进与 ①~⑤ 对齐）
  - 修复：内置默认常量被就地改写 → 「重置模板 / 重置默认映射」失效（改 `cloneDefault()` 深拷贝 + `applyState()` 归一化）
  - 修复：接口地址用 `location.origin` 拼绝对路径 → 子目录部署出错（改相对 `api/data/`）
  - 修复：日报自定义附加项逐字符发 POST（改 `debouncedSaveDaily()`）
  - 修复：并发保存乱序覆盖服务端（改按 key 串行队列 `__saveChain` + 检查 `resp.ok`）
  - 修复：调试日志跨轮次串台（统一 `resetDebug()`）+ 日志长度上限
  - 修复：初始化异常被静默吞掉（顶层 try/catch + `reportFatal()` 横幅）；拼豆/油炸模块各自 try/catch 隔离
  - 修复：非安全上下文下 `navigator.clipboard` 为 undefined，点「生成日报」抛 TypeError（改用带守卫的 `safeCopy`）
  - 性能：首屏不再阻塞于 9 个网络请求（默认值先渲染，数据到达后 `applyState + refreshDataViews`）；正则缓存 `getCachedRegExp`；元素引用缓存 `$el()`；排序键只取一次；`fryBake` 复用 ImageData；rAF 页面隐藏即暂停；盘子上限 30
  - 体验：模态框 Esc / 点遮罩关闭、补 `role="dialog"` 与 aria、侧边栏拖拽顺序持久化、字体与 CDN 不再阻塞首屏
- **`5ead2a4`** 加入本自检工具链。
- 本轮：把 `resolveItemName` 的语义决定固化——① 从「待确认」移入「已定语义」（确认**保持现状**），并给 `tools/smoke.cjs` 加 **6b** 节两条断言防止日后被无意改掉；冒烟项数 33 → 38。**前端代码未改动**。
- 本轮：修复 **短格式资源流水全部解析不出来** 的回归（用户报的「体力无法生成」）。根因是 `b6141ff` 给 `isNewFormat` 加了 `|| looksLikeResource`，使「第 3 列是资源名但列数 < 10」的日志被误判成新格式，变化量取到来源文字 → `parseInt` 得 NaN → **整条记录被丢弃**。受害范围不只是体力：输入框占位符里的范例格式（8 列）连同 6 列简格式全挂，5 种资源类型（体力/红钻/金币/好评点/道具）**全中招**（用户只是先撞上体力）。
  - 修法：新格式还须满足「第 5 列不是纯数字」（新格式 col5=道具名 → 非数字；旧短格式 col5=之前数量 → 数字）。这样 **9 列新格式仍走新格式分支**（它正是靠 `looksLikeResource` 才被识别，不能简单删掉该条件）。**改动仅 1 行**（`public/index.html` 的 `isNewFormat` 一行）。
  - `tools/smoke.cjs` 新增 **2b** 节 4 条（8 列范例 / 6 列 / 8 列金币 / 9 列新格式）+ **2c** 节 2 条（好评奖励原先只验证「不抛错」，现补「真的生成话术」）。冒烟 38 → **44**。
  - 已用突变测试验证：把条件还原成出错版本，2b 的 3 条短格式断言精确变红、9 列断言仍绿。
- 「游戏活动」子标签页（蒲公英/绣球/茶楼/春生雅艺会 4 张攻略速查表）曾由 `a6a53c8` 加入，**后按用户要求移除**（该提交已在历史里，需恢复时用 `git show a6a53c8 -- public/index.html` 取回那 118 行，并同步恢复 smoke 的 8b 节与 verify 的 2 条静态断言）。
- 本轮：针对「一次活动结算、同时给多种资源」的日志，**新增资源类型「活动奖励（集合）」**（`flowResourceSelect` 第 6 个选项）。起因：用户指出体力+金币混合日志也可能是一次活动奖励集合——实测原有两种模式都出不对（选「体力」会把金币行写成体力；选「道具」因动词不同而拆成两句，不合并）。
  - 行为：按「时间+来源」分组，把该次结算的所有资源合并成一句 `在X，通过【来源】获得A*1，B*20`；同一动作只写一次动词，混合动作各自带动词；时间/来源不同则保持分开。
  - 改动四处（都在 `public/index.html`）：加 `<option>`；把新类型排除出「强制覆盖类型」的筛选块（否则物品名会被抹成「活动奖励」）；智能粘贴路径新增合并分支；CSV 路径的兜底类型改为「道具」（CSV 走 `buildMergedRewardText`，本就按时间+来源+行为合并）。
  - `tools/smoke.cjs` 加 **2e** 节 3 条（同为获得→精确匹配一句；一消耗一获得→仍一句且各自带动词；不同时间/来源→不合并），`tools/verify.mjs` 加 1 条静态断言；冒烟 46 → **49**。
- 本轮：**集卡分析新增幻狐识别**（用户提供：幻狐卡牌与锦囊为 2–5 星，卡牌星级码 **32–35**，锦囊代码 **176–179**）。三处改动（都在 `public/index.html`）：
  1. `PACK_NAME_MAP`（集卡分析查卡包名）补 `176–179 → 幻狐2星锦囊…幻狐5星锦囊`，沿用该表 `霞光3星锦囊` 的「系列+星+锦囊」写法。
  2. `generateCardSentence` 的 `starLabel` 补 `32/33/34/35 → 幻狐2星…幻狐5星`（与既有 `23/24/25 → 霞光3/4/5星` 并列）。
  3. `filterRecordsByStar` 的 `extraStars` 由「星级 → 单个代码」改成「星级 → 代码数组」：`{2:[32], 3:[23,33], 4:[24,34], 5:[25,35]}`，使 2–5 星筛选同时命中霞光与幻狐。
  - ⚠️ `DEFAULT_ITEM_NAME_MAP`（资源流水的物品名）里 **176–179 本来就有**，写法是「2星幻狐锦囊」，与 `PACK_NAME_MAP` 的「幻狐2星锦囊」不同——两张表风格历来不一致，各自沿用，别误当重复。
  - `tools/smoke.cjs` 加 **8b** 节 6 条（包名 / 星级标签 / 霞光回归 / 2、3、5 星筛选），`tools/verify.mjs` 加 1 条静态断言；冒烟 49 → **55**。
- 本轮：新增**游戏数据管线**（`tools/build-game-data.mjs` + `npm run build:data` + `tools/fixtures/`）——从 GM 玩家页快照提取 4 张权威映射表，并与 `index.html` 的硬编码常量做差异比对。**未碰前端代码**（本次按计划的「先做 A、B，不碰前端」）。
  - 产出 `tools/out/game-data.json`（4 表）+ `tools/out/diff-report.md`（缺 / 多 / 名称不一致，另附卡包 `royal` 星级码表）。
  - ⚠️ 真实快照 `tools/fixtures/player-page.html` **含玩家隐私**（playerId/openId/昵称/背包），已加入 `.gitignore` 只留本地；入库的是合成样例 `player-page.sample.html`，提取器已用它对跑验证。
  - 首次自测即复现幻狐命名分歧：游戏官方名为 `2星幻狐锦囊`（与 `DEFAULT_ITEM_NAME_MAP` 一致），而我上轮给 `PACK_NAME_MAP` 写的 `幻狐2星锦囊` 是异类；`royal` 码也确认了 `32–35` = 幻狐 2–5 星。
- 本轮：按方案1 补齐 `index.html` 缺失的来源映射 **253–257**（名称取自 GM 玩家页的 `opFrom` 列表）：
  - 插到 **两张表各 5 条**（`DEFAULT_ITEM_NAME_MAP` 与 `DEFAULT_SOURCE_ID_MAP`，共 10 行）。注意 `DEFAULT_SOURCE_ID_MAP` 原 `"252"` 是**块尾无逗号**，补新条目必须同时给它加逗号 → diff 为 **11 增 1 删**。
  - `tools/smoke.cjs` 加 **6c** 节 4 条：253 / 254+255 / 256 / 257 各走一遍**真实日志解析**（第 11 列当 sourceId），断言 `resolveSource` 能查到新名字。`tools/verify.mjs` 加 2 条静态断言（存在性 + 两表各一份共 10 处）。冒烟 55 → **59**。
  - 方案1 的另一半（活动缺项）**已用快照定案**：`DEFAULT_ACTIVITY_TYPE_MAP` 原有 38 键，快照里「活动」下拉共 39 个类型，**唯一缺的是 `75: "95打怪棋盘"`**（映射表有、快照没有的：无；名称不一致：无）。
    - ⚠️ 方案1 说「`"81"` 之后插」是因为页面里 `type/75` 恰好排在 `81` 之后，但**这张表是按数值升序的**，正确位置在 `74 猫咪叠罗汉` 与 `77 手偶活动` 之间。**别照方案1 的位置插。**
    - 该表**只服务「映射管理」的展示 / 导入导出 / 重置，不参与解析与话术生成**，所以补它零输出影响。
    - `tools/smoke.cjs` 加 **6d** 节 1 条（把 `mappingTypeSelect` 切到 `activity`，断言列表里出现「95打怪棋盘」），`tools/verify.mjs` 加 2 条（存在性 + 键数 = 39）；冒烟 59 → **60**。
  - 另注：方案1 里「静态 45 → 47」与实际不符（`verify.mjs` 的 `ok()` 当时只有 30 处），别照抄那个数。
- 本轮：**工程收尾**（未碰前端 `public/index.html` 一行）：
  1. `server.js` 给 `/api/data/:key` 加 **key 白名单**：`/^[A-Za-z0-9_-]{1,64}$/`，并显式拒绝 `__proto__` / `constructor` / `prototype`。起因是原来直接 `data[key] = value`，`POST /api/data/__proto__` 会去改写对象原型（原型污染）而不是存一个键。非法 key 返回 400。同时支持 `DATA_FILE` 环境变量覆盖落盘位置（自检脚本据此写临时文件）。**前端的 key 是 `work-bad_v2` 这类，落在白名单内，行为不变。**
  2. 新增 `tools/smoke-server.cjs`（真起进程 + 真发 HTTP，12 项）：5 种非法 key → 400、`Object.prototype` 未被污染、落盘文件无危险键、合法 key 读写往返一致。已挂进 `npm run verify` 末段。
  3. 删掉**从未被使用**的 devDependency `eslint`；`npm test` 从 `exit 1` 改为 = `npm run verify`。
  4. 顺带修掉一个**既有的 lockfile 不一致**（发现时 `npm ci` 在任何新克隆上都会直接失败）：`package-lock.json` 里**根本没有 jsdom 条目**，根 `devDependencies` 却只声明 eslint。已用工作区内缓存（`npm_config_cache=tools/out/npm-cache`）跑 `npm install --package-lock-only` 重新生成：-433/+729，**运行时依赖零版本漂移**（express 5.2.1 / cors 2.8.6 原样），diff 纯粹是「删 eslint 树 + 加 jsdom 树」。并在空目录实测 `npm ci` → 106 包装好、jsdom 29.1.1 到位、eslint 不再被安装。
  - 本机 `node_modules` 也已对齐：已装 jsdom 29.1.1（`require.resolve('jsdom')` 指向仓库内那份，不再回落 DSH），eslint 树已 prune；实测在真实 jsdom 下自检同样 60 + 12 全绿。
- 本轮：新增 **「客服生涯」标签页**（`data-tab="career"`）——按外部《工作量登记表》的 **14 个工作类型列**统计工作量，日报的「工单」「海外」两栏自动折算入账。
  - **口径模型（v9）**：`CAREER_SIDES = [工单, 海外]`；`CAREER_ITEMS = CAREER_TICKET_ITEMS.concat(CAREER_OVERSEAS_ITEMS)` = **39 项**（工单侧 29 / 海外侧 10）。
    - ⚠️⚠️ **两处的「异世界」是完全不同的数据，别合并**（用户明确说明）：
      - **工单侧 ⑦异世界勇者（微信/抖音/dy在线）= 各平台的「工单来访」** ← 来自工单日报那三个输入框。
      - **海外侧「异世界群维系」= 群维系的来访** ← 来自**海外日报**里的 `overseas.sj_group` 输入框（不读 `ticket.g7_*`）。
    - **工单侧 29 项 = 「工单日报」的全部数值字段（除姓名/班次），一个不排除**（`CAREER_TICKET_EXCLUDE_PREFIX = []`），**由 `DAILY_TICKET_FIELDS` 自动生成**（key 前缀 `t_`，label 直接用日报的 label）：
      - ⚠️ **以后往 `DAILY_TICKET_FIELDS` 加字段，工单侧会自动跟着有，不用手改**（verify 有断言锁这个构造方式）。用户给的清单就是「SSO工单…⑦异世界勇者」全要（第 4 轮口径，**以此为准**）。
    - 海外侧 10 项（手写 `CAREER_OVERSEAS_ITEMS`）：**异世界群维系←`overseas.sj_group`**、**（梦幻/繁花/乐缤纷）群维系←`overseas.mhl_group`**、**海外CP后台工单←`overseas.cp_ticket`**、**国内工单←`overseas.cn_ticket`**、海外SSO工单量←`overseas.sdk`、商店回复←`overseas.ios+google`、海外邮件←`overseas.email`、海外FB←`overseas.fb`、监控禁言←`overseas.mute`、监控封号←`overseas.ban`。
      - ⚠️ **「国内工单」与工单侧的「SSO工单」是两个不同的项**（用户确认）：前者在海外日报填，后者来自工单日报的 SSO工单。
      - ⚠️ 商店回复是**合并项**（ios+google），因为登记表那列是合并的；海外侧其余项与海外日报字段一一对应。
      - ⚠️ 登记表里那个群维系列写作「（繁花+乐缤纷+梦幻）群维系」（同一个东西、顺序不同）——见 `CAREER_IMPORT_ALIASES`。
      - ⚠️ 海外侧这 4 个群维系/CP后台/国内工单字段（`sj_group`/`mhl_group`/`cp_ticket`/`cn_ticket`）**都在海外日报表单里手填**，工单侧没有任何一项读它们；反过来海外侧也**不读** `ticket.g7_*`。所以两边不会互相重复。
      - ⚠️ **SDk 工单（2026-09 起拆三项填、合并成一个数算；2026-10 加 `sdk_mnl` 猫旅馆 → 四项）**：海外日报表单里是 `sdk_mh`（梦幻）/ `sdk_ajs`（爱江山）/ `sdk_yl`（月光）/ `sdk_mnl`（猫旅馆）四个输入框，`careerSdkTotal(o)` = 四项之和（**四项都是 0 时退回旧字段 `overseas.sdk`** —— 历史日报/登记表里只有总量、没有明细，不能丢）。日报正文与「来访总计」用的都是这个合并值，所以**正文格式没变**（还是 `SDk工单：N例` 一行）。海外侧统计里 `ov_sso`（海外SSO工单量）读的仍是 `overseas.sdk`（合并值），**合计里只算一次**；三项明细单独放在 `CAREER_SDK_BREAKDOWN`（梦幻/爱江山/月光），**只在 `careerAllItems()` 里（能导入导出/查看/补录），不进 `CAREER_ITEMS`** → 不重复计入合计。海外侧表格里它们是最后一组「SDk 明细（其中项，不重复计入合计）」的 3 行（`tr.career-sub-row`，占本侧一列显示 —）；补录表单里也有这三项，**保存时只要填了明细就把 `ov_sso` 改成三项之和**（跟归档口径一致）。
      - ⚠️ 粘贴导入日报文本时，正文只有合并后的 `SDk工单：N例` → `CAREER_OVERSEAS_LABEL_TO_KEY` 里手工补了 `'SDk工单' → 'sdk'`（表单已拆项，这个映射不再是自动推导出来的），导入后明细为空、总量正确（**这是有意的**，按侧覆盖时会连三项明细一起清掉，不留脏数据）。
  - **日报改动（用户明确要求）**：`DAILY_OVERSEAS_FIELDS` 新增 **4** 个 number 字段 `sj_group`（异世界群维系）/ `mhl_group`（（梦幻/繁花/乐缤纷）群维系）/ `cp_ticket`（海外CP后台工单）/ `cn_ticket`（国内工单），`DAILY_DEFAULT_DATA.overseas` 同步加默认值 0，`generateDailyReport()` 的海外分支在「禁言/封号」那行后**新增 4 行正文**（异世界群维系 → （梦幻/繁花/乐缤纷）群维系 → 海外CP后台工单 → 国内工单）。所以**海外日报的正文输出变了**（多 4 行），海外表单从 8 个字段变 12 个；**2026-09 又把 `SDk工单（来访）` 拆成 `sdk_mh`/`sdk_ajs`/`sdk_yl` 三个输入框（正文仍只写合并后的一行）→ 海外表单共 14 个字段（含姓名）**。
  - **`CAREER_HIDDEN_ITEMS`（只存档、不计入统计）= 4 项**：登记表里有、日报里没有对应字段的那几列——猫之城ios&B站评论回复、国内动物领主VIP、邮件+SDK（猫旅馆物语）、塔防FB（一直为 0）。
    - ⚠️ 它们可导入、**不进两侧卡片、不进「累计工作量」**；**2026-09 起页面上不再单独展示**（原来那张「🧩 对外报表口径（登记表 14 项）」卡片按用户要求删掉了），只继续参与**粘贴导入的「总计」对账**与 **CSV 导出**——数据模型 `CAREER_SHEET_ITEMS` / `CAREER_HIDDEN_ITEMS` / `careerSheetSum` 全部保留。
  - **`CAREER_IMPORT_ALIASES`**：登记表列名跟本系统标签写法不同的，导入时按别名对齐。目前两条：`（繁花+乐缤纷+梦幻）群维系` → `mhl_group`（海外侧群维系项）、`SSO国内工单` → `t_sso`（工单侧 SSO工单）。**所以历史数据的 142 会进海外侧统计、22 会进工单侧统计。**
  - **`extra` / 「①~⑥群维系不采集」都已成为历史**：工单侧现在**逐字段**统计工单日报（①~⑥ 各组平台各占一行），不再有聚合项或「不计入」的日报字段。
  - **两套口径**：`累计工作量` = 45 项（工单 29 + 海外 10 + 在线客服 6，界面各侧卡片与之对齐）；`登记表 14 列口径` = 登记表那 14 列（10 列已归入各侧统计，4 列只存档）。
    - **2026-09 起界面上只呈现统计口径**：顶部是一条**堆叠占比条**（`#careerSplitBar > i` 用内联色：工单 `--accent` 黄 / 海外 `#3d7bd6` 蓝 / 在线客服 `#16a34a` 绿，宽度按各侧累计占比，段窄于 12% 就不写字）＋ 图例 `#careerSplitLegend`（各侧的数与占比 + 合计）；下面 `#careerSheetHint` 一行写明「工单侧 X + 海外侧 Y (+ 在线客服侧 Z) = 累计 W；日均 …（按 N 个完整记录日）；数据只存在这台设备的浏览器里，不会同步给别的设备。」——**14 列口径不再出现在界面上**。⚠️ **在线客服侧还没有数据时（sum = 0）占比条 / 图例 / 芯片都不显示这一侧**，老记录的界面跟以前一模一样。
    - 用上传的表导入时**两者都是 5,623，与原表完全一致**（因为表里那 4 个只存档列全是 0）。
  - **导入的「总计」核对用 14 列口径**（不是统计口径），否则有群维系数据的天数会被误报成「总计对不上」。
  - **归档时机**：点「生成日报」时顺手归档当天；跨天自动刷新那条路径**故意不归档**（否则会把昨天的数记到今天）。同一天重复归档 = 覆盖。也可用页面上的「归档今日日报」按钮手动触发。
  - **补录/修正**：可指定任意日期载入→改数字→保存（`src:'manual'`），表单按两侧分组；也能删除某天。
  - **粘贴导入支持两种内容**（`careerImport` 先试日报、再走登记表）：
    1. **登记表 TSV**：从 Excel 直接复制那段表格。带表头按**列名**对齐（列顺序随意），不带表头按 A~T 顺序；日期接受 Excel 序列号或 `2026-06-03`/`2026/6/3`；同一天覆盖。若「总计」列与各列之和对不上，会提示并按各列之和入账。
    2. **工作台自己生成的日报文本**（`careerParseReportPaste`）：工单日报 / 海外日报**两段可以一起粘**，也能一次粘多天。识别「N月N日工作日报（N班）」与「姓名  N月N日」两种表头（年份取当前年）；工单侧认 `1、SSO工单5，…`、`①繁花微信【2】，抖音【0】…`（含 手Q / 支付宝后台 两种写法），海外侧认 `ios商店：9`/`FB：0例`/`禁言：7，封号：3`/`异世界群维系：0` 等「标签：数字」。
       - ⚠️ 标签→字段 key 的映射是**从 `DAILY_TICKET_FIELDS`/`DAILY_OVERSEAS_FIELDS` 推导**的（去掉 `·`、去掉末尾括号），日报改字段这里自动跟着变。
       - ⚠️ 折算复用 `careerItemsFromDaily(t, o)`（与点「生成日报」自动归档**同一套口径**），所以日报文本导入的结果与归档完全一致。
       - 覆盖策略：**按侧覆盖**——粘了工单日报就清工单侧旧值、粘了海外日报就清海外侧旧值，没粘的那侧保留（避免只补一段把另一段清空）。
  - **统计项**（用户要"更能量化工作成果"，已去掉面试/简历相关表述；**2026-09 按用户「更直观一点」重排过版式，又加了身份筛选 / 指标详情 / 折叠面板**）：
    - **身份筛选**：顶部 `#careerScopeBar` 四个按钮「全部 / 📋工单 / 🌐海外 / 💬在线客服」（`data-scope`，选中的加 `.active`；按钮是从 `CAREER_SIDES` 渲染的，`verify` 有断言）。`careerScopeState` 存在本机 `localStorage['careerScope']`（**不是 careerData，也不走服务端**），合法性用 `isCareerSide()` 判。`careerStats(scope)` 是唯一的开关：scope=某一侧时，每条记录的「工作量」改成**该侧项之和**（`careerSideTotal(rec, scope)`），于是日均 / 最高单日 / 连续记录 / 月度 / 趋势全部自动跟着身份走；scope=all 时和以前一模一样。选某一侧时：其他侧的统计卡 `careerCard{Ticket,Overseas,Online}` 隐藏（`CAREER_SIDES.forEach` 统一处理）、占比条 `#careerSplitWrap` 隐藏、`#careerSheetHint` 只讲那一侧。
    - **指标详情** `#careerDetailItem`（范围：全部工作量 / 工单侧 / 海外侧 / 逐项，含 SDk 四项明细）+ `#careerDetailGrain`（按日 / 按月）→ `#careerDetailSummary` 5 张小卡（总量 / 日均 / **按日时是中位数、按月时是月均** / 最高单日或最高月 / 记录天数或月数）+ `#careerDetailChart` 柱状（按日只画最近 90 个记录日）+ `#careerDetailTable`（期间 / 合计 / 日均 / 占总量）。取值走 `careerDetailValue(rec, sel)`。
    - **周维度**（`#careerWeeklyTable`，新卡「🗓️ 周维度」）：按**周一为一周第一天**聚合（`weekStartOf()`），列 = 周（周一～周日）/ 记录天数 / 总量 / 日均 / 最高单日 / **环比上周** / **同比（4 周前）** —— 没有去年数据，所以「同比」用 4 周前那一周当代理（表下有一行说明）。最近的在最上面。
    - **来源结构**（`#careerStructureBox`，在「趋势 · 月度汇总」卡里）：按 `kind`（来源大类）画一条多色占比条 + 图例（`CAREER_KIND_COLORS` 按顺序取色，段宽 <12% 不写字），下面一行 **Top3 集中度**（前 3 个单项的合计占比）+「N 个来源大类、M 项有产出」。**跟着身份筛选走**（选海外就只统计海外侧项）。
    - **异常日 & 峰值**（`#careerAnomalyBox` + 趋势条上色）：异常线 = `μ + 2σ`（`anomalyLine`，记录 <2 天或 σ=0 时不判定，只给说明），超过的日子列表里带「日期（值，几 σ）」；趋势条上异常日涂红（`.career-trend > span.anomaly`）、备注含 **`活动|版本|开服|更新|维护|上线|联动|新服`**（`PEAK_RE`）的日子涂橙（`.peak`），图例写在趋势条下方。峰值靠「补录 / 修正某一天」里的**备注**触发 —— 想让某天被标出来，就给那天写个带「活动」的备注。
    - 顶部 `#careerKpi` 是**两档 KPI 卡**（`careerKpiCard(label, value, sub, accent, mini)`，第 5 个参数 `mini` = 小一号的次要卡 `.career-kpi.mini`）：**主档 4 个**（黄底 `accent`）= 累计工作量（副标题「工单 X + 海外 Y」，选某一侧时变「占全部 X%」）/ 日均工作量（中位数）/ 最高单日（日期）/ 完整记录天数（待确认天数）；**次档 5 个**（`mini`）= 最低单日 / 波动（标准差+变异系数）/ 最长连续记录（+当前连续）/ 记录区间（区间天数+断档天数）/ 近 30 记录日日均（近 7 日 + 环比上月）。
    - 然后依次是：两侧占比条 + 图例 + `careerSheetHint`（见上「两套口径」）→ **工单统计 / 海外统计两张卡**（每张先 4 个 KPI：侧累计 / 侧内日均 / 侧内最高单日 / 有产出的项；再一张 4 列表格「统计项 / 累计 / 占本侧 / 结构」）→ **一张合并卡「📈 趋势 · 月度汇总」**（`#careerTrend` 最近 30 个记录日的单日柱 + `#careerCoverBox` 渠道覆盖一行 + `#careerMonthlyTable` 月度汇总：月份/完整天数/总工作量/日均/最高单日+日期/环比日均 + 合计行）→ **「🧪 数据质量与备注」**（待确认天数+日期明细、特殊问题清单）→ **「✍️ 补录 / 修正某一天」与「📋 粘贴导入」两张卡**（`careerEditToggleBtn`/`careerEditBody`、`careerImportToggleBtn`/`careerImportBody`，**默认 `display:none` 收起**，点标题才展开，`bindCollapse()` 绑定）→ CSV / JSON 导出。
    - **分组规则**：表格**先按 `kind` 分组、组内按累计降序**（`CAREER_KIND_ORDER` 决定组的先后），所以同一组的项必然连续、组小计只出现一次（以前按全局累计降序排、组标题会重复出现好几次）。工单侧 `careerTicketKind`：`kf53`/`alipay` → 「在线客服」，`sso` + `*_cp`（CP后台）+ `g1..g7`（群维系）→ **统一「工单/后台」**（用户要求把 CP后台与群维系并进来，所以工单侧现在只有 2 个分组），其余 → 「其他」。海外侧 `ov_cp` 也归「工单/后台」；`CAREER_SDK_BREAKDOWN` 那组永远排在最后（组标题带说明，`占本侧` 列显示 —，行是 `tr.career-sub-row` 缩进灰字）。
    - ⚠️ 原来单列的「月度汇总」卡和「渠道覆盖」卡**已并入「趋势 · 月度汇总」这一张**（渠道覆盖现在只剩 `careerCoverBox` 一行字；选某一侧时它变成「X 侧覆盖：N 项里有 M 项有产出」）。
  - **持久化：只存本机浏览器，不走服务端**（⚠️ 用户明确要求，2026-09 改的）。`careerData` 是 **localStorage-only**：归档 / 补录 / 删除 / 粘贴导入都只调 `careerSaveLocal()`，加载走 `careerLoadLocal()`（`applyState` 里写死 `careerData = normalizeCareer(careerLoadLocal())`，**不看服务端 bundle**；启动的 `Promise.all` 里也刻意不 `loadData(CAREER_KEY)`）。
    - **为什么**：不同客服在不同设备上打开工作台、各记各的日报，谁的数据都不该同步给别人。旧实现走 `/api/data/careerData`（落 `data.json`），换台设备打开时本机没有缓存 → `loadData` 去服务端兜底 → 看到的是「最后同步上来那个人」的统计（用户报的 bug 就是这个）。
    - ⚠️ **不要再把它改回 `loadData`/`saveData(CAREER_KEY…)`**（那两个会读写 `/api/data`）——`verify.mjs` 有 4 条静态断言锁死：helper 存在 + 不出现 `loadData(CAREER_KEY` / `saveData(CAREER_KEY` + `applyState` 不取 `b.careerData` + `careerSaveLocal();` ≥3 处；`smoke.cjs` 还会断言「整场跑下来**一次都没请求**过 careerData」＋「数据确实落在 localStorage」。
    - 换设备的办法：工具栏上的 **`📤 导入JSON`**（吃 `💾 导出JSON` 导出的文件，按日期合并、同一天以文件为准，提示写在 `careerArchiveHint`）＋ **`🧹 清空本机数据`**（只清这台设备的 localStorage，不碰服务端/别的设备）。
    - ⚠️ **「别的设备已经有我的数据了」怎么办**：旧版 `loadData` 在拉服务端数据时会顺手把值**缓存进那台设备的 localStorage**，所以那些设备本地也有一份副本 —— 改完之后它们读本机，**不会自动消失**。要么让那台设备点一次 `🧹 清空本机数据`，要么在它的控制台跑 `localStorage.removeItem('careerData')` 再刷新。反过来，自己这台设备的数据一直在本机、不受影响。
    - 服务端 `data.json` 里可能还留着历史 `careerData` 键，但**已经没人读它**。
    - 其它数据（映射表/短语/quickLinks…）仍是「localStorage 优先 + 服务端兜底」；**每日日报 `dailyData` 2026-12 也改成只存本机了**（用户报「A 设备换浏览器看到 B 设备的日报」，见「每日日报」一节）。
  - **测试**：`tools/smoke.cjs` 有 **8c**（自动归档折算、两侧拆分、工单日报全部字段进工单侧、海外日报 4 个新字段参与统计、两处异世界互不干扰、别名、登记表导入、补录、删除、导出、**只落本机不碰服务端**、`careerSheetHint` 文案只提统计口径（不许出现「登记表」）、`#careerSplitBar` 恰好两段 + 图例两侧的数、**「对外报表口径」整块已从页面移除**（`#careerItemTable` 为 null 且全文无该字样）、**SDk 三项明细各自留存 + 日报正文合并成 `SDk工单：12例`**、**工单侧只剩 2 个分组标题（CP后台+群维系已并进「工单/后台」）**、**海外侧 SDk 明细组 3 行 `tr.career-sub-row`**、**身份筛选 7 条**（海外 → 累计 51 / 工单卡隐藏 / 占比条隐藏 / 汇总行只讲海外 / localStorage 记住身份；工单 → 17 + 海外卡隐藏；全部 → 回到 68）、**指标详情 5 条**（范围下拉、全部按日总量 68、单项 `ov_sso` 按月 12、SDk 明细 `sdk_mh` = 5、按月表格）、**折叠面板 4 条**（默认收起 / 点标题展开 / 补录表单里有 t_sso、ov_sso、sdk_mh））→ **8d**（真去点「生成日报」拿到两段日报正文 → 删掉当天 → 粘回去导入，断言还原的数字/姓名/班次与归档一致、且「只粘工单那段时海外侧不被清空」）→ **8e**（重置模板保姓名）→ **8f**（10 条：`📤 导入JSON` 吃导出的文件 → 新日期进账 / 同一天以文件为准 / 提示写在 `careerArchiveHint`；`🧹 清空本机数据` → 记录归零 / localStorage 键删掉 / 有提示 / **一次都没碰服务端** / 空状态文案）四节，共 **165 项**（多出来的 9 条是周维度 / 来源结构 / 异常日 / 峰值标注）；`tools/verify.mjs` 有整块客服生涯断言（工单侧由 DAILY_TICKET_FIELDS 生成且不排除字段 + 29 项 + 海外侧 10 项覆盖海外日报全部 13 个数值字段（含 SDk 三项）+ 海外侧不读 `ticket.g7_*` + 14 列列名对得上（含别名）+ 只存档 4 项 + 日报标签映射/解析函数 + **只读本机 localStorage** 共 4 条 + 导入JSON/清空本机两个按钮 + **SDk 拆三项/合并总量/明细不计入合计** + **身份筛选 / 指标详情 / 折叠面板 / 工单分组合并**）。
  - **✅ 真实数据对账**：把上传的登记表 81 行（80 天）原样喂进粘贴导入，与表格自己的「月度汇总」「个人指标看板」逐项比对，**38/38 全对，且所有指标都跟原表一致**——79 完整记录天；**工单侧 22 + 海外侧 5,601 = 累计 5,623（= 原表累计工作量）**；海外侧含「异世界群维系 7」（登记表那列）+「（梦幻/繁花/乐缤纷）群维系 142」（别名那列）；**日均 71.2、最高单日 191 @ 2026-08-05、月度 1,312 / 1,614 / 1,572 / 1,125** 全部与原表看板一致；14 列逐项累计吻合；只存档 4 列都是 0。回放脚本是一次性的（`tools/out/`，未入库）。
- 本轮：**「重置模板」不再重置姓名**（用户需求）。`resetDailyBtn` 先把当前栏的 `name` 记下来，重建默认对象后再写回（原本空着就保持空着）；其余字段照旧回默认、自定义附加项照旧清空。确认文案由「含姓名」改成「姓名保留」。冒烟加 **8e** 节 5 条（工单栏保留 / 工单栏其余回默认 / 海外栏保留 / 海外栏其余回默认 / 重置海外栏不动工单栏），`tools/verify.mjs` 加 1 条静态断言；冒烟 116 → **121**。
- 本轮：**客服生涯改成「只存本机」**（用户报的 bug：别的设备打开看到的是我这边的统计）。原因：`careerData` 原来走 `loadData/saveData(CAREER_KEY…)` → `/api/data/careerData` ↔ `data.json`，**本机没有缓存时会拿服务端那份**（`loadData` 的兜底），于是所有设备共享同一份、谁最后同步谁的。
  - 改法：新增 `careerLoadLocal()` / `careerSaveLocal()`（只碰 `localStorage`），把 3 处 `saveData(CAREER_KEY, careerData)` 换成 `careerSaveLocal()`；`applyState` 里 `careerData = normalizeCareer(careerLoadLocal())`（**不看服务端 bundle**）；启动的 `Promise.all` 去掉 `loadData(CAREER_KEY, null)`、`raw` 不再带 `careerData`。**localStorage 键名仍是 `careerData`** → 各设备本地已有的记录照样在（`saveData` 以前是先写 localStorage 再 POST，所以本机那份一直是最新的）。
  - 结果：各客服各设备的数据**互不同步**；换设备要带数据就用页面上的 **JSON 导出 / 导入**。服务端 `data.json` 里可能还留着历史 `careerData` 键，但已无人读取。
  - 测试：`smoke.cjs` 的 career 读取从「POST 体」改为「读 localStorage」，并把「每次回写服务端」那条断言换成 3 条：**整场一次都没请求过 careerData** / 数据确实落在 localStorage / localStorage 记录数与界面一致；`verify.mjs` 把「走服务端持久化」那条换成 4 条**只准本机**的静态断言。冒烟 121 → **123**。
- 本轮：**油猴脚本 0.4.0 就发在原链接上**（用户要求：`E:\ai\gemjy-openid-helper.user.js` 那份不存在 → 把 0.4.0 全文贴过来；随后又要求「不能改到 `gemjy-openid-helper.user.js` 里面吗」→ 不另开新链接）。
  - `public/gemjy-openid-helper.user.js` 的内容**整体换成 0.4.0**，并把 `@updateURL`/`@downloadURL` 改回**这一条原链接**；曾经临时建的 `public/gemjy-openid-helper-0.4.user.js` **已删除**（那个 URL 一直 404，没人装上，删掉不会影响任何已安装的脚本）。
  - 效果：**装过 0.3.0 的人，Tampermonkey 检查更新时会自动升到 0.4.0**（同一 URL + `@version` 变大）；不需要重新安装、也不会多出一条链接。
  - 0.4 的功能差异：**头像提取**（新增纯函数 `isAvatarish` / `pickAvatar` + DOM 层 `avatarCandidatesOf`，记录多一个 `avatar` 字段，且头像会从截图列表里剔掉）、**卡片式面板**（左头像 + 右昵称/时间/openid/三列截图网格）、**问题文本只存不渲染**（`question` 仍在记录里，`buildItem` 里注释掉的 `.gj-q` 可随时打开）。
  - 单测补：**`isAvatarish` 11 条 + `pickAvatar` 9 条 + `buildRecord` 头像 6 条 + `mergeRecord` 头像 6 条**，并加「`@updateURL`/`@downloadURL` 的文件名 == 实际文件名」＋「文件里不出现 `-0.4` 临时链接」断言。125 → **169 项**。
  - 端到端假页面也加了头像 img（外加 14×14 的 icon 当噪声），断言头像被单独挑出、不重复进截图、面板里「有头像渲染 img / 没头像退化成昵称首字圆底」、**面板里没有 `.gj-q`**。
  - ⚠️ 过程中发现一个**测试夹具歧义**（不是脚本 bug）：假页面里原来那个 24×24 的 `avatar/default.png` 也是「头像候选」（URL 带 avatar），而 `pickAvatar` 取面积最小的，于是挑到了它、真头像反倒留在截图里。已把噪声图换成 **14×14 的 `static/icon.png`**（小于 `minAvatarSize` 16 且撞图片噪声表），夹具才无歧义 —— 真实页面上若同时存在「真头像」和「更小的头像角标」，确实会挑到小的那个，这是 `pickAvatar` 的既定取舍。
- 本轮：**客服生涯：换设备带数据 + 统计页面重排**（用户要求「对外报表口径这部分可以不要，统计的页面可以优化的更直观一点」）。两段改动，`public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` 三个文件：
  1. **换设备/清数据两个按钮**（上一提交）：工具栏加 **`📤 导入JSON`**（`careerImportJsonBtn` + 隐藏的 `<input type="file" id="careerImportJsonInput" accept=".json,application/json">`）与 **`🧹 清空本机数据`**（`careerClearLocalBtn`，`.reset-btn` 样式）。JS 新增 `careerImportJsonFile(file)`（FileReader → `normalizeCareer(JSON.parse(...))` → 按日期合并、同一天**以文件为准**）与 `careerClearLocal()`（confirm → 置空 `careerData` → `localStorage.removeItem(CAREER_KEY)`），两者都调新增的 `careerSetToolbarHint(text)` 把结果写进 `careerArchiveHint`（**不是** `careerImportHint`/`careerEditHint`，写错断言会红）。
  2. **删掉「🧩 对外报表口径（登记表 14 项）」整张卡片**及它的 `careerItemTable` 渲染块——**只删展示，数据模型没动**（`CAREER_SHEET_ITEMS` / `CAREER_HIDDEN_ITEMS` / `careerSheetSum` 照旧，粘贴导入的「总计」对账与 CSV 导出仍用 14 列口径）。
  3. **重排统计页面**：新增 `#careerSplitBar`（两段堆叠条）+ `#careerSplitLegend`；`careerKpiCard` 加第 5 个参数 `mini`（次要卡 `.career-kpi.mini`，小一号），KPI 分两档（主档 4 个黄底 + 次档 5 个）；`#careerSheetHint` 文案改成只讲统计口径 + 「数据只存在这台设备的浏览器里」；两侧表格从 3 列扩成 **4 列**（统计项 / 累计 / 占本侧 / 结构）并**按 `kind` 分组**（`td.career-group-cell` 组标题行，colspan=3，带组小计与组占本侧 %）；原「月度汇总」卡 + 「渠道覆盖」卡**合并进「📈 趋势 · 月度汇总」**一张（`careerCoverBox` 现在只剩覆盖那一行字）。新增 CSS：`.career-kpi.mini` / `.career-split-bar`（含 `>i.ticket`、`>i.overseas`）/ `.career-legend` / `.career-table td.career-group-cell`。
  - 测试：`smoke.cjs` 的 **8c** 补了 5 条（`careerSheetHint` 只提统计口径且**不许出现「登记表」**、堆叠条恰好两段 + 图例两侧的数、**「对外报表口径」整块已消失**、两侧表格按类别分组）、导入后的断言数字随之改成 `/=\s*累计\s*130/`；`verify.mjs` 加 1 条（导入JSON/清空本机两个按钮存在）。冒烟 **123 → 135**（其中 8f 10 条是上一提交的 JSON/清空测试）。
  - ⚠️ 这两个提交（JSON 导入/清空 + 本次重排）**都还没推**，`origin/main` 落后两个提交。
- 本轮：**客服生涯：身份筛选 + 指标详情 + 折叠面板 + SDk 工单拆三项**（用户要求）。`public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` 三个文件：
  1. **身份筛选**（`#careerScopeBar` 全部/工单/海外）：`careerStats(scope)` 接一个 scope，`careerSideTotal(rec, scope)` 决定每条记录算哪一侧的工作量，于是总览 KPI、趋势、月度、数据质量、汇总行全部跟着走；选某一侧时另一侧的统计卡 + 两侧占比条隐藏。身份存 `localStorage['careerScope']`（**第二个本机 key，不是 careerData、不走服务端**）。
  2. **指标详情**（新卡 `🔎 指标详情`）：范围（全部 / 工单侧 / 海外侧 / 逐项，含 SDk 四项明细）× 粒度（按日 / 按月）→ 5 张汇总小卡（总量 / 日均 / 期均或月均 / 最高 / 记录天数或月数）+ 柱状趋势 + 一张「期间 / 合计 / 日均 / 占总量」表；按日时柱状只画最近 90 个记录日，表格仍列全。取值 `careerDetailValue(rec, sel)`。
  3. **补录 / 粘贴导入改成折叠**：标题是 `button.career-collapse-btn`（带 `▾` 箭头 + `aria-expanded`），内容在 `#careerEditBody` / `#careerImportBody`，**默认 `display:none`**，`bindCollapse()` 绑定点开/收起。
  4. **工单统计的 CP后台 + 群维系 并进「工单/后台」**：`careerTicketKind` 改掉（只剩「工单/后台」「在线客服」「其他」三种，实际上只出现前两种）；顺带把海外侧的「海外CP后台工单」也归进「工单/后台」，免得它单开一个只有一行的组。**表格改成先按 kind 分组、组内按累计降序**（`CAREER_KIND_ORDER`），组标题不再重复出现。
  5. **海外 SDk 工单拆三项**：`DAILY_OVERSEAS_FIELDS` 的 `sdk` 换成 `sdk_mh`（梦幻）/ `sdk_ajs`（爱江山）/ `sdk_yl`（月光），**日报正文格式不变**（`careerSdkTotal()` 合并后仍写 `SDk工单：N例`，来访总计同样用合并值）；生涯侧新增 `CAREER_SDK_BREAKDOWN` 三项明细（在 `careerAllItems` 里、**不进 `CAREER_ITEMS`**，所以合计不重复计），海外侧表格最后一组展示、指标详情里可单独选、补录表单里可填（填了就同步 `ov_sso` = 三项之和）；`CAREER_OVERSEAS_LABEL_TO_KEY` 手工补 `'SDk工单' → 'sdk'` 以保住日报文本的往返导入。
  - 测试：`smoke.cjs` 加 **21 条**（海外表单 14 字段、SDk 三项各自留存、正文合并成 `SDk工单：12例`、工单侧只剩 2 个分组标题、SDk 明细 3 行、身份筛选 7 条、指标详情 5 条、折叠面板 4 条），**135 → 156**；`verify.mjs` 把「海外数值字段覆盖」改成 13 个（含 SDk 三项）、`careerStats()` 断言改成 `careerStats(scope)`，另加 6 条新断言（SDk 拆项 / 合并总量 / 明细不进合计 / 身份筛选 / 指标详情 / 折叠 / 工单分组合并）。
  - ⚠️ 本轮的 commit **也还没推**。
- 本轮：**客服生涯补运营口径：周维度 + 来源结构 + 异常日 + 活动峰值**（用户从「网易那份报告要哪些指标」里圈了这 4 项；`public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs`）：
  1. **🗓️ 周维度**（新卡 + `#careerWeeklyTable`）：`weekStartOf()` 按**周一为一周第一天**分组，列 = 周（周一～周日）/ 记录天数 / 总量 / 日均 / 最高单日 / **环比上周** / **同比（4 周前）**。**没有去年同周数据**，所以「同比」用「4 周前那一周」当代理（表下一行写明了）。最近的在最上面，表尾有合计行。
  2. **🧩 来源结构**（`#careerStructureBox`，放在「趋势 · 月度汇总」卡里）：按 `kind` 聚合画多色占比条 + 图例（`CAREER_KIND_COLORS` 顺序取色，`color:#fff` 写在行内免得深底看不清），下面一行 **Top3 集中度**（前 3 个单项及其合计占比）+「N 个来源大类、M 项有产出」。**跟着身份筛选走**。
  3. **🚨 异常日**：统计里算 `anomalyLine = μ + 2σ`（记录 <2 天或 σ=0 时不判定，只说明「记录太少/波动为 0」），超过的日子在 `#careerAnomalyBox` 里逐条列出「日期（值，几 σ）」，最多列 12 天；趋势条上异常日涂红（`.career-trend > span.anomaly`）。
  4. **活动峰值标注**：备注命中 `PEAK_RE = /活动|版本|开服|更新|维护|上线|联动|新服/` 的日子涂橙（`.peak`），`#careerAnomalyBox` 里也列出来。**触发方式是「补录 / 修正某一天」里写备注** —— 这是个隐式约定，别改关键词。
  - 测试：`smoke.cjs` 加 **9 条**（周维度表有周区间/环比/同比列 + 合计行；来源结构 5 段 + Top3；异常线 + 峰值块；假数据里把 2026-06-04 的备注改成「开服活动」→ 断言峰值被标出且趋势条上恰好 1 根 `.peak`），**156 → 165**；`verify.mjs` 加 4 条静态断言（周分组函数 + 周表、来源结构 + 配色、异常线 + PEAK_RE + 趋势条上色）。`AGENTS.md` 同步。
  - ⚠️ 这一条 commit 同样**还没推**（连同上面的身份筛选/指标详情/折叠/SDk 拆项一起）。
- 本轮：**整体换暗色主题（明日方舟 / 终末地 视觉语言）+ 客服生涯改成报表版式**（用户要求「更像专业的报表」「暗色系为主、眼睛舒服」）。只动了 `public/index.html` 的 CSS/HTML + 两处 JS 填充，**没有改任何业务口径与数据**：
  1. **`:root` 令牌整体翻成暗色**：页面底 `#090b0d`、面板 `#0e1216`、次级面 `#161b21`/`#1d242b`、侧栏 `#0b0e11`；文字 `#e9eef3 / #d5dde4 / #94a0ac / #66727e`（**不用纯白**，降低刺眼）；线 `#1d252c / #2b343d / #3d4854`；强调色统一成终末地黄 `#ffd60a`；圆角令牌全改直角（2/3/4/3px）；阴影改纯黑低透明。`body` 背景加网格线 + 两处极淡径向光斑，并设 `color-scheme: dark`（原生日期/下拉/滚动条也变暗）。侧边栏选中态由「深黄字」改成「黄字 + 左侧黄条 + 45° 菱形点」。
  2. **新增「暗色主题收口层」**（`<style>` 末尾，后置覆盖）：容器警示条纹顶条、卡片/模态框切角 `clip-path`、卡片黄竖条 + 更暗斜纹、按钮 hover 黄底黑字、输入框 focus 黄边光圈、表头深色带 + 斑马纹、侧边栏编号 `01…06`、滚动条直角。
  3. **客服生涯报表版式**：新增报表抬头（`WORKLOAD REPORT / 工作量统计报表` 英文 kicker + 标题 + 数据范围/口径 + 右上 5 格元数据：身份/记录天数/累计/日均/出具日期，`renderCareer()` 填）；卡片自动编号 `01…`；KPI 卡改等宽大数字 + 右上角刻度线；表格分组标题行黄字、合计行黄线；报表页关掉斜纹底。顺手把 `#e0e0e0`/`#ccc`/`#f8f9fa` 四处硬编码浅色换成令牌（拼豆工具栏、导入结果框、分隔线）。
  - 测试：`smoke.cjs` 加 **2 条**（报表抬头的 kicker/数据范围/口径、右上 5 格元数据），**165 → 167**；`verify.mjs` 加 **5 条**静态断言（暗色令牌值、浅色令牌已清除、暗色基底要素、编号体系、报表抬头 + 渲染时填充）。CSS 花括号平衡已核（333/333）。
  - ⚠️ **沙箱里没法截图验证**（`vision_html_screenshot` 找不到 chrome；Edge headless 因禁命名管道 `mojo platform_channel` 失败），所以暗色观感是按令牌逐项推演的 —— **上线后如果哪块对比度不合适，直接说哪一块，改收口层那一小节即可**。
- （补记，前面几条的正文见对应小节）`5ad7894` 换成**柔和白浅色主题** + 新增「📮 反馈模板」标签页（来源加企微）；`7b046e7` 加「自定义背景色」（侧边栏底部调色条，一版就废）；`8dd1c47` 把界面设置挪到**侧边栏抬头齿轮**（背景色 / 强调色 / 渐变，见「界面设置」小节）；`9009998` 修复**强调色选了没反应**——`themeMix(c, target, ratio)` 把 `{r,g,b}` 当数字算，`#aNaNaN` / `rgba(NaN,…)` 是非法颜色值、整条声明被丢弃，所以「像被取消了」；改成逐通道混，并加断言 + `isColor()` 逐条校验防复发。
- 本轮：**反馈来源「抖音在线」改名「抖音小店」+ 新增「乐缤纷CP后台」模板与来源**（用户：「抖音在线改成抖音小店，加个乐缤纷cp后台的反馈，格式是这样 / 乐缤纷 / 渠道： / 问题： / 角色ID： / 来源：乐缤纷CP后台」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. `FB_SOURCES` 第 1 项 `'抖音在线'` → `'抖音小店'`（默认来源 `fbSource` 同步改，HTML 里那片选择片也改了）；**旧的 `feedbackTplState` 里存的「抖音在线」认不出来就回落默认值**，不需要迁移代码。
  2. 新增 **第 4 个模板** `lebifen`「乐缤纷CP后台」（`FB_TEMPLATES`，排在常规游戏与内部工单之间）与 **第 12 个来源** `乐缤纷CP后台`（排在繁花CP后台与企微之间）。
  3. 输出**固定五行**：`乐缤纷` / `渠道：` / `问题：` / `角色ID：` / `来源：<选的来源>`（见下一条：输入格式后来按用户给的原文改过一次）。
  4. `fbSetTemplate`：选这个模板时**顺手把来源切成「乐缤纷CP后台」**（这行来源固定是它）；之后再点别的来源片，`来源：` 照旧跟着变。
  5. `fbMismatch` 给新模板加拦截：内容是内部工单。**没有**给常规/梦幻模板反向加「内容像乐缤纷就拦下来」——那会改变已有行为，先不动。
  - 测试：`smoke.cjs` 8h 加断言，并把来源片下标跟着改成 11（企微）、内部工单模板下标改成 3；`verify.mjs` 3e 加 2 条，来源数断言 11 → 12（引号 24 个）、并在断言里锁死 `!抖音在线`。
  - ⚠️ 顺手把 AGENTS.md 里过期的数改成实际值：冒烟 233/236 → **243**，`public/index.html` 约 12500 行 → **约 13200 行**（实测 13224 行、LF、无 BOM）。
- 本轮：**乐缤纷CP后台改成粘后台表格的行**（用户发来后台截图 + 复制出来的原文：「乐缤纷的反馈是复制的这样的」）。上一轮按「游戏日志」写的乐缤纷解析对不上真实输入，这次重写（`public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件）：
  - 真实输入（用户给的原文，制表符分隔、11 列）：`92930999⇥weChat (wechat)⇥2.1.7.62⇥问题反馈⇥没有显示也没有发掘币⇥2026-10-02 10:05:53⇥未查看⇥⇥⇥2026-10-02 10:05:53⇥回复 删除`，列序 = 账号 / 渠道 / 版本号 / 类型 / 问题 / 提交时间 / 状态 / 回复 / 回复人 / 回复时间 / 编辑。
  - 新增 `fbLebifenCells`（有制表符按制表符拆，否则按 2 个以上空格拆）/ `fbLebifenRows`（逐行解析）/ `fbLebifenText`（出一段五行）；**第 1 列当角色ID、第 2 列当渠道、第 5 列当问题**，`fbGenerate` 里对 `lebifen` 单独分支（**不再走 `fbBuildGameText`**，那个 `lebifen` 分支已删）。
  - **一次复制多行 → 每行一段、段间空一行**（用户选的：经常选中多行），提示写「生成 N 段」。
  - 复制时**带上表头行会跳过**（首列是「账号」或同时出现「账号」「渠道」）；**只复制了少数几列**（<5 列）时按内容认（数字账号 / `FB_LB_CHANNEL_RE` 命中渠道 / 最长那句当问题，`FB_LB_NOISE_RE` 排除表头词与状态词）。
  - 一行都认不出来 → **不生成**，提示「没认出乐缤纷后台的行：请把后台表格里复制出来的整行…」；`fbMismatch` 对乐缤纷只留「内容是内部工单」这一条（原来那条「游戏名带梦幻消除战」跟着游戏日志分支一起删了）。
  - `③ 粘贴原始字符串` 的说明与占位符补了乐缤纷的例子（`&#9;` 表示制表符）。
  - 测试：`smoke.cjs` 8h 改成 7 条乐缤纷断言（用户原文那行逐字比对 / 选模板时来源跟着切 / 一次多行出两段且段间空一行 / 带表头跳过 / 只复制三列也能认 / 认不出来不生成 / 内部工单被拦），并把内部工单模板的下标跟着改到 3；**240 → 243**。`verify.mjs` 3e 再加 2 条（`fbLebifenRows` 的制表符分列 + `cells[4]` 当问题 + 跳表头 + `join('\n\n')`、以及三个正则常量），**11 → 13**。
- 本轮：**反馈模板的来源按模板分（并且全都不留「电话」）+ 海外业务统计改成只存本机、删一项、加详情图表**（用户三件事一起提）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **来源删「电话」**：`FB_SOURCES` 从 12 个变 **11 个**（DOM 里的来源片也删掉那一颗）。
  2. **每个模板的来源各不相同**（新增 `FB_TEMPLATE_SOURCES` + `fbAllowedSources()` / `fbAllowedSource()`）：`menghuan` 8 个（去掉 爱江山 / 繁花 / 乐缤纷CP后台）、`changwu` 与 `gongdan` 11 个、`lebifen` 只有「乐缤纷CP后台」。`fbRenderChips()` 用 **`style.display='none'`** 藏掉不该有的片（不用 `hidden`，`.fb-chip` 自带 display）；换模板时来源若不在新列表里就落到**新列表的第一项**；`fbSetSource` / `fbLoadState` 都按这套校验；抬头「来源总数」按当前模板算。
  3. **海外业务统计去掉服务端**：删掉 `ovbizPushServer` / `ovbizSyncFromServer` / `ovbizManualSync` / `ovbizMergeData` / `ovbizRowSig` / `ovbizSyncState` / `ovbizSyncing` / 「🔄 同步服务端」按钮 / 懒加载后那次同步；导入与清空只调 `ovbizSaveCache()`（清空文案改成「只影响本机」，按钮改名「🧹 清空本机数据」）；`#ovbizSyncHint` 与 `#ovbizSheetHint` 文案改成「只存在这台设备的浏览器里 / 不上传服务端 / 换设备用导出CSV」。**换模板那套「三个人共用一份」的说明一并删掉**（顶部、运行、海外三处都改了）。
  4. **删统计项「邮件+SDK（猫旅馆物语）」**：`OVBIZ_ITEMS` 11 → **10**，`OVBIZ_ALIASES` 里那条「邮件+SDK」也删了；页面说明与逐项统计表标题都从 11 改成 10。⚠️ 客服生涯 `CAREER_HIDDEN_ITEMS` 里的同名项**没动**（那是登记表口径、只存档）。
  5. **加图表**：岗位总览卡里新增 **`#ovbizTrend`** 走势条（最近 30 个记录日，异常日 `.anomaly` 涂红、备注命中新加的 `OVBIZ_PEAK_RE` 涂橙 + `.career-legend` 图例）；新增整张 **「🔎 详情图表」卡**：`ovbizDetailOptions()` / `renderOvbizDetail()` / `ovbizDetailValue(day, sel)` → 5 张汇总卡 + 柱状（按日只画最近 90 个）+ 逐期表；`ovbizRender()` 末尾调它一次，两个下拉各绑 `change`，切标签页也重画。
  - 测试：`smoke.cjs` 8g 整节重写（**30 条**：加了「全程零请求 / 服务端没有这份数据 / 没有同步按钮 / 状态行与汇总行都讲只存本机 / 走势条 2 根且 peak 涂色 / 详情图表可选 11 个范围·默认 277·切按月→月均·切监控禁言→31」，逐项表断言改成 10 行且不含「邮件+SDK」），8h 加 2 条（来源片 11 个无电话、梦幻默认藏掉那 3 个来源、换模板来源保持 + 来源总数 8）；**243 → 248**。`verify.mjs` 3d 断言从「服务端共享」整段换成「只存本机 + 10 项 + 没有邮件+SDK + 15 个容器 + 详情图表 + 走势条上色」；3e 加「每模板来源表 + 按模板隐藏来源片」；静态断言 9/13 → **11/14**。
  - ⚠️ **`public/index.html` 里 `ovbizSyncHint` 这个 id 保留着**（承载「只存本机」那行说明），只是不再有同步语义 —— 别再据此以为还有服务端同步。
- 本轮：新增 **「🧋 下午茶」投票功能**（用户：「统计点什么奶茶和吃的，可以预设好店家，当天可以发起投票，不同设备上打开网站可以选择店家，支持多选，选择完不同的设备的结果会统计在一起，还可以分享投票的链接给其他设备，打开只有投票的页面」→ 先出方案、用户确认后开工，并在方案上加了「到当天 23 点就清除不保留」）。分 3 个提交：
  1. **`server.js` 加 `/api/vote/:key`**（GET 读 + 顺手清过期；POST 原子合并 `votes[voterId]`）：key 限 `^teaPoll_\d{8}$`、voterId 限 `^[A-Za-z0-9_-]{1,64}$`、shopIds 限数组（≤50、去重）；404 没发起 / 409 已截止 / 410 已过期 / 400 参数非法。**过期 = 北京时间当天过了 23:00（或日期早于今天）→ `delete data[key]`，惰性清理**（`isVoteExpired` + `beijingNow()`，服务器时区可能是 UTC 所以显式 +8）。`tools/smoke-server.cjs` 加 **16 条**（合并 / 改票不丢别人 / 非法参数 / 404 / 409 / 过期被真删 / 23:00 前不误删），**12 → 28**（后来又加了「截止时间」相关 7 条 → **35**）。
  2. **前端「下午茶」标签页**（`data-tab="tea"` / `#tab-tea`）：🍵 店家（存服务端 `teaShops`，只有店名 + 备注，可编辑/删除/导入导出 JSON）+ 🗳️ 今天的投票（多选「今天开哪几家」→ 写 `teaPoll_<今天>`，带 `shopNames` 名字快照、标题默认「M月D日 下午茶」、可选截止时间、分享链接与分享文案、截止 / 清空）+ ✅ 我要投（多选片 → POST `/api/vote`，本机 `teaVoterId` 一台设备一票，撤销 = 提交空数组）+ 📊 实时结果（只按店家计票数/占比/结构条/最热，**不显示谁投了什么**，可复制纯文本）。本机另存 `teaPollCache` 做离线兜底；页面开着时 20 秒自动刷新一次。
  3. **`?vote=teaPoll_YYYYMMDD` 只投票页**：启动最早期解析 query → `<html data-vote-only="1">`，CSS 藏掉 `.tabs`（侧边栏）/`#teaShopCard`/`#teaPollAdminBox`/`#teaReportHead`，只留投票页（单列大按钮，手机友好），并 **`if (!TEA_VOTE_ONLY)` 跳过启动那 9 个请求**；`teaPollKey` 用链接里的那一天。
  - 测试：`smoke.cjs` 新增 **8j 节 27 条**，并且**把 fetch mock 抽成 `makeFetchMock(store, log)`**（照真服务端实现 `/api/vote` 合并与过期清理），**另起第二个 jsdom 带 `?vote=` 打开**、与主 jsdom 共用同一份 `serverData` 来模拟「两台设备连同一个服务端」→ 断言只投票页藏了侧边栏/没发启动请求/能投，且**两台设备的票统计在一起**；**248 → 284**（后来加截止时间 → **296**）。`verify.mjs` 新增 **3g 节 10 条**静态断言（含 `server.js` 的 `/api/vote`、`data-vote-only`、分享链接、跳过 bootstrap）。
  - ⚠️ 口径记牢：**这是唯一走服务端的业务数据**（`teaShops` / `teaPoll_*`），跟 `careerData` / `overseasBizData` 只存本机相反；**23:00 后不留档**（连数据一起删，不是隐藏）；**投票里不存投票人姓名**。
- 本轮：**下午茶投票加「可设截止时间」**（用户：「投票要可以设置截止时间，截止后只展示投票结果无法继续投票，直到 23 点将其清除」）。改了 `public/index.html` + `server.js` + `tools/smoke.cjs` + `tools/smoke-server.cjs` + `tools/verify.mjs` + 本文件：
  1. **`poll.deadline` 从自由文本改成北京时间的 `'HH:MM'`**：`#teaPollDeadline` 改成 `type="time"`（前端 `teaDeadline()` 只认 `HH:MM`，格式不对当没设）；`teaStartPoll` 存 `deadline: dl`，**填了已经过去的时间会被拦下**（否则一发就「已截止」）。`teaRenderAll` 回填时也走校验。
  2. **到点 = 只读**（不是删）：新增 `teaClosedReason(poll)`（前端）/ `voteClosedReason(poll)`（服务端）—— `status==='closed'` → `'manual'`，`deadline` 到点 → `'deadline'`（`'HH:MM'` 字典序 == 时刻序，直接字符串比）；`GET /api/vote` 多返回 `closed` / `closedReason`；`POST` 到点返回 **409**（文案带 `HH:MM 截止`）。**数据一条不动，23:00 才由 `isVoteExpired` 惰性删掉**。
  3. **前端到点后只展示结果**：`#teaVoteOpenBox`（多选片 + 提交/撤销）整块 `display:none`，露出 `#teaVoteClosed` 的「🔒 已在 HH:MM 截止 —— 现在只能看下面的「📊 实时结果」…」；`teaSubmitVote` / `teaClearMyVote` 先挡（**不发请求**，提示「只能看结果」）；状态行写「进行中（HH:MM 截止，还有 …）」或「已在 HH:MM 截止（只展示结果）」；`#teaResultMeta` 与复制结果文案都带上截止说明。**`?vote=` 只投票页同样收起**（手机上打开就是只看结果）。
  4. **测试**：`smoke.cjs` 8j 加 **12 条**（`type=time` / deadline 入账 / 状态行 / 过去时间被拦 / 到点后收起 + 数据还在 + 结果照常 / 到点后前端不发请求 / 直接 POST 被 409 挡 / 改回未到点又能投 / 手动截止也是「只能看结果」+ 只投票页那 2 条），**284 → 296**；`smoke-server.cjs` 加 **7 条**（到点前 200 / 到点后 GET `closed:true,closedReason:'deadline'` 且数据还在 / 到点 POST 409 且没写进去 / deadline 写法不对当没设 / 手动截止 `'manual'`），**28 → 35**。mock（`makeFetchMock`）照服务端把 `closed`/`closedReason` 与 deadline 判定一起实现了。
- 本轮：**下午茶界面收干净 + 店家永不丢 + 去掉备注**（用户：「下午茶的预设店家要保留，不需要也被清除，店家那里的备注可以不用，下午茶的界面有点乱」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **店家换成 `{ id, name }`（备注整段拿掉）**：DOM 里删掉 `#teaShopNote`，表格只剩「店家 / 操作」两列（`colspan` 跟着改），`teaShopSave` / `teaShopEdit` / `teaNormalizeShops` 都不再碰 `note`（老数据里的 `note` 读进来直接忽略）；`teaChipRow` 的 title 改用店名。⚠️ 用户此前就说过「没有备注不影响」，这次是**明确要求删**。
  2. **店家管理收进折叠面板**：`<details class="card tea-shop-card" id="teaShopCard">`（**默认收起**，`summary` 上带「（N 家）」由 `teaRenderShops` 更新 + 「点开管理；一直保留，不会被清空」），配 CSS `.tea-sep`（虚线分隔「发起 / 管理」）与 `details.tea-shop-card > summary` 的展开箭头。
  3. **页面从 4 张卡压成 2 张 + 折叠**：主卡「🧋 今天的下午茶」= 上半 **我要投**（`#teaVoteOpenBox`，到点/手动截止整块收起）+ 虚线下面 **`#teaPollAdminBox`「发起 / 管理」** + `#teaPollStatus`；第二张「📊 实时结果」；店家排最后且默认收起。顺带删掉上一轮加的两行长提示、按钮文案缩短（「🚀 发起 / 更新」「⏹️ 截止」「🧹 清空票」）。⚠️ **只投票页仍然只藏 `#teaPollAdminBox`**，投票区照常在。
  4. **店家保证不丢**：新增本机备份 `localStorage['teaShopsCache']`（`teaSaveShopsCache` / `teaLoadShopsCache`）——`teaSaveShops` 与 `teaLoadShops` 都会写它；`teaLoadShops` 若发现**服务端一家都没有**而备份还在，就**自动用备份恢复并 POST 回服务端**（提示「已用本机备份恢复 N 家」）。⚠️ 只有「服务端空 + 备份非空」才恢复，用户主动删光不会被复活；另外 23:00 清的只是 `teaPoll_*`，`teaShops` 从来不参与。
  5. **测试**：`smoke.cjs` 8j 加 8 条（`<details>` 默认收起 / 没有备注输入框 / 表格两列 / 服务端店家不带 note / 本机备份写入 / 折叠标题带家数 / 服务端清空后用备份自动恢复 / 恢复提示；另加「投票被 23:00 清掉后 `teaShops` 原样还在」），**296 → 304**；`verify.mjs` 3g 加 2 条（备注整段拿掉 + 折叠面板；`teaShopsCache` 本机备份 + 自动恢复 + 吃纯店名数组），**13 → 15**。`smoke-server.cjs` 不变（**35**）。
- 本轮：**新增「SOP 助手」标签页（基于客服 SOP 的功能，一期）**（用户：「我想做一个基于客服sop的功能，具体可以怎样实现」+ 8 份内部文档；问完选了：**做进 index.html 的新标签页 / 手工骨架 + 之后加导入 / 服务端共享 + 给 sop 数据加口令 / 一期做「检索+处理卡、红线检查、信息清单→提单」**）。改了 `server.js` + `public/index.html` + `tools/sop-seed.cjs` + `package.json` + `tools/smoke.cjs` + `tools/smoke-server.cjs` + `tools/verify.mjs` + 本文件：
  1. **先把 8 份附件抽成文本看结构**（`tools/out/sop/`，gitignore，不入库）：`tools/out/sop-extract.cjs`（xlsx/docx/pptx 零依赖解包抽文本）+ `tools/out/xls-text.cjs`（两个 `.xls` 是 BIFF，只能粗糙扒文本）。得到：SOP docx 69 个二级场景 / 32 处「内部严禁」；后台话术 53·抖小·海外 三张表（122/136/49 行）；游戏问题处理流程按产品分页；客服规范总汇 38 页（含妖怪 855 行、攻沙 484 行行为对照表）。
  2. **服务端口令**：`server.js` 新增 `SOP_TOKEN`（环境变量）+ `SOP_KEY_RE = /^sop/i` + `denySop()` + 常量时间比较 `tokenEq()`；**只有 sop* 前缀的 /api/data 要口令**（头 `x-sop-token` 或 `?token=`），没配 `SOP_TOKEN` 一律 403；其它 key（work-bad_v2 / teaShops / teaPoll_*…）行为不变。`smoke-server.cjs` 起进程时带上 `SOP_TOKEN` 并加 7 条断言，**35 → 42**。
  3. **前端**：新标签页 `data-tab="sop"` / `#tab-sop`（侧边栏在「反馈模板」下面，复用 `.career-report-head` + 卡片样式，新增 `.sop-*` 一小段 CSS）：🔍 查场景（关键词/分类/渠道，命中 1 条自动展开；场景卡 = 流程/要收集/话术逐条复制/⚠️内部口径红框/升级/提单格式/依据）、🚩 红线检查（词表 + 正则，命中给原因与替换口径）、🧾 信息清单→提单文本（勾选 + 三要素 + 还差 + 提单字段）；数据优先级 = 本机导入 `sopBundleLocal` > 服务端 `sopBundle`（带口令）> **内置示例 `SOP_DEMO`（8 场景，去掉姓名/电话）**；「⚙️ 数据与口令」里填口令、粘贴导入/复制 bundle。
  4. **数据**：完整 bundle（19 个场景 + 12 条红线，从文档整理、姓名脱敏）写到 `tools/out/sop/bundle.json`（**gitignore，不入库**），`npm run sop:seed`（`tools/sop-seed.cjs`）读它 POST 到 `/api/data/sopBundle`（要 `SOP_TOKEN`）。
  5. **测试**：`smoke.cjs` 新增 **8k 节 23 条**（标签页/来源/容器/默认入口/命中展开/订单号与话术/内部口径标出/复制话术/搜不到给提示/分类筛选/红线命中两处并给替换/干净话不误报/清空/清单生成文本/复制/导入 bundle 生效并推服务端），**304 → 327**；`verify.mjs` 3h 8 条静态断言。`npm run verify` 全绿（327 / 42 / 169）。
  6. ⚠️ **二期（用户也勾了但没做）**：各游戏后台行为对照表、合区查询、常用语库、xlsx 自动导入 —— `合区表.xls`/`全部常用语.xls` 得先另存 `.xlsx`。
- 本轮：**SOP 助手加页面加密门 + 处理流程改成步骤条**（用户：「SOP 助手加密使用，设备首次进入该功能要输入『客服冷静』，账号密码信息不保留，流程可以用更直观的形式呈现」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **加密门**：`const SOP_PASS = '客服冷静'` + `let sopUnlocked = false`（**只在内存**）；`#sopLockCard`（🔒 + `#sopPassInput` type=password + 进入 + 提示）与 `#sopBody`（三个功能卡 + 数据卡）互斥显示，由 `sopApplyLock()` 切换、`sopUnlock()` 校验；**锁着不发 `sopBundle` 请求**（`sopInit()` 先判锁）；口令与输入**不写 localStorage / sessionStorage / 服务端**，成功后清空输入框，所以每次刷新都要重输。
  2. **流程直观化**：处理流程渲染成 `.sop-steps` 竖版时间轴（编号圆点 `sop-step-n` + 正文 `sop-step-x`，竖线 `li::before`、末项隐藏），要收集渲染成 `.sop-needchip` 小片；内部口径仍是 `.sop-internal` 红框。
  3. **测试**：`smoke.cjs` 8k 加 10 条（锁屏/不解锁不发请求/错口令清空/空口令提示/对「客服冷静」才进/成功后清空输入/口令不在本机存储里/步骤条编号 1·2/要收集小片 ≥3），**327 → 337**；`verify.mjs` 3h 加 2 条（加密门实现 + 步骤条与小片），**8 → 10**。`npm run verify` 全绿（337 / 42 / 169）。
- 本轮：**处理流程换成五环节思维导图（点环节出这一步的话术）+ 「数据与口令」写清用法**（用户：「处理流程可以用思维导图表示，详细参考客服问题流程文档里的流程图，点击不同环节可以出现对应的几个话术，数据与口令要怎么使用」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **导图**：场景卡的「处理流程」按 SOP §2.1 主流程画成 **提交 → 核实 → 处理 → 登记 → 回访** 五环节（`SOP_FLOW`），左边场景名、右边五条分支带连线；顶部再加一条 `提交 → 核实 → …` 的闭环小片。**点任一环节 → 下面 `#sopStageScripts` 列出这一步的步骤 + 该说的几句话术（可单条复制）**，流程图与导图里的该环节同时高亮。
  2. **映射**：`sopStageOfStep()` 用每个环节的 `strong`/`weak` 词表打分（权重 2 / 1，同分取靠前环节，0 分落「处理」）；话术按 `tone` 走 `SOP_TONE_STAGE` 挂环节。用真实 bundle 31 个场景跑过一遍分布（提交 21 / 核实 43 / 处理 46 / 登记 9 / 回访 6 步），个别场景某环节没有专属话术时明确写「这一步没有单列话术 —— 先用整卡话术」并列出整卡话术，不硬凑。
  3. **删掉旧步骤条**（`.sop-steps` / `.sop-step-n` / `.sop-step-x`）与对应 CSS，换成 `.sop-flowline` / `.sop-mind*` / `.sop-stage-scripts`（0 步 0 话术的环节 `.sop-mind-dim` 变淡）；「要收集」小片与内部口径红框不动。
  4. **数据与口令**：卡里补了 ①②③④ 使用说明（口令 = 服务端 `SOP_TOKEN`，**不是**解锁口令「客服冷静」；只存本机；403 回落内置示例；本机导入/复制备份），并新增状态行 `#sopDataStatus`（`sopDataStatus()`，`sopLoad` / 导入 / 保存口令后刷新）显示「口令已填/未填 · 数据来自 X · 服务端 key sopBundle」；403 提示文案也改成「口令没填 / 填错，或服务端没配 SOP_TOKEN」。
  5. **测试**：`smoke.cjs` 8k 换成导图断言（5 环节小片 + 5 环节节点 + 导图挂步骤 + 默认提示 + 点「核实」出步骤与可复制话术 + 双向高亮 + 换「处理」跟着换 + 环节话术复制）+ 2 条数据与口令（卡里说明、状态行），**337 → 345**；`verify.mjs` 3h 由 1 条步骤条断言换成 4 条（分组函数 / 导图结构 / 连线与高亮 / 数据与口令说明），**10 → 13**。`npm run verify` 全绿（345 / 42 / 169）。
  6. **顺手**：`tools/out/sop/bundle.json`（gitignore）里补了 13 个产品专项场景 + 1 条红线（来自附件《梦幻消除战》《唱全明星》SOP），`version: 2`，19 → **31 个场景**；要上线得用户自己 `npm run sop:seed`（要 `SOP_TOKEN`）。
- 本轮：**SOP 加常用语库 + 话术可编辑 + 版面放松；海外日报把 FB 拆成梦幻/月光**（用户：「话术参考一下这个文件，后续要可以添加修改已有的话术，整个 SOP 功能页面字有点多和紧凑，能不能弄个更容易看的样式，海外客服的日报增加月光的 fb，数据统计单独，不合并在原有的梦幻 fb 中」+ 附件《全部常用语.xls》）。改了 public/index.html + tools/smoke.cjs + tools/verify.mjs + 本文件：
  1. **常用语库**：bundle 加 phrases[]（id/cat/tone/text），SOP 标签页新增「💬 常用语库」卡：关键词搜索 + 14 个分类片 + 复制/新增/改/删；默认只报「共 N 条」不铺满。数据来自《全部常用语.xls》（老 BIFF，先用 tools/out/xls-text.cjs 扒出可读句子，再人工整理成 57 条写进 gitignore 的 tools/out/sop/bundle.json，version 3）；仓库里的 SOP_DEMO 只放 3 条通用口径。
  2. **话术可编辑**：场景卡每条话术加 ✏️ 改 / 🗑 删、「＋ 加话术」；与常用语库共用编辑框组件 sopEditHtml；保存走 sopScriptSave/sopPhSave → sopPersist（写 localStorage sopBundleLocal + 尝试带 x-sop-token 推服务端），抬头来源自动变「本机导入」。
  3. **版面**：.sop-block 卡片化（边框/浅底/内边距 + 标题黄细条）、.sop-script 独立小卡、行高 1.7 → 1.9，提单格式与依据条款折进 details.sop-fold（默认收起），常用语库默认不展开 —— 就是「字少一点、松一点」。
  4. **海外日报 FB 拆分**：DAILY_OVERSEAS_FIELDS 把 fb 改名「FB·梦幻（来访）」并新增 fb_yl「FB·月光（来访）」（表单 14 → 15 字段）；日报正文改成「FB·梦幻：N例 / FB·月光：N例」两行、来访总计两项都算；CAREER_OVERSEAS_ITEMS 拆成 ov_fb（海外FB·梦幻）/ ov_fb_yl（海外FB·月光）两项（海外侧 10 → 11，合计 39 → 40）；粘贴导入的日报标签映射兼容旧的「FB：」（归梦幻），CAREER_IMPORT_ALIASES 加了「海外FB（全产品）」→ov_fb、「海外FB·月光」/「月光FB」→ov_fb_yl。海外业务统计（周报表）不动，仍是「海外FB（全产品）」一列。
  5. **测试**：smoke 8c 字段数 14 → 15、月光FB 填 2（当日 68 → 70、海外 51 → 53，后续 130/134/72 一并对齐成 132/136/74）+ 新增 2 条（月光FB 单独入账不并进梦幻FB、日报正文两行），8k 加 14 条（话术编辑 7 + 常用语库 7），**345 → 361**；verify 3h 加 4 条（常用语库 / 话术编辑 / 落盘 / 版面），**13 → 17**，并把 3b 的数字改成 14 字段 / 11 项 / 29+11=40。npm run verify 全绿（361 / 42 / 169）。
- 本轮：**按用户要求把 SOP 的「🧾 信息清单 / 提单文本」整块拿掉**（用户：「信息清单 / 提单文本这一块可以不要」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **删掉整张卡**：`#sopNeedBox` / `#sopFormBuildBtn` / `#sopFormCopyBtn` / `#sopFormOut` / `#sopFormHint` 全去掉，连同 `sopRenderNeed()`、`sopBuildForm()`、`sopCopy()` 三个函数和两处 `setClick` 绑定（`sopOpenScene()` 里那句 `sopRenderNeed(s)` 也删了）。⚠️ `sopCopy()` 只被这块卡用过，所以一起删；`teaSetHint` 仍在用，别动。
  2. **保留的**：场景卡里的「提单格式（折叠）」和「依据条款（折叠）」照旧 —— 用户只砍那块卡，不是砍提单信息；「要收集」小片也还在。
  3. **测试**：`smoke.cjs` 8k 把原来 4 条清单断言（列清单 / 生成文本含已收集 / 含还差与提单字段 / 复制给提示）换成 2 条（**这块卡已经拿掉** —— 那几个 id 都取不到、`body` 里也没有「信息清单」字样；**提单格式仍在场景卡里**），容器断言去掉那两个 id、加上 `sopPhList`，**361 → 359**；`verify.mjs` 3h 的容器/按钮/函数断言同步改成「这些 id 与函数**不该存在**」，仍是 17 条。`npm run verify` 全绿（359 / 42 / 169）。
- 本轮：**SOP 锁屏口令框打不进中文 → 改成 `type="text"` + CSS 遮蔽**（用户：「一开始的口令不能输入中文了」）。
  1. `#sopPassInput` 从 `type="password"` 改成 **`type="text"`**（password 类型在部分浏览器/输入法下会挡中文上屏，导致「客服冷静」打不进去），并加 `-webkit-text-security: disc` / `text-security: disc` 把字符遮成圆点（保留「看不出输入内容」的观感；不支持该属性的浏览器退化成明文，可接受）。placeholder 改成「输入使用口令（可用中文输入法）」。
  2. ⚠️ **别再改回 `type="password"`** —— 冒烟与静态断言都锁了：`smoke.cjs` 8k 里有一条「口令框用 text」，`verify.mjs` 3h 断言 `id="sopPassInput" type="text"` + `-webkit-text-security: disc` 且不存在 `type="password"`。
  3. **测试**：smoke **359 → 360**（8k 53 → 54），verify 3h **17 → 18**。`npm run verify` 全绿（360 / 42 / 169）。

- 本轮：**SOP 常用语库按用户自己分好的问题分类重建（238 条 · 22 类，带标题）+ 场景卡出「相关常用语」分类片**（用户：「可以把常用话术直接按我分好的问题匹配进去吗」—— 指《全部常用语.xls》里「分类名称」那 22 类）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **数据重建**：`.xls`（BIFF8）改用 SheetJS 读（`G:\work-bad\node_modules\xlsx`，`npm i xlsx@0.18.5 --no-save` 装的，`node_modules/` 已 gitignore）→ `tools/out/sop/xls-rows.cjs` 导行 → `tools/out/sop/rebuild-phrases.cjs` 重建 `bundle.phrases`：**238 条 / 22 个问题分类**，每条 `{id, cat, title, tone, text}`（`cat` = 原表「分类名称」、`title` = 原表「标题」），`version: 4`。上一轮那份「人工整理 57 条」作废；`tools/out/xls-text.cjs`（盲扫文本）只作兜底，**别再用它当数据源**。
  2. **场景 ↔ 问题分类**：新增 `SOP_PH_CAT_RULES`（按场景 `cat` 映射：账号信息 / 充值与退款 / 封禁与处罚 / 游戏问题 / 发票 / VIP 与运营 / 群维系 / 交接与升级）+ `SOP_PH_PRODUCT_CATS`（梦幻消除战→梦幻常规、唱舞全明星→唱舞常规）；`sopPhCatsForScene()` 先过滤再出片（库里没有的分类不出）。场景卡多一块「💬 相关常用语（按问题分类）」，点分类片 → `sopPhGoCat(cat)` 把常用语库筛到那一类并 `scrollIntoView` 滚过去。
  3. **库里带标题**：搜索 blob 改成 标题 + 正文 + 分类 + 语气；每条卡显示「分类片 + 标题 + 正文」；编辑框多一个「标题」输入 —— `sopEditHtml(kind, idx, cat, tone, text, title)` 签名变了（改调用点记得带第 6 个参数）。`SOP_DEMO` 那 3 条示例也按这套分类改（退款 / 询问信息 / 安抚）。
  4. **测试**：`smoke.cjs` 8k 新增 3 条（场景卡按问题分类出分类片 / 点分类片 → 常用语库自动筛到那一类 / 筛出来的条目就是这一类），**360 → 363**；`verify.mjs` 3h 加 2 条（`SOP_PH_CAT_RULES` + `sopPhCatsForScene` + `sopPhGoCat` + `data-sop-phgo` + `.sop-phchips`；`title` 字段与 6 参数签名），**18 → 20**。`npm run verify` 全绿（363 / 42 / 169）。
  5. **要上线得用户自己来**：Render 里那个环境变量的 **KEY 现在叫 `workbad`，服务端只认 `SOP_TOKEN`** —— 要么改名、要么再加一个同名值的 `SOP_TOKEN`；之后 `SOP_TOKEN=xxx BASE_URL=https://work-bad.onrender.com npm run sop:seed` 把 v4（238 条）推上去。没推之前页面只在「本机导入 / 内置示例」之间切。
- 本轮：**删掉 SOP 页面 + 客服生涯 / 海外业务统计去文字化 + 全站「更直观更实用」**（用户：「删除sop功能页面，优化客服生涯和海外业务的数据统计，尽量避免大量文字堆砌。整个网站的ui设计以更直观，更实用的方向进行优化」）。改了 `public/index.html` + `tools/smoke.cjs` + `tools/verify.mjs` + 本文件：
  1. **SOP 页整块删除**：侧边栏按钮、`#tab-sop` 页面、那段 `.sop-*` CSS、`SOP_*` 常量 / `SOP_DEMO` / `sopXxx()` 全部函数（约 800 行 JS）、事件绑定全部移除；`git diff --numstat` 是纯删除，没有整篇重排。**服务端 `SOP_TOKEN` 口令关与 `npm run sop:seed` 保留**（数据仍在服务端 / 本机 bundle，含内部口径不能裸奔）。测试改成「断言它不该存在」：`smoke.cjs` 8k 由 57 条 → **2 条**（无入口 / 全页无 sop 字样），`verify.mjs` 3h 由 20 条 → **4 条**（页面无 sop / 无死代码 / 服务端口令关仍在 / seed 工具留着）。冒烟 **363 → 308**。
  2. **统计页去文字化**：新增 `statChip` / `statChips` helper 与 `.stat-chips` / `.stat-chip` / `details.stat-fold` / `.card-sub` 一套样式 —— 原来成段的「工单侧 X + 海外侧 Y = 累计 Z；日均…；数据只存在这台设备…」改成**芯片条**；来源结构 / 异常日 & 峰值 / 数据质量 / 覆盖 / 海外逐项 Top3 / 海外异常日与备注全部芯片化；卡片标题那一整句 `hint-text` 压成 `.card-sub` 副标；「日期怎么认 / 三种格式怎么粘 / 同比为什么用 4 周前」折进 `details.stat-fold`。
  3. **更好用**：两个统计页顶部加**吸顶页内跳转条**（`.jump-bar` / `.jump-chip` + `bindJumpBar()`，`data-jump` 指向卡片 id，含 `scrollIntoView` 判空）；`.career-scroll` 里的宽表**表头吸顶 + 首列吸左**；反馈模板 / 下午茶 / 日报预览的说明文字同样压成 `.card-sub` + 折叠。
  4. **测试**：`smoke.cjs` **308 项全绿**（唯一要改的是「异常线 μ+2σ」那句必须继续出现在 1 天数据的兜底文案里）；`verify.mjs` 4 条 SOP 断言 + 花括号/CSS 平衡全绿。`npm run verify` 全绿（**308 / 42 / 169**）。
  5. ⚠️ 视觉是**推算的**（这台机器截不了图）：芯片换行、吸顶跳转条、粘性表头需要在浏览器里 `Ctrl+F5` 后瞄一眼，挤了就说一声。
- 本轮：**按用户贴的 GM 玩家查询页快照核对四张映射表**（用户：「根据以下网页代码，检查并更新映射」）。只改了 `public/index.html` 的常量表 + 本文件：
  1. **来源映射 / 活动类型映射：本来就一致，没动**。`opFrom`/`from` 的 1–257（页面本身没有 52）共 256 条与 `DEFAULT_SOURCE_ID_MAP` 逐条相同；39 个活动板块（PASS卡 / 绒绒大冒险 / … / 体力排行榜）与 `DEFAULT_ACTIVITY_TYPE_MAP` 相同。
  2. **卡包表**：`PACK_NAME_MAP` 里 152/154/156/158/160 由「N星大百戏锦囊」改成页面官方「N星百戏大锦囊」，161 由「5星超大百戏锦囊」改成「5星百戏超大锦囊」；另补 170–172「卡牌必得卡包展示」。**霞光 / 幻狐 保持手写风格**（已定语义 3，测试也锁着）。
  3. **物品名表**：补 419 pass卡点 / 783 装饰配套火锅 / 804 孔明灯积分 / 997 茶楼经营簿茶壶 / 4105004 布娃娃·秋婉 / 4105005 布娃娃·清露；修正 769 松鼠精地块积分、782 装饰松鼠精、784 装饰配套喜羊羊，以及 **799/800 瑶池觅宝「奖励分数 / 竞速积分」原本对调**。
  4. ⚠️ 没做全量的物品名对账（1768 条 vs 页面几千条）：要全量得把页面存成 `tools/fixtures/player-page.html` 跑 `npm run build:data`。本轮只抽核了页面里能看到的 137 个 id。
  5. **测试**：常量表改动不影响任何断言（幻狐/霞光的断言未受影响），`npm run verify` 全绿（**308 / 42 / 169**）。
- 本轮：**删掉油猴助手 + 加三个小功能（归档体检 / 增量导入 / 高频回复）**（用户：「漏登记提醒，增量导入可以有。工单回复这个不用保存玩家的openid，而是识别该设备生成或者复制的话术最多的几个，自动归类成常用回复。如果有新的话术使用增多，则也可以加进去，至多十条。油猴助手要删了。」）。改了 `public/index.html` + `tools/verify.mjs` + `tools/smoke.cjs` + `package.json` + 删两个文件 + 本文件：
  1. **油猴「反馈提取助手」整份删除**：`public/gemjy-openid-helper.user.js`、`tools/test-openid-helper.cjs` 从仓库移除；`package.json` 去掉 `test:helper`，`verify` 链里的 `node --check` 与单测两段也去掉 —— `npm run verify` 现在 **5 段**（静态 → 语法 → 冒烟 321 → 挂起 → 服务端 42）。线上 `/gemjy-openid-helper.user.js` 部署后 404（装过的人脚本还在，只是不再更新）。
  2. **归档体检（漏登记提醒）**：客服生涯总览卡加 `#careerAuditBox`，`renderCareerAudit()` 看最近 7 天（不含今天）哪几天没记录，出「漏登记 N 天」+ 日期芯片；齐了出「最近 7 天都归档了」。
  3. **增量导入**：海外业务统计加「📌 只导入新日期」（`ovbizImportNew()`）—— 本机已有那天的整段跳过，提示「增量导入 N 行 · 跳过 K 行」；状态行多一片「最新数据到 YYYY-MM-DD」。
  4. **高频回复**：工单回复标签页新增卡片，`replyTopTrack()` 在「生成」与「复制」时各记一次，按次数排序**只显示 10 条**，可复制 / 删 / 清空；数据只写 `localStorage['replyTopUsage']`，不存 openid、不认玩家、不走服务端。
  5. **测试**：`smoke.cjs` 新增 **8l 节 13 条**（生成记一次 / 复制也算 / 按次数排序 / 删一条 / 清空回空态 / 全程不发请求 / 归档体检有提示 / 增量导入只进新日期 / 同一天再点不重复 / 状态行最新日期），**308 → 321**；`verify.mjs` 新增 **3i 节 5 条**静态断言（高频回复实现与只存本机、归档体检、增量导入、油猴脚本已删干净）。`npm run verify` 全绿（**321 / 42**）。
- 本轮：**客服生涯加「🗓️ 排班休息」**（用户：「客服生涯加个小按钮进去可以设置当月排班休息的情况，这样数据统计时可以不计算休息的天。」）。改了 `public/index.html` + `tools/verify.mjs` + `tools/smoke.cjs` + 本文件：
  1. **面板**：工具条按钮 `#careerRestBtn` 展开 `#careerRestCard`（默认 `display:none`）—— 月份 `#careerRestMonth` + 整月方格 `#careerRestGrid` + 「周末全休」「清空本月」；点格子切换休息，`.career-rest-day.rest` 高亮并显示「休」。
  2. **存储**：`localStorage['careerRestDays']`（`YYYY-MM-DD` 数组），只存本机、不进 `/api/data`。
  3. **口径**：`careerStats()` 里读 `careerRestSet()` —— 断档改由 `gapWorkDays()` 只数工作日；连续记录遇到「中间全是休息日」不算断；新增 `restDays` / `dutyDays`（在岗 = 区间 − 休息），KPI 与数据质量芯片都显示。`renderCareerAudit()` 也跳过休息日（改成「休息 N 天（不算漏登记）」）。
  4. **测试**：`smoke.cjs` 新增 **8m 节 15 条**（默认收起 / 展开 / 月份默认当月 / 整月格子 / 标 6/4 休息 → 断档 1→0、在岗 2 天、localStorage 记录 / 再点取消 / 周末全休 8 天 / 清空本月），**321 → 336**；`verify.mjs` 新增 **3j 节 3 条**静态断言。`npm run verify` 全绿（**336 / 42**）。
- 本轮：**全站操作与统计页可读性重构**（用户：「整个网站的功能操作优化一下，希望可以更直观方便的使用。生涯和业务的统计还是不够直观，参考网易或者鹰角，影视飓风的设计」）。改了 `public/index.html` + `tools/verify.mjs` + `tools/smoke.cjs` + 本文件：
  1. **统计页改「分段导航」**：客服生涯 4 段（总览 / 逐项明细 / 趋势与分析 / 数据与补录）、海外业务 3 段（总览 / 逐项明细 / 导入与导出）—— 一屏只看一段，不再是一条长滚动；顶部 `.seg-bar` 吸顶、带 01/02/03 编号与黄下划线，切标签页自动回「总览」。
  2. **删掉旧的页内跳转条**（`.jump-bar` / `.jump-chip` / `bindJumpBar()` 全部移除），机制换成 `data-seg-card` + `.seg-on`（内联 display 仍优先，排班面板与身份隐藏照旧）。
  3. **一句话摘要**：总览最上面一行大字读完结论（累计 / 日均 / 最高单日 + 日期 / 在岗·区间·休息 / 最新数据日），没数据时给一片引导芯片。
  4. **工具条收拢 + 视觉小改**：客服生涯只留归档与排班休息两个主按钮，导出/导入/清空折进「⋯ 更多」；KPI 卡左侧加细强调条、表格首列加粗、行高收紧。
  5. **测试**：`smoke.cjs` 新增 **8n 节 10 条**（4 段 / 3 段 / 默认总览 / 切明细 / 切数据 / 摘要文案 / 「⋯ 更多」里 4 个按钮 / 海外段位），**336 → 346**；`verify.mjs` 新增 **3k 节 3 条**（分段机制 + 旧跳转条已删 + 摘要 + 收拢），并删除旧 jump-bar 的断言。`npm run verify` 全绿（**346 / 42**）。
- 本轮：**订单日志换成新格式**（用户 2026-11：「订单日志的数据格式更新了，现在是这样，优化一下识别逻辑」）。新格式一条订单 = 「表头行（订单ID / UID / `109 - 随机订单` / 数量 / 棋子名 … / `20906 - Lv.6 - 翡翠平安锁`）+ 若干奖励行（`名字 x 数量 [来源]`）+ 状态行（`2026-11-16 11:03:28 完成 2026-11-16 18:17:36`）」，旧的「整段 `split('\t')` 取固定下标 + 从原文截位置」直接认不出。
  1. **`parseOrderLog` 重写**（`public/index.html`）：按行分块（状态行 = 含 完成/删除/创建/过期 且带时间 → 一块一条订单），第一行当表头、其余当奖励行；订单类型从 `109 - 随机订单` 这种「id - 名字」里取（旧版直接一个「普通订单」也认）；棋子优先 `id - Lv.N - 名字`（只留名字），表头里的纯中文列（如「宫玉琢」）也算棋子；奖励行按 `名字 x 数量 [来源]` 拆（前面的奖励组 id / 纯数字列先剔掉，行尾的来源说明不混进名字）；状态行第一个时间 = 接单、最后一个是完成时间。
  2. **时间戳不再被「：」规则污染**：默认奖励替换规则会把 `:` 换成 `：`，连带把「18:17:36」变成「18：17：36」；新增 `applyAllConversionsKeepTime()`（时间戳先打占位、转完再放回），智能粘贴与「订单日志（上传）」两条路都改用它。
  3. **兼容**：旧的一行式写法（`创建 完成 时间 普通订单 是 时间 10101 竹子 10`）仍然出话术（状态按 完成 > 删除 > 创建 > 过期 取终态）；一次贴多条按状态行切成多句。
  4. **测试**：`tools/smoke.cjs` 新增 **2e 节 5 条**（新格式整段出话术 / 棋子只留名字 / 6 条奖励数量都对 / 行尾来源说明不串进名字 / 旧格式仍认 + 两条粘一起出两句），冒烟 725 → **730**。
- 本轮：**按用户截图再校准订单日志 + 好评奖励的识别**（用户：「好评奖励和订单日志都没能正确识别生成话术，订单日志的字段识别错了」）。
  1. **订单日志的列序**（GM 订单表）：`ID / 订单ID / 订单类型 / 措施 / NPC / 宝箱订单 / **订单需求（一格可能多行棋子）** / 难度分 / **订单奖励（多行）** / 过期 / 创建 / 日志来源 / 创建时间`。
     - **棋子只认「id - [Lv.N -] 名字」**（`pieceNameOf`），含「订单」二字的一律不算（那是订单类型）；**NPC 名字（旺财）不再被当棋子** —— 旧逻辑把表头里的纯中文列都收进棋子，所以出现过「提交旺财，蝶恋花头簪完成订单」。
     - 「订单需求」的第二行（`20509 - Lv.9 - 百花提篮灯`）以前落到奖励行里、被拼成「20509 - Lv.9 - 百花提篮灯: 1」；现在识别成棋子（`pushPiece`），奖励侧遇到它直接跳过。
      - **同名奖励**（用户 2026-11：「奖励的装饰积分会合并计算，尽量不要」+ 同月「订单识别生成的话术又把奖励给合并了」）：一个名字下①**只有一种数量 → 数量 × 次数**（9 行 `玉叶子 x 1` 写「玉叶子：9」）；②**出现好几种数量 → 各出一条、不合并**（火锅积分 200 / 53 / 105 就出三条）。⚠️ **别再用「按名字累加」的 Map**（那是用户明确撤掉的），也**别退回去「完全相同的名字:数量才去重」**（那样玉叶子只剩 1 件）。
     - **不标订单名**（用户 2026-11：「算了，不标这个了」）：（鹦鹉订单） / （旺财订单） 这类标注**已整段撤掉**，话术就是 在…提交<棋子>完成订单，获得<奖励>；订单类型只用来认「过期」那句（orderType 还会从奖励行里扫，免得类型夹在中间时认不出），**NPC 名字依然不会混进棋子**。
     - 老的「一行式」写法没有棋子 id，仍然用「表头纯中文短列」兜底当棋子（只在 `bodyLines.length === 0` 时生效，新版不会把 NPC 认成棋子）。
  2. **好评奖励新格式**：`20504 / 20505 / 下一轮次: 超级 / 下一轮次开始时间: … / 下一轮次结束时间: … / 超级刷新状态: 是 / 领取时间`。
     - **纯数字行按 `itemNameMap` 换成棋子名**（20504→椭圆灯笼、20505→方形灯笼），以前直接判「未解析到有效奖励数据」。
     - 说明行（`轮次|开始时间|结束时间|是否|状态|刷新|解锁`）统一跳过，取「最后一列」当候选；时间取没有被说明行带走的那条，实在没有就兜底用任意时间。
     - 「超级」判定放宽成 `/轮次[:：]\s*超级/`（新版只写「下一轮次: 超级」）。
     - 好评奖励与订单日志的话术都改走 `applyAllConversionsKeepTime()`，**时间戳里的冒号不再被「：」规则污染**。
  3. **测试**：`tools/smoke.cjs` 2e 扩到 9 条（新增「订单需求一格两行棋子 + NPC 在列里 + 火锅积分合并」的真实表格样例）、新增 **2f 节 2 条**（只给 id 的好评奖励 / 说明行不串进话术），冒烟 730 → **737**。
- 本轮（2026-11 再来一遍）：**订单日志 / 七日任务按新格式再校准 + 后台快照整理**。
  1. **订单日志「一行多条奖励」**：新格式里 `难度分` / 奖励组 id 会跟奖励挤在同一行前面（`22⇥玲珑糕点 x 3`），一行也可能挤两条（`铜钱 x 54 好评点 x 1`）。`absorbRewardLine` 改成**从前往后循环收 `名字 x 数量`**（收完就 return），收完剩下的尾巴仍是来源说明（`灶神显灵` / `主题装扮` / `49探险活动棋盘`）→ 不进名字、也不当奖励。用户这次贴的原文（`107 - 好感度订单` / NPC `稚子` / 两行棋子 / 难度分 22）已进 smoke 2e，出话术 = `在2026/11/18 08:22:52提交芙蓉糕、圆灯笼完成订单，获得玲珑糕点：3，日铸雪芽茶：1，火锅积分：14`。
  2. **七日任务进度日志多了「任务需求」列**（用户 2026-11：「七日任务的任务需求数量以复制的日志文本为准，比如这个 … 3114 ⇥ 收集27000个铜钱 9233 9551 1 1」）：
     - `SD_LOG_ALIASES` 加 `任务需求 / 任务需求数量 / 需求 / 需求数量 → demand`；`SD_LOG_ORDER` 变 9 列（demand 在 id 后），老的 8 列留在 `SD_LOG_ORDER_LEGACY`，`sdLogOrderFor(cells)` **按第 5 格内容自动挑列序**（数字 /「-」= 老版）。`sdParseRows` 的 `order` 参数现在也接受**函数**（`typeof order === 'function' ? order(cells) : order`），表的 `task` 那条路还是传数组。
     - `sdParseDemand()` 从需求里取数（`2.7万` 也认）；话术的**任务名与目标都优先取日志**（`收集27000个铜钱` + `27000`），`SD_TASK_DEFAULT` 的目标只作兜底。
     - ⚠️ **「± 一期」估出来的那一行不能乱借**：3114 不在表里时会估到 2799（差 315 = 9 期），于是天数变「第7天」、目标变 24000。现在 `usable = !dm || exactOf(id) || 表里目标 === 日志数量`，对不上就只留 `row = {}`（天数落「未标天数」、达成时奖励落「可领取活动奖励」），但进度 / 目标 / 还差照日志算。
     - `SD_SCHEDULE` 补 **38 / 39**（`38|2026/11/16 8:00~2026/11/25 7:59`、`39|2026/11/23 8:00~2026/12/2 7:59`）→ 一共 **37 条**，37 之后那两期也能写时间窗了。
  3. **后台快照整理**：见新文档 `docs/gm-page-2026-11.md`（哪块多了列 / 换了写法 / 新增了哪些区块，哪些跟改了、哪些没有消费点不用跟）。映射表**第六轮全量对账做完了**（用户把整页 3.0MB `Summer.html` 当附件传上来 → `Copy-Item` 到 `tools/fixtures/player-page.html` → `npm run extract:maps` + `npm run audit:maps`）：**来源 268/268、活动类型 41/41、卡包 21/21（已知例外 7 条 173–179）、物品名页面 1752 / 硬编码 1767（15 条 `--分类` 占位）→ 缺 0、多 0、名称不一致 0**，四张表一个字都不用改；顺带核对了订单类型 15 条（100–114）、日志来源 7 条、`opFrom` 268 条、**七日任务排期 37 条（到 39，与 `SD_SCHEDULE` 逐条一致）**、活动 `type/xx` 41 个、96 个 `tab-pane`，以及 `goodReview` / `specialOrderId` / `buildSkinInfo` 等玩家表字段都在。
  4. **测试**：`smoke.cjs` 2e 加 2 条（新格式两条棋子 / 一行两条奖励），8q 加 4 条（9 列需求 / 不瞎借估出来那行 / 带表头 9 列 / 老 8 列照旧），排期 38 的抬头断言改成带时间窗；`verify.mjs` 3l 补 1 条（demand 列 + `sdLogOrderFor` + `sdParseDemand`），`sdBuildLog` 那几条断言跟着 `it.t → it.row` 改，`SD_SCHEDULE` 断言加 38/39；冒烟 741 → **748**。
- 本轮（2026-12）：**后台订单日志又改版**（用户贴了两条 2026-12-22 的原文，说「订单日志格式更改了，导致识别不出来，生成不正确话术」）：
  - 新格式一条订单 = `订单号` 单独一行 + `订单创建时间: 2026-12-22 11:51:47` + `103 - 随机订单` + `插槽 - 4` + `稚子⇥20610 - Lv.10 - 蝶恋花发冠`（NPC 与棋子同格；后面可能还有单独的 `20903 - Lv.3 - 玉叶子` 棋子行）+ `难度分 352` + 若干 `名字 x 数量 [来源]` 奖励行 + `2026-12-22 11:51:47 - 完成`（时间 - 状态，没有制表符）+ `#126869252` + `事件UUID: …`。
  - **修法**（`parseOrderLog` / `parseOneOrderBlock`）：① 切块时 `订单创建时间:` 那一行不再当状态行（它含「创建」+时间，以前一上来就把一单切成空块）；新订单号 + 下一行 `订单创建时间:` 直接开新块；状态行后的 `#流水号` / `事件UUID` 不塞进下一单。② 状态词除精确制表符格外再认 `时间 - 完成` 这种写法（否则出「操作订单」）。③ 棋子从所有行的每一格认（`absorbPieceCell`，支持 `NPC⇥棋子` 和单独棋子行，制表符变空格也认）。④ `ORDER_META_RE` 把订单创建/完成时间、插槽、难度分、事件UUID、`#流水号` 等元数据行挡在奖励之外。⑤ 只有「创建」没有完成/删除/过期时才提示「检测到创建订单」。
  - **回归测试**：`smoke.cjs` 2e 加 4 条（用户贴的两条真实订单：两句 / 第 1 单棋子+7 条奖励 / 第 2 单两棋子+6 条奖励 / 元数据与 NPC 不串进话术），冒烟 745 → **749**；全绿（749 / 45）。
- 本轮（2026-11）：**侧边栏分组 + 去掉活动日历 / 糖葫芦 + 新增「常用网址」**。
  1. **侧边栏改成固定四组**（用户：「优化一下标签页的排放，同事反馈：有时候我找反馈模版老是去集卡看卡包去了」）：`tab-group-title` 现在有 4 个 —— **梦幻消除站**（话术生成 / 集卡分析（卡包 / 抽卡）/ 活动查询 / 棋盘镜像）、**工单 · 日报**（工单回复 / 反馈模板 / 每日日报）、**统计 · 排班**（客服生涯 / 海外业务统计 / 下午茶）、**常用工具**（常用网址 / 小游戏）；按钮统一 `tab-btn tab-btn-sub`（小一号 + 圆点）。**反馈模板和工单回复同组、集卡分析留在第一组**，找反馈模板不会再点进卡包；集卡分析标签名补了「（卡包 / 抽卡）」一眼能分清。
     - ⚠️ **拖拽排序保留了，但只允许组内**（用户随后追问「侧边栏拖拽挺好用的，有什么方法可以保留吗」）：`initSortable()` 的 `onMove` 用 `tabGroupOf()` 比 `evt.dragged` / `evt.related`，跨组直接 `return false`，组标题 / `.tabs-head` / `.theme-panel` 也挡掉；顺序存本机 `tabsOrder`，`restoreTabOrder()` **以组标题为锚点**把按钮 `insertAdjacentElement('afterend', …)` 归位（所以本机存的旧顺序再乱也不会把按钮挪出组）。Sortable 依赖加回来了（`sortablejs@1.15.6` + defer）。
  2. **活动日历整块删掉**（用户：「活动日历去掉」）：侧边栏标签 / `#tab-calendar` / `CAL_KINDS` / `CAL_TABLE` / `cal*` 函数 / 绑定 / `.cal-*` CSS 全没了，`SD_SCHEDULE` 保留（七日任务还在用）。
  3. **糖葫芦对决整块删掉**（用户：「糖葫芦去掉」）：`#genTanghuluPane` + `THL_*` / `thl*` + 绑定全没了；活动查询从三段变**两段**（01 七日任务 / 02 吉运节节高），默认段改成 `sevenday`。⚠️ 映射表里的 `87 糖葫芦2v2` / `263 糖葫芦比拼活动奖励` / `805·806·500714` 照旧保留。
  4. **新增「常用网址」标签页**（用户：「增加新的标签页功能，常用网址」）：见上「🔗 常用网址」一节；数据走 `/api/data/quickLinks`。
  5. **测试**：`smoke.cjs` 删掉 8q-2（糖葫芦 21 条）/ 8z-4（活动日历 13 条），新增 **8x-9 常用网址 16 条** 与 **8x-10 侧边栏顺序恢复 3 条**（造一份「跨组乱排」的 `tabsOrder`，另起一个 jsdom 断言每组按钮回到自己组、四个组标题都在、拖拽那套还在），活动查询改两段（+2 条），冒烟 748 → **739**；`verify.mjs` 同步删/改那几条断言（活动日历与糖葫芦都换成反向断言、活动查询两段、常用网址一整套、侧边栏「分组 + 组内拖拽」那套写法），静态断言数量不变口径。
  6. **⚠️ 踩过的坑：删标签页面板时漏一个 `</div>` → 整页「打不开功能」**（用户截图：侧边栏在、右边一片空白）。
     - 删「糖葫芦对决」那段 HTML 时，范围吃到的是「面板自己 + `#tab-activity` 的收尾 `</div>`」，于是 `#tab-activity` 再也没闭合，**后面所有 `.tab-content` 都被套进了它里面**；`#tab-activity` 不是 `.active` → 子面板一起被藏掉 → 点哪个标签都是白板（`.tab-content` 各自都已 `display:none`，只看 `.active` 那个）。
     - 症状识别：`statsSetSeg('tab-gen', 'reply')` 明明跑了，`#tab-gen` 的两张分段卡却「`data-seg-card` 对、`seg-on` 没了」——因为 `#tab-activity` 那次 `statsSetSeg` 把它们当自己的卡一起关掉了（`#tab-activity`.querySelectorAll 能捞到子面板的卡）。
     - 修法：在 `#tab-activity` 里最后一个面板 `#genTeaInfoPane` 的 `</div>` 之后补回 `        </div>`（`public/index.html` 里「吉运节节高 → 话术」那段后面一行）。
     - **回归测试**：`smoke.cjs` 第 **8x-11** 节 **5 条** —— 12 个 `.tab-content` 都在、**所有面板是同一个父级 `.container`**、没有「面板套面板」（`.tab-content .tab-content`）、`#tab-gen` 两张卡加载后都带 `seg-on`、`#tab-card` 默认停在 `speech`。以后删/搬面板先看这几条。

- 本轮（2026-11）：**修「智能解析 → 好评奖励」数量少算**（用户截图：「识别生成的话术中的数量不对」）。
  1. **原因**：GM 后台那块奖励是**一列一列**粘出来的 —— 奖励列 `名字 x 1` 24 行、道具 ID 列 24 行、状态列（`当前轮次 / 开始时间 / 结束时间 / 是否成功 / 超级解锁状态`）7 行，**三列行数不一样**，状态会跟其中几行的 ID 挤在同一行上（`20506\t当前轮次: 超级`）。旧 `parseReviewLog` 是 ①「整行含说明词就 `continue` 整行丢掉」+ ②「只取一行最后一格」→ 被状态挤住的那一行连同它的奖励 / ID 一起消失（实测 `花草灯` 3 → 2）。
  2. **改法**：`parseReviewLog` 改成**逐格认** ——
     - `skipCell`（轮次 / 开始时间 / 结束时间 / 是否 / 状态 / 刷新 / 解锁 / 成功 / 数量 / 道具ID）与 `timeOnly`（光秃秃的时间戳）**只跳过那一格**，不再丢整行；
     - 每格按顺序试：`名字 x 数量`（`absorbCell` 循环收，一格挤好几条也认，数量照收）→ 纯数字 ≥3 位进 `ids` → `itemRegex` 中文名算 1；
     - **同一行既有名字又有 ID 时只算名字那份**（`named` 标记），不会翻倍；
     - 名字只出现在 ID 列时才用物品名表换（`resolveItemName`，同一行内去重）；
     - 两份统计 `nameCount` / `idCount` 各自累加，最后**只取件数更多的那份** —— 奖励列和 ID 列都粘了也不会算成 48 件。
  3. **回归测试**：`smoke.cjs` 新增第 **2c-2** 节 **6 条**，喂的是这次的真数据（24 行奖励 + 24 个 ID + 6 行状态）四种粘法（状态挂最后一条 ID 上 / 只有名字 / 只有 ID / 名字和 ID 都粘），断言 `花草灯*3`、`椭圆灯笼*6`、`11 种道具 24 件不丢也不翻倍`；冒烟 739 → **745**。
     - ⚠️ 以后改这块别再回到「取一行最后一格」或「整行含说明词就丢」—— 一列一列的粘法在真实后台里是常态。

- 本轮（2026-11-25）：**修「好评奖励」把普通轮次说成超级好评点**（用户：「应是带有当前轮次：超级，才是超级好评点，其他的都是好评点」）。
  1. **原因**：`isSuper` 原来是 `/轮次[:：]\s*超级/` **加** `rawText.includes('超级好评点')` —— 状态列里只要出现「下一轮次: 超级」「超级刷新状态: 是」「超级解锁状态: 是」，就直接说「获得超级好评点全部奖励」。
  2. **改法**：**只认 `当前轮次[:：]\s*超级`**（`const isSuper = /当前轮次[:：]\s*超级/.test(rawText);`）；下一轮次 / 各种「超级…状态」都不算，非超级轮次仍是「获得好评奖励：…」。
  3. **回归测试**：`smoke.cjs` 2c-2 加 **3 条**（状态列写「当前轮次: 超级」→ 超级好评点；换成「当前轮次: 普通 + 下一轮次: 超级 + 超级刷新状态: 是」→ 普通好评点且 `花草灯*3` 仍对）、2f 改 2 条 + 加 1 条（只有 `下一轮次: 超级` → 好评点；给 `当前轮次: 超级` → 超级好评点）；冒烟 748 → **752** → **733**（2026-11-26 去掉抽卡详情 30 条、加集卡日志 10 条）。
     - ⚠️ 别再把 `轮次: 超级` 放宽成前缀匹配，也别用「文本里有超级好评点」兜底 —— 那正是这次的问题。

- 本轮（2026-11）：**修「订单日志」把同名奖励合并/丢数量**（用户截图：「订单识别生成的话术又把奖励给合并了」）。
  1. **原因**：旧 `pushReward` 只在「名字:数量」**完全一样**时才去重 —— 9 行 `玉叶子 x 1` 只剩一行「玉叶子：1」；反过来按名字累加又会把火锅积分 200 / 53 / 105 合成 358。
  2. **改法**（订单日志同名同数量累加）：奖励先按 `名字:数量` 记次数（`rewardOrder` + `rewardTimes`），出话术前再归并 ——
     - 一个名字下**只有一种数量** → 数量 × 次数（9 行 `玉叶子 x 1` → `玉叶子：9`，`4星百戏锦囊 x 2` 只出现一次仍是 2）；
     - 一个名字下**出现好几种数量**（火锅积分 200 / 53 / 105）→ 照旧各出一条，**不合并**。
  3. **顺带**：名字是纯数字的奖励（`82602 x 17 77棋盘活动`）原来被「必须带中文/字母」的守卫整条丢掉，现在先用 `itemNameMap` 换名字、换不到也照写（`82602：17`），别再让奖励凭空消失。
  4. **回归测试**：`smoke.cjs` 2e 加 **3 条** —— 用户这次的真订单（9 行玉叶子 + 82602）断言 `玉叶子：9`、其它数量与棋子没被带偏、`82602：17` 还在；原有的「火锅积分 200 / 53 / 105 三条都在」那条继续锁着「不同数量不合并」；冒烟 745 → **748** → **752**。

- 本轮（2026-11-23）：**第七轮映射复核（用户「更新一下映射」）**。用户又粘了一整页 GM 玩家查询页（以 `<!DOCTYPE html>` 开头、1.1MB，含 `allPresentGoods` 全量，玩家 111974688）→ 按管线 `npm run extract:maps -- tools/fixtures/player-page.html` + `npm run audit:maps`，**四张表 0 差异，代码一条没改**：来源 268 / 活动类型 41 / 卡包 21（已知例外 7）/ 物品名页面 1752 = 硬编码 1767 − 15 条 `--分类` 占位。
  - 顺带数清、且**都没有映射表消费点**的枚举：订单类型 15、日志来源 7、七日任务排期 37（1–16 + 19–39）、集卡排期 14（`90002`–`90015`，工作台没硬编码）、礼包类型 19、棋盘 7、卡包星级 5、订单记录 NPC 154、`tab-pane` 96、活动 `type/*` 41。详见 `docs/gm-page-2026-11.md` 第 4 节。
  - ⚠️ 这份快照仍然没有棋盘镜像 JSON，各日志 tab 还是 ajax 空壳（对账只能覆盖四张映射表 + 页面骨架）。
  - ⚠️ **`tools/fixtures/player-page.html` 上次被存成了「只读」属性**，覆盖前要先 `Set-ItemProperty … -Name IsReadOnly -Value $false`，否则 node 写盘会 `EPERM`。

- 本轮（2026-11-25）：**第八轮映射复核（用户又贴了一整页 + 「看看有没有更新什么」）**。这次**不是 0 差异**，补了 28 条（玩家 181757901 那份快照）：
  - **活动类型 +3**：`85 奖励小径` / `86 活动周卡` / `92 走地图双倍体力buff`（`DEFAULT_ACTIVITY_TYPE_MAP` 41 → 44；页面 `tab-pane` 96 → 99、活动 `type/*` 41 → 44）。顺带记下这三个板块的行为枚举：`85 → 1 购买`、`86 → 1 购买 / 2 领取奖励`、`92 → 1 触发时间`（**目前没有消费点**）。
  - **物品名 +24**：`222 酷酷食草鱼` / `996 拼图道具` / `501201`–`501221` 家具整族（提灯蝙蝠…彩虹云朵）/ `840043 七日任务使用行动力补发`（`DEFAULT_ITEM_NAME_MAP` 1767 → 1791，对账后 0 缺 0 多）。
  - **七日任务排期 +1**：`SD_SCHEDULE` 补 `40|2026/11/30 8:00~2026/12/9 7:59`（37 → 38 条）。
  - 其它只做记录的枚举变化：**订单记录 NPC 154 → 157**（`1064 云锦` 改成 `1064 喜羊羊` / `1065 懒羊羊` / `1066 灰太狼`，云锦挪到 `1068`、孟横秋 `1069`）、**礼包类型 19 → 20**（新增 `41 活动pass卡礼包`）；订单类型 15 / 日志来源 7 / 集卡排期 14 / 棋盘 7 / 卡包星级 5 不变。详见 `docs/gm-page-2026-11.md` 第 5 节。
  - `tools/verify.mjs` 跟着改：活动类型键数 41 → **44**、物品名下限 1725 → **1791**、`SD_SCHEDULE` 37 → **38 条**，并新增三条断言锁着这三批新名字。
  - ⚠️ **用户在聊天里贴的整页仍然可以直接救回磁盘**：DSH 会话记录 `C:\Users\k1344\.dsh\sessions\--G-work-bad--\session-*\session.v3.jsonl.zstd` 是**拼接的 zstd 帧**，`zlib.zstdDecompressSync` 只解第一帧，得按魔数 `28 B5 2F FD` 切开逐帧解、拼起来再按行 `JSON.parse`；这次一份 46MB 的记录里还捞出了**同一会话里 7 份不同快照**，可以拿新旧两份直接 diff 枚举（NPC / 礼包类型 / 行为选项），比只看最新一份更准。
