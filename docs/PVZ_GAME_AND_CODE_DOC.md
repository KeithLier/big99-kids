# 🌻 植物大战僵尸 · 学习阳光保卫战 — 游戏说明与代码架构文档

> 本文档面向**玩家 / 家长**与**前端开发者**，完整收录「萌娃智慧成长乐园 (`kids-study`)」中 **植物大战僵尸 (`/pvz`)** 模块的玩法规则、数值配置、架构设计、引擎核心机制、性能优化、音频生命周期治理以及二次开发指南。  
> 所有数值、常量与路径均与项目源码保持严格一致。

---

## 📑 目录

- [第一部分：游戏说明（玩家与家长手册）](#第一部分游戏说明玩家与家长手册)
  - [1. 解锁规则与每日学习积分联动](#1-解锁规则与每日学习积分联动)
  - [2. 基础操作与玩法模式](#2-基础操作与玩法模式)
  - [3. 8 大高清战场场景与轮换机制](#3-8-大高清战场场景与轮换机制)
  - [4. 10 关冒险路线总览（152 波 · 760 只僵尸）](#4-10-关冒险路线总览152-波--760-只僵尸)
  - [5. 植物图鉴（10 大经典植物 + 2 类保龄球坚果）](#5-植物图鉴10-大经典植物--2-类保龄球坚果)
  - [6. 僵尸图鉴（12 类僵尸 · 4 大难度梯度）](#6-僵尸图鉴12-类僵尸--4-大难度梯度)
- [第二部分：代码架构与工程实现文档（开发者手册）](#第二部分代码架构与工程实现文档开发者手册)
  - [7. 目录结构与模块职责](#7-目录结构与模块职责)
  - [8. 系统架构与数据流](#8-系统架构与数据流)
  - [9. 核心配置文件 Schema 说明](#9-核心配置文件-schema-说明)
  - [10. 无头引擎 GameEngine 核心机制解析](#10-无头引擎-gameengine-核心机制解析)
  - [11. Canvas 渲染管线与性能优化](#11-canvas-渲染管线与性能优化)
  - [12. 音频生命周期与防泄漏设计](#12-音频生命周期与防泄漏设计)
  - [13. 本地资源中间件与持久化存储](#13-本地资源中间件与持久化存储)
  - [14. 自动化测试与校验命令](#14-自动化测试与校验命令)
  - [15. 二次开发与扩展指南](#15-二次开发与扩展指南)

---

# 第一部分：游戏说明（玩家与家长手册）

## 1. 解锁规则与每日学习积分联动

「植物大战僵尸 · 学习阳光保卫战」作为全站学习激励奖励模块，入口位于顶部导航栏 **「🌻 植物大战僵尸」**（路由 `/pvz`，兼容别名 `/plants-vs-zombies`）。

| 机制项 | 规则说明 | 对应源码常量 / 函数 |
| --- | --- | --- |
| **积分获取来源** | 在拼音启蒙、英语剧场、古诗词画卷、大九九速算、中国地理完成学习或闯关，均可获得当日学习积分 | `SUBJECT_LABELS` (`useDailyPoints.js`) |
| **当日解锁门槛** | 每天新增学习积分 **满 `100` 分（`>= 100`）** 即可解锁进入植物大战僵尸大厅 | `PVZ_UNLOCK_THRESHOLD = 100` / `isPvzUnlocked` |
| **自然日重置** | 每日学习积分账本按本地日期 `YYYY-MM-DD` 自动切日清零，鼓励每天先学习再游戏 | `getTodayDateKey()` / `syncForToday()` |
| **单局门票消耗** | 每次开局（含新关、下一关、重玩）**严格扣除 `50` 积分**；可用积分不足 `50` 分时禁止开局，必须返回学习重新获取积分 | `PVZ_LEVEL_TICKET_COST = 50` / `canAffordPvzRound` |
| **胜负积分奖惩** | 挑战成功额外奖励 **`+30` 积分**（直接充入当日可用积分），挑战失败获得 **`0` 积分** | `PVZ_WIN_REWARD_POINTS = 30` / `rewardPvzWin()` |
| **开局初始阳光** | 当日可用积分映射为 `[75, 300]` 基础预算，进关实际额外赠送 `+50` 并钳制在 **`150 ~ 350` 阳光**，确保前期发育顺滑 | `Math.min(350, Math.max(150, computeInitialSunBudget() + 50))` |
| **家长体验钥匙** | 大厅与锁屏页均提供「🔑 家长试玩钥匙」，完成一道乘法算术题后可选择 **「赠 +120 今日积分」** 或 **「一键解锁全部 10 关预览」** | `openParentGate()` / `verifyParentGate()` (`PvzView.vue`) |

---

## 2. 基础操作与玩法模式

### 2.1 通用操作
- **点选种植**：点击顶部种子卡选中植物，再点击草坪绿色空位完成种植。
- **拖拽种植**：在顶部种子卡上按住并拖动超过 `8px`，跟随鼠标/手指出现半透明植物虚影，拖到目标草坪格松手即可种植。
- **收集阳光**：点击草坪上的金色阳光球，或**按住指针在草坪上滑过**即可连续批量收集（单颗 `+25` 阳光，收集半径 `54px`；阳光停留 `12 秒` 后消失）。
- **铁铲铲除**（`1-4` 及后续标准/传送带关开放，`1-5` 除外）：点击「🪓 铁铲」按钮后，点击草坪上已种植物即可铲除腾出空位。
- **快捷取消**：草坪上点击鼠标右键、再次点击铁铲，或按键盘 `Esc` 键均可取消选中/关闭弹窗/退出全屏。
- **顶部战斗控制**：
  - `▶ 1x` / `⏩ 1.5x`：切换 1 倍速 / 1.5 倍速战斗节奏；
  - `⏸️` / `▶️`：暂停或继续战斗（切到后台标签页也会自动暂停并静音）；
  - `⛶ 全屏` / `⏸️ 菜单`：点击 `⛶ 全屏` 进入沉浸全屏（优先对游戏容器调用原生 Fullscreen API 并附带 `navigationUI: 'hide'`；若为 iPad Chrome/WKWebView 等系统限制环境则平滑保持零滚动满屏，支持通过 Safari「添加到主屏幕」以 PWA 全屏无地址栏模式运行）。**全屏模式下自动隐藏易误触的直接单点「退出全屏 / 关闭」按钮**，统一收入右上角「⏸️ 菜单」与 `Esc` 键；且战斗态（含普通与全屏）均锁死页面上下滚动并基于 `visualViewport` 实时维持 `16:9` 满屏适配，触屏拖拽种植无滚动冲突。
  - `✕`：退出本局返回大厅并彻底停止所有背景音乐与音效；**战斗进行中触发任何退出/重开/切页/浏览器返回或刷新关闭标签页操作，都会自动暂停战斗并弹出二次确认弹窗**，防止误触丢失进度与已消耗积分。

### 2.2 三种关卡玩法模式
1. **标准阳光模式 (`standard`)** — `1-1` 至 `1-4`、`1-6` 至 `1-9`
   - 天空每 `5.4 ~ 6.8 秒` 随机飘落一颗 `+25` 阳光（场上未收集阳光上限 14 颗），搭配向日葵每 `10.5 秒` 产出 `+25` 阳光。
   - 合理搭配产阳、输出、减速、防御与瞬爆植物守卫草坪。
2. **坚果保龄球模式 (`bowling`)** — `1-5`
   - 无阳光系统，顶部传送带每 `1.9 秒` 免费送出卡牌（72% **保龄坚果** / 28% **爆炸坚果**）。
   - **红线规则**：只能在草坪左侧**红色虚线以左（第 1~3 列，即 `col 0..2`）**放球。
   - 保龄坚果以 `320 px/s` 向右高速滚动，撞击僵尸造成 `650` 伤害后自动**斜向弹射**（碰到上下草坪边界继续反弹连击）；红色爆炸坚果碰到首个僵尸即引发 `3×3` 大爆炸（`1800` 伤害）。
3. **全植物传送带终极战 (`conveyor`)** — `1-10`
   - 无阳光消耗与冷却限制，开局预发 4 张卡牌，随后传送带每 `1.75 秒` 自动推送 1 张免费植物卡（最多排队 10 张），涵盖双发射手、寒冰射手、坚果墙、窝瓜、樱桃炸弹、火爆辣椒等 9 种战力植物。

### 2.3 除草机最后防线
- 每条开放草坪的最左侧配有 1 台与当前主题对应的原版除草机。
- 当任意僵尸抵达草坪左沿时，该行除草机自动启动，以 `540 px/s` 横扫整行并**秒杀沿途所有僵尸（包含伽刚特尔巨人 Boss）**。
- 若某行除草机已用尽且再次有僵尸突破草坪左沿外侧，则判定本关失败。

---

## 3. 8 大高清战场场景与轮换机制

游戏内置 **8 套风格鲜明的战场主题**。默认设置为 **「✨ 随关卡自动轮换 (`auto`)」**，每一关自动切换到对应剧情场景；玩家也可在大厅顶部随时点击手动锁定心仪的场景。

| 序号 | 主题 ID | 场景名称 | 原版底图素材 | 除草机款式 | 专属 BGM | 视觉特色 |
| :---: | --- | --- | --- | --- | --- | --- |
| 1 | `town` | 🏡 经典美国小镇 | `scene/meiguoxiaozhen.jpg` | `smallcars1.png` | `PrizeMenu.MP3` | 经典阳光草坪棋盘格 |
| 2 | `street` | 🛣️ 城市公路防线 | `gui/sence03.jpg` | `smallcars1.png` | `PrizeMenu.MP3` | 柏油路面 + 街头白色虚线粉笔格子 (`chalkGrid`) |
| 3 | `night` | 🌙 月夜星光草坪 | `scene/meiguoxiaozhen.jpg` | `smallcars1.png` | `Pirate_HugeWave2_Loop.MP3` | 离屏烘焙夜色渐变、弯月与闪烁星光 (`atmosphere: 'night'`) |
| 4 | `sunset` | 🌇 金秋落日小镇 | `scene/meiguoxiaozhen.jpg` | `smallcars1.png` | `PrizeMenu.MP3` | 暖橙夕阳余晖与右上角柔光光斑 (`atmosphere: 'sunset'`) |
| 5 | `egypt` | 🏜️ 神秘埃及金字塔 | `scene/shenmiaiji.jpg` | `smallcars2.png` | `WesternHugeWaveVarLoop.MP3` | 沙漠金字塔石板网格与法老除草机 |
| 6 | `arabia` | 🕌 阿拉伯蛇谷大漠 | `gui/sence01.jpg` | `smallcars2.png` | `WesternHugeWaveVarLoop.MP3` | 异域赤沙宫殿地砖 |
| 7 | `pirate` | 🏴‍☠️ 海盗港湾甲板 | `scene/haidaowan.jpg` | `smallcars3.png` | `Pirate_HugeWave2_Loop.MP3` | 第 6 列起切换木桥甲板材质 (`bridgeSplitCol: 5`) |
| 8 | `west` | 🤠 狂野西部小镇 | `scene/kuangyexibu.jpg` | `smallcars4.png` | `WesternHugeWaveVarLoop.MP3` | 西部荒漠沙地与牛仔矿车除草机 |

---

## 4. 10 关冒险路线总览（152 波 · 760 只僵尸）

全 10 关采用**前期轻松爽快、中后期逐级升阶**的难度曲线：前 3 关维持 `1.0x` 基础强度，第 4 关起平滑提升 `difficultyScale`（最高 `1.35x`），并逐步引入撑杆跳、铁栅门、铁桶、黑铁骑士、小丑魔盒、橄榄球及终极伽刚特尔巨人 Boss。

| 关卡 | 名称 | 默认场景 | 模式 | 行数 | 波数 | 僵尸总数 | 大波旗帜（波次） | 难度星级 | 难度系数 | 铁铲 | 通关解锁 | 核心看点 / 新登场僵尸 |
| :---: | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- | --- |
| **1-1** | 初守前院草坪 | 🏡 美国小镇 | 标准 | 1 行 | 9 波 | 26 | 1（第 9 波） | ★☆☆☆☆ 入门 | `1.00x` | 否 | 向日葵 | 单行上手，普通 + 小鬼 + 旗帜 |
| **1-2** | 向日葵与小鬼潮 | 🏡 美国小镇 | 标准 | 3 行 | 11 波 | 40 | 1（第 11 波） | ★☆☆☆☆ 轻松 | `1.00x` | 否 | 樱桃炸弹 | 三线布防，体验向日葵高速产阳 |
| **1-3** | 城市公路警戒线 | 🛣️ 城市公路 | 标准 | 3 行 | 12 波 | 43 | 1（第 12 波） | ★★☆☆☆ 适中 | `1.00x` | 否 | 坚果墙 | **路障僵尸、读报僵尸**初登场，樱桃清场 |
| **1-4** | 月夜星光五线战 | 🌙 月夜草坪 | 标准 | 5 行 | 14 波 | 68 | 2（第 7、14 波） | ★★☆☆☆ 进阶 | `1.05x` | 是 | 土豆雷 | 全 5 行开放 + 铁铲解锁，双大波攻防 |
| **1-5** | 落日坚果保龄球 | 🌇 金秋落日 | 保龄球 | 5 行 | 15 波 | 89 | 2（第 7、15 波） | ★★☆☆☆ 趣味 | `1.08x` | 否 | 寒冰射手 | 传送带保龄弹射！**铁栅门、铁桶**现身，末波**黑铁骑士**预热 |
| **1-6** | 埃及金字塔撑杆跳 | 🏜️ 神秘埃及 | 标准 | 5 行 | 15 波 | 74 | 2（第 8、15 波） | ★★★☆☆ 挑战 | `1.12x` | 是 | 大嘴花 | **撑杆跳僵尸**首秀，寒冰减速 + 土豆雷布阵 |
| **1-7** | 阿拉伯大漠铁骑阵 | 🕌 阿拉伯大漠 | 标准 | 5 行 | 16 波 | 83 | 2（第 8、16 波） | ★★★☆☆ 攻坚 | `1.18x` | 是 | 双发射手 | 标准模式首遇高难重甲**黑铁骑士**，大嘴花一口破阵 |
| **1-8** | 海盗港湾魔盒精英 | 🏴‍☠️ 海盗甲板 | 标准 | 5 行 | 18 波 | 92 | 2（第 9、18 波） | ★★★★☆ 精英 | `1.24x` | 是 | 火爆辣椒 | 高难**小丑魔盒僵尸**首秀，与黑铁骑士联合突袭 |
| **1-9** | 狂野西部巨人初现 | 🤠 狂野西部 | 标准 | 5 行 | 20 波 | 114 | 3（第 7、14、20 波） | ★★★★☆ 高难 | `1.30x` | 是 | 窝瓜 | **橄榄球僵尸**登场；第 20 波 **1 只伽刚特尔巨人 BOSS** 压轴 |
| **1-10** | 月夜巨人终极决战 | 🌙 月夜草坪 | 传送带 | 5 行 | 22 波 | 131 | 3（第 7、14、22 波） | ★★★★★ 终极 | `1.35x` | 是 | 🏆 黄金奖杯 | 全 12 类僵尸齐聚！第 14 波 1 只巨人 + 第 22 波 **双巨人 BOSS** 决战 |

> 注：表中「僵尸总数」为关卡波次配置直接刷出的数量（合计 **760 只**）；战斗中伽刚特尔巨人半血时还会额外向前抛出小鬼僵尸。

---

## 5. 植物图鉴（10 大经典植物 + 2 类保龄球坚果）

为适配少儿游玩节奏，本版本对植物阳光消耗、冷却与火力进行了专门平衡调优：

| 解锁顺序 | 植物 ID | 名称 | 阳光 | 冷却 | 生命值 | 核心攻击 / 功能参数 | 定位与战术建议 |
| :---: | --- | --- | :---: | :---: | :---: | --- | --- |
| 默认 | `peashooter` | 豌豆射手 | 100 | 4.5s | 340 | `26` 伤 / `1.2s`（DPS ≈ 21.7） | 基础远程主力，单棵即可稳妥击破前 3 关路障僵尸 |
| 通关 1-1 | `sunflower` | 向日葵 | 50 | 4.5s | 340 | 首个产阳 `4.5s`，此后每 `10.5s` 产 `25` 阳光 | 核心经济引擎，开局优先在后排铺满 1~2 列 |
| 通关 1-2 | `cherrybomb` | 樱桃炸弹 | 125 | 18s | 340 | 引信 `0.65s`，`3×3` 范围 `1800` 瞬爆伤 | 救急清场神器；打巨人 Boss 单发稳定削至半血以下 |
| 通关 1-3 | `wallnut` | 坚果墙 | 50 | 14s | **4500** | 超高血量肉盾 | 稳稳卡住重甲与群怪；可扛住小丑魔盒爆炸及巨人 4 次重锤 |
| 通关 1-4 | `potatomine` | 土豆雷 | 25 | 14s | 340 | 埋伏 `6.5s` 就绪，单格 `1800` 瞬爆伤 | 极低成本前期过渡，也可用于精准反制高防重甲 |
| 通关 1-5 | `snowpea` | 寒冰射手 | 150 | 5.0s | 340 | `26` 伤 / `1.2s`，附带 `8s` **50% 减速** | 战略级控制！同时减缓移速、啃咬速度及**小丑魔盒引信速度** |
| 通关 1-6 | `chomper` | 大嘴花 | 125 | 5.5s | 380 | 前方 `1.45` 格内一口吞噬，咀嚼 `13s` | 专克黑铁骑士、铁桶与橄榄球（注意对巨人 Boss 受瞬爆上限约束） |
| 通关 1-7 | `repeater` | 双发射手 | 175 | 5.0s | 340 | 连发 2 颗 × `26` 伤 / `1.2s`（DPS ≈ 43.3） | 中后期火力支柱，与寒冰射手组成「冰火双发」阵型 |
| 通关 1-8 | `jalapeno` | 火爆辣椒 | 100 | 18s | 340 | 引信 `0.6s`，**整行** `1800` 烈焰瞬爆 | 一键清空整条危机战线，对付同列多只精英或终极巨人极佳 |
| 通关 1-9 | `squash` | 窝瓜 | 50 | 14s | 340 | 起跳 `0.46s` 自动追踪目标，落点 `1800` 重压 | 低费高爆反制位，能精准压扁高速橄榄球与小丑魔盒 |
| 1-5 专用 | `bowling_nut` | 保龄坚果 | 免费 | 0 | 9999 | 滚动速度 `320 px/s`，撞击 `650` 伤并斜向弹射 | 1-5 保龄球核心连击牌，一球可弹射收割多路僵尸 |
| 1-5 专用 | `bowling_explode` | 爆炸坚果 | 免费 | 0 | 9999 | 撞击首个僵尸触发 `3×3` 范围 `1800` 瞬爆 | 1-5 专治密集铁栅门、铁桶与黑铁骑士集群 |

---

## 6. 僵尸图鉴（12 类僵尸 · 4 大难度梯度）

表中 HP 与移速为 `difficultyScale = 1.0` 下的基础数值；在中后期关卡中，引擎会按难度系数平滑缩放。

| 梯度 | 僵尸 ID | 名称 | 本体 HP | 防具 HP (类型) | 总 HP | 基础移速 (`px/s`) | 啃咬 DPS | 特殊机制与克制建议 |
| :---: | --- | --- | :---: | :---: | :---: | :---: | :---: | --- |
| 普通 | `imp` | 小鬼僵尸 | 90 | 0 | 90 | 24 | 55 | 体型娇小（`0.62x`）、脚步快但脆皮，也会被伽刚特尔巨人半血抛出 |
| 普通 | `basic` | 普通僵尸 | 145 | 0 | 145 | 16.5 | 70 | 经典基础单位，成群推进 |
| 普通 | `flag` | 旗帜僵尸 | 160 | 0 | 160 | 20.5 | 70 | 高举红旗领衔「一大波僵尸」高潮 |
| 普通 | `newspaper` | 读报僵尸 | 140 | 120 (`newspaper`) | 260 | 16 → **25** | 75 | 报纸破碎后暴走加速至 `25 px/s`，需提前储备火力 |
| 普通 | `conehead` | 路障僵尸 | 145 | 195 (`cone`) | 340 | 16.5 | 75 | 前期肉盾，路障随受击分 3 阶段破损掉落 |
| 精英 | `polevaulter` | 撑杆跳僵尸 | 210 | 0 | 210 | 28 → 16.5 | 75 | 高速奔跑，遇首个植物凌空撑杆跃过 `1.05` 格；可用低费植物在前排骗跳 |
| 精英 | `screendoor` | 铁栅门僵尸 | 145 | 315 (`screendoor`) | 460 | 16.5 | 80 | 金属铁门护盾，受击触发金属音效，破门后本体脆弱 |
| 精英 | `buckethead` | 铁桶僵尸 | 160 | 480 (`bucket`) | 640 | 16.5 | 85 | 高防重装先锋，适合寒冰减速 + 双发/大嘴花/土豆雷处理 |
| 高难 | `jackbox` | **小丑魔盒僵尸** | 360 | 0 | 360 | 25 | 90 | **手摇魔盒引信 `13.5~16.5s`**，走进草坪中段（`col <= 6.2`）引信归零时自爆，对周围 `3×3` 植物造成 `450` 伤害（不秒满血坚果墙）；**寒冰减速可将其引信延缓 50%** |
| 高难 | `knight` | **黑铁骑士僵尸** | 210 | **780** (`knight`) | **990** | 17 | 105 | 全场最高防具铁盔（红羽黑铁面甲），需双发 + 寒冰集火，或大嘴花/窝瓜/瞬爆直接破甲 |
| 高难 | `football` | **橄榄球僵尸** | 210 | **720** (`football`) | **930** | **26** → 18 | 105 | 高速高防突击手，头盔击碎后降至 `18 px/s`；建议寒冰控速配合坚果墙/窝瓜阻击 |
| 终极 BOSS | `gargantuar` | **👑 伽刚特尔巨人** | **1850** | 0 | **1850** | 13.5 | 重砸 `520`/2s | 1. 体型 `1.42x`，自带头顶专属 Boss 血条；<br>2. 遇植物每 `2.0s` 挥巨棒重锤一次（普通植物 `520` 伤，坚果墙 `1100` 伤可抗 4 下）；<br>3. **瞬爆抗性**：单次樱桃炸弹/火爆辣椒/土豆雷/窝瓜/大嘴花伤害封顶 **`1100`**（需 2 发瞬爆或瞬爆+集火击杀，仅**除草机无视此上限**）；<br>4. **半血抛小鬼**：血量降至 `≤ 50%` 时将背上的小鬼向前抛出 `2.35` 格直插腹地！ |

---

# 第二部分：代码架构与工程实现文档（开发者手册）

## 7. 目录结构与模块职责

```text
kids-study/
├── pvz/                                      # 本地原版高清图片、精灵图集与 MP3 音效素材库
│   ├── scene/                                # 4 张核心高清战场背景 + 4 款原版除草机
│   ├── gui/                                  # 额外 2 张场景图 + 胜负牌匾 UI
│   ├── plantscard/                           # 11 张透明 PNG 植物高清立绘
│   ├── cardbakcground/                       # 5 色种子卡底框
│   ├── unit_sharder/                         # 底部阴影贴图
│   ├── flash/                                # 僵尸骨骼/橄榄球/豌豆/溅射/冰晶精灵图集
│   ├── adventureboss/                        # 大厅与装饰 Boss 立绘
│   └── sounds/                               # 19 项原版 BGM 与互动音效 MP3
├── vite.config.js                            # /pvz-assets 本地 Range(206) 流式中间件 & writeBundle 按需打包复制
├── src/
│   ├── App.vue                               # 全局导航栏积分/解锁徽章、切出 /pvz 自动停音、隐藏悬浮录音球
│   ├── router/index.js                       # 路由注册：/pvz（alias: /plants-vs-zombies）
│   ├── composables/
│   │   └── useDailyPoints.js                 # 每日学习积分账本（解锁判定、门票扣费、初始阳光映射、自然日重置）
│   ├── views/
│   │   └── PvzView.vue                       # 主视图：锁屏引导、10 关大厅、8 场景切换、图鉴、家长验证、战斗画布容器与生命周期守卫
│   ├── components/pvz/
│   │   └── PvzTopBar.vue                     # 顶部战斗 HUD：阳光槽、种子卡/传送带、铁铲、波次/多旗帜进度条、倍速/暂停/全屏/关闭
│   └── pvz/
│       ├── config/
│       │   ├── assets.js                     # PVZ_IMAGES、PVZ_SOUNDS、PVZ_THEMES（8 场景）与资源清单导出
│       │   ├── atlasManifest.json            # 5 张精灵图集的精确矩形切片坐标表
│       │   ├── plants.js                     # 10 种冒险植物 + 2 种保龄球坚果配置与解锁顺序
│       │   ├── zombies.js                    # 12 类僵尸数值与机制配置（4 大梯度）
│       │   └── levels.js                     # 1-1 ~ 1-10 完整 152 波关卡编排与渐进 difficultyScale
│       ├── composables/
│       │   └── usePvzProgress.js             # 通关进度、主题偏好、黄金奖杯与演示全解锁持久化
│       └── engine/
│           ├── GameEngine.js                 # 纯 JS 无头游戏逻辑引擎（零 DOM 依赖，支持 Node 直接跑单元测试）
│           ├── Renderer.js                   # 离屏预烘焙场景 + 零分配行桶排序 Canvas 2D 渲染器
│           ├── ZombieRigRenderer.js          # 12 类僵尸骨骼拼接动画、防具破损、物理碎片与离屏着色精灵缓存
│           ├── AssetManager.js               # 图片并发预加载与进度回调单例 (sharedPvzAssets)
│           └── PvzAudio.js                   # HTML5 Audio + Web Audio 双引擎音效管理器与彻底销毁控制 (pvzAudio)
└── tests/
    ├── pvz-engine.test.js                    # 10 项核心 PvZ 引擎、关卡、素材完整性、机制与音频停播测试
    └── daily-points.test.js                  # 3 项每日学习积分门槛、扣费、初始阳光与跨日重置测试
```

---

## 8. 系统架构与数据流

模块严格遵循 **「配置驱动 + 无头引擎 + 视图/渲染解耦」** 架构，使 `GameEngine` 与 `PvzAudioManager` 完全独立于 Vue 组件，可直接运行于 `node:test` 进行确定性回归测试。

```mermaid
flowchart TB
    subgraph Config["配置层 src/pvz/config/"]
        C1["assets.js (8场景/图片/音效清单)"]
        C2["plants.js (12植物配置)"]
        C3["zombies.js (12僵尸配置)"]
        C4["levels.js (10关152波配置)"]
        C5["atlasManifest.json (图集切片)"]
    end

    subgraph State["状态与持久化层"]
        S1["useDailyPoints.js\n(localStorage: 每日学习积分)"]
        S2["usePvzProgress.js\n(localStorage: 关卡与主题进度)"]
    end

    subgraph Core["核心运行时 src/pvz/engine/"]
        E["GameEngine.js\n(纯 JS 无头逻辑循环)"]
        R["Renderer.js + ZombieRigRenderer.js\n(离屏背景 + 行桶排序 + 着色缓存)"]
        A["AssetManager.js\n(图片并发预加载)"]
        AU["PvzAudio.js\n(BGM + SFX + Web Audio 合成器)"]
    end

    subgraph UI["Vue 表现层"]
        V["PvzView.vue\n(rAF 调度 / 指针拖拽 / battleSessionId 守卫)"]
        HUD["PvzTopBar.vue\n(阳光 / 卡槽 / 传送带 / 进度旗帜)"]
        APP["App.vue & Router\n(切页停音 / 隐藏悬浮录音球)"]
    end

    Config --> E
    Config --> R
    Config --> A
    Config --> AU
    State <--> V
    V -->|"startLevel() / step(dt) / 种植/收阳光"| E
    E -->|"onEvent(type, payload)"| AU
    E -->|"脏检查节流 syncBattleState()"| V
    V --> HUD
    V -->|"render(ctx, engine, uiState)"| R
    A --> R
    APP -->|"路由离开兜底 stopAll()"| AU
```

---

## 9. 核心配置文件 Schema 说明

### 9.1 `assets.js` — 场景与素材清单
- `PVZ_ASSET_PREFIX = '/pvz-assets/'`：统一资源前缀，由 `vite.config.js` 开发中间件与构建钩子提供服务。
- `PVZ_THEMES[]` 核心字段：
  - `id` / `name` / `subtitle` / `icon`：主题标识与展示信息；
  - `sceneKey` / `mowerKey` / `bgmKey`：绑定底图、除草机与 BGM 键名；
  - `tileSamples`：`{ light, dark, bridgeLight?, bridgeDark? }`，用于从原版背景图采样标准砖块无缝重铺 5×9 草坪；
  - `chalkGrid?: boolean`：为城市公路叠加街头白色虚线网格；
  - `atmosphere?: 'night' | 'sunset' | null`：在离屏底图一次性烘焙夜色星月或落日余晖；
  - `bridgeSplitCol?: number`：海盗港湾第 5 列（0-indexed）起切换木桥甲板材质。
- `listAllRequiredPvzFiles()`：去重汇总 `PVZ_IMAGES` 与 `PVZ_SOUNDS` 的全部相对路径，供 `writeBundle` 精准打包与单元测试校验文件完整性。

### 9.2 `plants.js` — 植物 Schema
关键字段：`id`, `name`, `cost`, `cooldown`, `hp`, `imageKey`, `cardBgKey`, `role`, `desc`，以及类型专用字段：
- 产阳类：`sunInterval`, `sunValue`
- 射手类：`attackInterval`, `damage`, `slowDuration?`, `burstCount?`
- 瞬爆/陷阱类：`fuseTime?`, `armTime?`, `damage`
- 吞噬类：`chewDuration`
- 保龄球类：`isBowling`, `isExplosive?`

### 9.3 `zombies.js` — 僵尸 Schema
关键字段：`id`, `name`, `tier` (`'normal' | 'elite' | 'hard' | 'boss'`), `bodyHp`, `armorHp`, `armorType` (`null | 'newspaper' | 'cone' | 'screendoor' | 'bucket' | 'knight' | 'football'`), `speed`, `eatDps`, `score`, `desc`，以及专用字段：
- 变形态：`postArmorSpeed?`, `canVault?`, `postVaultSpeed?`, `hasFlag?`, `scale?`
- 小丑魔盒：`hasJackBox`, `jackBoxFuse`, `jackBoxDamage`
- 巨人 Boss：`isBoss`, `smashInterval`, `smashDamage`, `maxInstantDamage`, `canThrowImp`

### 9.4 `levels.js` — 关卡 Schema
关键字段：`id`, `code`, `title`, `subtitle`, `defaultThemeId`, `difficultyScale`, `difficultyStars`, `difficultyLabel`, `mode` (`'standard' | 'bowling' | 'conveyor'`), `activeRows`, `hasShovel`, `availablePlants`, `conveyorPool?`, `conveyorInterval?`, `unlockPlant`, `flags`, `waves[]`。  
每个波次对象结构为 `{ delay, isHugeWave?, isFinal?, spawns: [{ type, row?, offset? }] }`。

---

## 10. 无头引擎 `GameEngine` 核心机制解析

### 10.1 画布与 5×9 草坪几何常量
定义在 `src/pvz/engine/GameEngine.js` 顶部，渲染器与交互坐标转换共同引用：

```js
export const CANVAS_W = 1280
export const CANVAS_H = 720
export const LAWN_ROWS = 5
export const LAWN_COLS = 9
export const LAWN_LEFT = 152
export const LAWN_TOP = 128
export const CELL_W = 104
export const CELL_H = 102
export const LAWN_RIGHT = 1088   // LAWN_LEFT + 9 * CELL_W
export const LAWN_BOTTOM = 638   // LAWN_TOP  + 5 * CELL_H
```

### 10.2 主循环 `step(rawDt)` 执行管线
每帧首先对时间步长钳制并乘以倍速：`dt = Math.min(0.05, Math.max(0, rawDt)) * speedMultiplier`（防止切回标签页时超大 `dt` 引起实体穿透）。随后严格按以下 10 步推进：
1. 植物卡片冷却递减；
2. 天降阳光生成（`standard`）或传送带发牌与平滑左滑（`bowling` / `conveyor`）；
3. `updateWaves(dt)`：波次倒计时、延迟出怪队列、自适应清场喘息期；
4. `updateSuns(dt)`：阳光下落、过期消失、收集贝塞尔缓动飞向左上角；
5. `updatePlants(dt)`：向日葵产阳、射手连发/双发、瞬爆引信、土豆雷埋伏与触发、大嘴花吞噬、窝瓜起跳追踪；
6. `updateBowlingNuts(dt)`：保龄坚果移动、上下边界反弹、撞击弹射与爆炸坚果引爆；
7. `updateProjectiles(dt)`：豌豆前进与线段扫掠碰撞；
8. `updateZombies(dt)`：小丑魔盒引信、撑杆跳空中位移、啃咬/巨人挥棒重击、抵达左沿判定；
9. `updateMowers(dt)`：除草机高速横扫与防穿透判定；
10. `updateEffectsAndDebris(dt)` 及胜利判定（全部波次出完 + `pendingSpawns` 为空 + `zombies` 为空 → `status = 'won'`）。

### 10.3 渐进难度缩放公式 (`spawnZombie`)
在保持 `1-1` 至 `1-3`（`difficultyScale = 1.0`）友好体验的同时，中后期按关卡配置自动缩放属性：

$$\text{hpScale} = \begin{cases} 1 + (\text{difficultyScale} - 1) \times 0.45, & \text{if } \text{isBoss} \\ \text{difficultyScale}, & \text{otherwise} \end{cases}$$

$$\text{speedScale} = 1 + (\text{difficultyScale} - 1) \times 0.18$$

- Boss 血量采用 `0.45` 温和系数，确保 `1-9`（`2100 HP`）与 `1-10`（`2141 HP`）中单发 `maxInstantDamage = 1100` 的樱桃炸弹/火爆辣椒都能稳定将其压至半血以下触发抛小鬼，且 2 发瞬爆可击杀。

### 10.4 关键防穿透与专项交互设计
- **波次清场喘息期**：场上无活僵尸且无待刷怪时，标准模式前 3 波保留 `4.5s` 发育收阳时间，后续波次压缩至 `2.6s` 防冷场。
- **豌豆扫掠碰撞**：判定区间 `[prevX - 24, b.x + 26]` 并取该行 `x` 最小的僵尸，既防 `1.5x` 倍速下高速子弹穿透，又避免误击后排漏掉前排。
- **60fps 土豆雷稳定引爆**：僵尸停在植物右侧啃咬的判定边界为 `z.x < cx + 44`；土豆雷触发区间设为 `[center.x - 36, center.x + 50]`（且排除空中 `vaulting` 撑杆跳），确保就绪状态下必然先引爆而不会被僵尸停步白啃。
- **窝瓜空中追踪**：起跳总时长 `0.46s`，在 `progress < 0.65` 阶段通过 `targetUid` 实时同步高速目标的 `x` 坐标，确保稳定压扁橄榄球与小丑魔盒僵尸。
- **撑杆跳防漏除草机**：空中位移钳制 `z.x = Math.max(LAWN_LEFT - 8, rawX)`，防止跃过第 0 列植物后直接瞬移到除草机触发区后方。
- **除草机防穿透 + 无视 Boss 瞬爆上限**：除草机采用线段扫掠 `[prevX - 52, m.x + 46]` 并调用 `damageZombie(z, 9999, { instant: true, bypassBossCap: true })`。
- **小丑魔盒引信与寒冰联动**：仅在进入草坪后（`z.x < LAWN_RIGHT - 36`）开始按 `dt * slowFactor` 倒计时，进入 `col <= 6.2` 后归零自爆，对周围 `3×3` 植物造成 `450` 点局部伤害后自毁。

---

## 11. Canvas 渲染管线与性能优化

为保障 iPad / Safari 及大波同屏数十只僵尸稳定 60fps，渲染层实现了以下关键优化：

1. **离屏预烘焙场景 (`Renderer.ensureBackgroundCanvas`)**
   - 按 `themeId:activeRows` 作为缓存键，将原版底图、5×9 地砖无缝重铺、未开放行遮罩、城市粉笔网格以及月夜星月/落日光斑一次性绘制到离屏 Canvas，战斗每帧仅执行 1 次 `ctx.drawImage(bg, 0, 0)`。
2. **离屏染色精灵缓存 (`ZombieRigRenderer.getTintedSprite`)**
   - 使用离屏 Canvas + `globalCompositeOperation = 'source-atop'` 预生成并缓存 `flash`（受击闪白）、`ice`（寒冰蓝）、`red_nut` / `red_nut_bright`（爆炸坚果红）、`sun_glow`（向日葵产阳暖光）及 `boss_olive`（巨人色调）变体，**彻底摒弃每帧调用高开销的 `ctx.filter`**，避免 Safari/移动端掉帧。
3. **零临时数组行桶排序 (`Renderer.render`)**
   - 构造函数预分配 `rowPlants` / `rowNuts` / `rowZombies` / `rowProjectiles` / `rowMowers` 五组行桶，每帧仅重置 `.length = 0` 并单趟线性入桶，再从第 0 行至第 4 行依次渲染，兼顾正确的近大远小前后遮挡关系与零 GC 压力。
4. **Safari 14+ 图形兼容**
   - `ZombieRigRenderer.js` 中黑铁骑士桶盔 (`drawKnightHelmet`) 采用标准 `ctx.arcTo` 路径绘制圆角矩形，避免依赖旧版 Safari 尚未支持的 `ctx.roundRect`。
5. **Vue HUD 分级同步与脏检查节流 (`PvzView.syncBattleState`)**
   - 关键离散状态（`status`、`sun`、`killedZombies`、`currentWave`、`banner`）变化时立即同步；
   - 高频连续状态（卡片冷却倒计时、传送带队列签名 `lastConveyorSig`）按 **`80ms`（≈ 12.5Hz）节流 + 脏检查**更新，大幅降低 60fps 循环对 Vue 响应式系统与 VDOM 的开销。

---

## 12. 音频生命周期与防泄漏设计

早期版本曾存在「点击关闭或加载中切页后 BGM 仍在后台播放」的问题，现已通过 **音频管理器 + 异步会话守卫 + 全生命周期兜底** 三重机制彻底根治：

1. **`PvzAudioManager` (`src/pvz/engine/PvzAudio.js`)**
   - **全量引用追踪**：所有在播 MP3 短音效登记在 `activeSfx`（最大并发 `MAX_CONCURRENT_SFX = 12`，超出自动回收最旧句柄），所有 Web Audio 合成振荡器登记在 `activeOscillators`。
   - **彻底销毁句柄 (`_disposeAudioElement`)**：清空 `onended`/`onerror`、`pause()`、`currentTime = 0`、`removeAttribute('src')` 并调用 `audio.load()` 强制中断底层缓冲流。
   - **静音与暂停状态解耦**：`setPaused(paused)` 独立管理战斗暂停/切后台时的挂起与恢复，绝不污染用户的全局静音偏好 `muted`。
   - **高频节流**：同一 MP3 音效 `55ms` 内去重，同一 Web Audio 合成音效 `38ms` 内去重，防止大波齐射破音。
   - **`stopAll()` 一键静默**：同时执行 `stopBgm()` + `stopSfx()`，立即停止 BGM、全部 MP3 音效及断开所有振荡器。
2. **异步加载防竞态 (`battleSessionId`)**
   - `startLevel()` 每次递增局部 `sessionId = ++battleSessionId`，在 `await sharedPvzAssets.loadAll()` 和 `await nextTick()` 返回后双重校验 `isMounted && sessionId === battleSessionId && viewMode === 'battle'`；若加载期间用户已关闭或切换路由，直接中止并清空，绝不延迟拉起 BGM 或 `requestAnimationFrame`。
3. **全链路退出兜底**
   - 战斗关闭 `exitBattle()`、返回首页 `closePvzToHome()`、跳转学习 `goStudy()`；
   - Vue 生命周期：`onBeforeRouteLeave`、`onDeactivated`、`onBeforeUnmount`、`onUnmounted` 均调用 `shutdownPvz()`；
   - 切后台监听：`visibilitychange` 在 `document.hidden` 时自动暂停战斗并挂起音频（非战斗态直接 `stopAll()`）；
   - 全局路由守卫：`App.vue` 监听 `route.fullPath`，一旦从 `/pvz` 或 `/plants-vs-zombies` 离开，额外兜底调用 `pvzAudio.stopAll()`。

---

## 13. 本地资源中间件与持久化存储

### 13.1 本地精简素材目录、`vite.config.js` 中间件与 `.vercelignore`
- **精简素材目录 (`public/pvz-assets/`)**：从 82 MB（988 文件）原始 `pvz/` 备份中仅提取实际使用的 **48 个文件（总计 `4.18 MB`）**并纳入 Git，其中 6 张高清场景图转为同分辨率渐进式 JPG（`0.79 MB`），29 张透明 PNG 保持精确像素坐标（`1.04 MB`），8 场景复用 3 首轻量化原版循环 BGM + 10 项原版音效（`2.34 MB`）。
- **开发 / 预览 Range 流式中间件**：`vite.config.js` 中 `createPvzLocalAssetsPlugin()` 将 `/pvz-assets/*` 映射至 `public/pvz-assets/`，响应 `<audio>` 的 HTTP `206 Partial Content` 分段 Range 请求并在 `res.on('close')` 时释放流句柄；生产构建由 Vite 原生将 `public/pvz-assets/` 同步至 `dist/pvz-assets/`。
- **Vercel 轻量化上传 (`.vercelignore`)**：显式排除 `pvz/`（82 MB 本地原始素材备份）、`front/`、`admin/`、`backend/`、`docs/`、`tests/`、`dist/`、`node_modules/`，确保 `vercel --prod` 与 Git 自动构建总上传体积仅约 **8 MB**。

### 13.2 `localStorage` 持久化数据结构
1. **每日学习积分账本** — Key: `kids_daily_sun_ledger_v1`
   ```json
   {
     "date": "2026-12-29",
     "earnedTotal": 120,
     "spentTotal": 15,
     "sources": { "pinyin": 0, "english": 0, "poetry": 0, "big99": 0, "geo": 0, "bonus": 120 },
     "logs": [{ "time": "09:30", "subject": "pvz", "delta": -15, "reason": "挑战 1-1 初守前院草坪" }]
   }
   ```
2. **冒险模式进度** — Key: `kids_pvz_adventure_progress_v1`
   ```json
   {
     "maxClearedLevel": 3,
     "themeId": "auto",
     "hasTrophy": false,
     "clearedLevels": {
       "1": { "clearedAt": "2026-12-29T01:30:00.000Z", "bestKills": 26 }
     }
   }
   ```

### 13.3 全局页面集成 (`src/App.vue`)
- 顶部导航栏展示解锁徽章（未解锁显示 `🔒`，已解锁显示 `☀️ 今日积分`）。
- 处于 `/pvz` 页面时自动隐藏右下角 `<FloatingVoiceRecorder v-if="route.name !== 'pvz'" />`，避免遮挡右下角草坪格子。

---

## 14. 自动化测试与校验命令

### 14.1 PvZ 相关单元测试清单（共 13 项，全项目合计 49 项）
- **`tests/pvz-engine.test.js`（10 项）**：
  1. 8 大场景与全部原版素材文件磁盘完整性、10 关波次与僵尸数量合法性校验；
  2. 第 3 关难度适中验证（单棵豌豆射手稳定击杀路障僵尸、向日葵产阳速度验证）；
  3. 读报僵尸破报加速暴走、铁栅门护盾破损掉落、小鬼僵尸脆皮快击；
  4. 渐进难度缩放生效 + 高难黑铁骑士、小丑魔盒引信与寒冰延缓、伽刚特尔巨人 Boss 瞬爆抗性与半血抛小鬼、除草机无视 Boss 上限；
  5. 标准关卡种植扣阳、进入冷却、向日葵产阳与批量收集；
  6. 寒冰射手减速、樱桃炸弹 3×3 瞬爆、除草机横扫整行；
  7. 撑杆跳越过第 0 列不漏过除草机、铁铲铲除、保龄球坚果斜向弹射；
  8. 60fps 下就绪土豆雷必然引爆不被白啃、窝瓜起跳精准追踪高速僵尸；
  9. 火爆辣椒整行清场、全波清空判定胜利；
  10. `PvzAudioManager.stopAll()` 彻底停止 BGM 与在播音效、暂停不污染全局静音状态。
- **`tests/daily-points.test.js`（3 项）**：
  1. 每日学习积分严格大于解锁门槛才开启游戏（含自定义 100 分门槛测试）；
  2. 消费积分不影响当日解锁状态，并正确映射开局初始阳光；
  3. 跨自然日自动重置每日学习积分账本。

### 14.2 常用校验命令

**macOS / Linux：**
```bash
npm test          # 运行全部 49 项 Node 单元测试
npm run lint      # ESLint 检查 src/
npm run typecheck # TypeScript 类型检查 (tsconfig.check.json)
npm run build     # 生产构建并同步 dist/pvz-assets
```

**Windows PowerShell 5.1：**
```powershell
node --test (Get-ChildItem tests\*.test.js | ForEach-Object { $_.FullName })
node .\node_modules\eslint\bin\eslint.js src
node .\node_modules\typescript\bin\tsc -p tsconfig.check.json
```

---

## 15. 二次开发与扩展指南

### 15.1 新增一种植物
1. 在 `pvz/plantscard/` 放入透明 PNG，并在 `src/pvz/config/assets.js` 的 `PVZ_IMAGES` 注册键名；
2. 在 `src/pvz/config/plants.js` 的 `PLANTS_CONFIG` 添加配置，并按需加入 `ADVENTURE_PLANT_ORDER`；
3. 在 `src/pvz/engine/GameEngine.js` 的 `updatePlants()` 中补充该植物的行为分支；
4. 如需专属攻击特效或待机动作，在 `src/pvz/engine/Renderer.js` 绘制对应渲染逻辑；
5. 在 `src/pvz/config/levels.js` 的目标关卡 `availablePlants` / `unlockPlant` 中开放，并补充 `tests/pvz-engine.test.js` 用例。

### 15.2 新增一种僵尸
1. 在 `src/pvz/config/zombies.js` 的 `ZOMBIES_CONFIG` 中新增配置（指定 `tier`、血量、防具类型、移速与特殊标记）；
2. 在 `src/pvz/engine/GameEngine.js` 的 `spawnZombie()` / `damageZombie()` / `updateZombies()` 中实现其独特机制；
3. 在 `src/pvz/engine/ZombieRigRenderer.js` 的 `drawZombieRig()` 与 `drawDebrisItem()` 中补充专属外观与防具掉落碎片（注意保持 Safari 14 Canvas 2D 兼容）；
4. 若配有金属防具，可在 `src/pvz/engine/PvzAudio.js` 的 `armor_hit` 分支中加入对应 `armorType`；
5. 在 `src/pvz/config/levels.js` 的波次中编排登场，并更新单元测试覆盖。

### 15.3 新增一个主题场景或关卡
- **新增场景**：在 `assets.js` 注册底图 `scene_*`、可选 `mower_*` 与 `bgm_*`，并在 `PVZ_THEMES` 追加配置（校准 `tileSamples` 采样框）；大厅主题选择器与离屏预烘焙渲染器会自动适配。
- **新增关卡**：在 `levels.js` 的 `PVZ_LEVELS` 追加关卡对象；若总关卡数突破 10 关，需同步更新 `usePvzProgress.js` 中的上限 `10`、`PvzView.vue` 的下一关按钮判断 (`currentLevelId < 10`) 以及 `tests/pvz-engine.test.js` 的关卡数量断言。
