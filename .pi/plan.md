# LMGal 实现计划：RMXP-Hero 网页版

> 设计文档：`.pi/specs/SPEC.md` 及 `.pi/specs/modules/`
> 源仓库：`/home/dingli/LLMGal/RMXP-Hero/`
> 技术栈：Vite 5 + Phaser 3.80 + TypeScript 5.x（strict + noUnusedLocals）+ `@savannstm/marshal`

## 总进度（截至 2026-06-23）

| 阶段 | 内容 | 状态 | 提交 |
|---|---|---|---|
| P0 | 基础设施（脚手架 + 资产管线 + RGSS 垫片 + 窗口系统） | ✅ 完成 | 5a8e225 |
| P1 | 开局系统（标题画面 + 角色创建） | ✅ 完成 | 2303e0f |
| P2 | 地图系统（渲染 + 探索 + 事件交互） | ✅ 完成 | e152179 / 8f791c6 |
| P3 | 菜单系统 | ✅ 完成 | f6404e1 |
| P4 | 战斗系统（9 个模块） | ✅ 完成 | 8890444 |
| P5 | 存档系统 + 循环依赖修复 | ✅ 完成 | 37c353f |
| P6 | 商店系统（事件 302 + Scene_Shop + Window_Shop*） | ✅ 完成 | d5a028f |
| P7 | 任务系统基础（RPG_Task + Game_Task + 存档接入） | ✅ 第一阶段完成 | 0e3429e |
| P8 | 武功/学艺基础（RPG_Kungfu + RPG_Skill 扩展 + study tick） | ✅ 第一阶段完成 | bf34e4a |
| P9 | 学艺场景壳（Scene_Study 学习列表 + study tick 接入） | ✅ 第一阶段完成 | 77d5765 |
| P10 | 学艺续学/进度条（Window_StudyProgress + 继续/取消确认） | ✅ 第一阶段完成 | ab26edc |
| P11 | 学艺事件入口（Interpreter script → Game_Temp → Scene_Map → Scene_Study） | ✅ 第一阶段完成 | 3a30832 |
| P12 | 秘籍学艺入口（GmudItem skill_list + Scene_Item → Scene_Study） | ✅ 第一阶段完成 | bcdb296 |
| P13 | 秘籍门派限制（运行态 class/gender + 读书入逍遥） | ✅ 第一阶段完成 | 61c4a90 |
| P14 | 夫妻传授学艺入口（actor couple_kf_list + studyType=2） | ✅ 第一阶段完成 | 6294e7a |
| P15 | 菜花宝典确认分支（男性二次确认 + gender=2） | ✅ 第一阶段完成 | b2efb1f |
| P16 | Scene_Event 请教入口（NPC/夫妻菜单 → Scene_Study） | ✅ 第一阶段完成 | 913b1e3 |
| P17 | Scene_Event 脚本入口（Interpreter → Game_Temp → Scene_Map → Scene_Event） | ✅ 第一阶段完成 | f80321c |
| P18 | Scene_Event 交易入口（NPC 菜单 → Scene_Shop） | ✅ 第一阶段完成 | 4178bed |
| P19 | Scene_Event 战斗入口（NPC 菜单 → Scene_Battle） | ✅ 第一阶段完成 | 361a77e |
| P20 | Scene_Event 查看入口（NPC 菜单 → 状态窗口） | ✅ 第一阶段完成 | 4aae8eb |
| P21 | Scene_Event 拜师入口（NPC 菜单 → teacher/class） | ✅ 第一阶段完成 | b949f09 |
| P22 | Scene_Event 夫妻传授/接受状态机（菜单 → marryStep） | ✅ 第一阶段完成 | 85d9852 |
| P23 | Scene_Event 浏览器 smoke 与生产态可观测性 | ✅ 完成 | cdddd8d |
| P24 | Scene_Event 交谈/隐藏任务第一阶段 | ✅ 第一阶段完成 | 0c623e6 |
| P25 | Scene_Event 中年妇人找物任务确认 | ✅ 第一阶段完成 | 8572974 |
| P26 | Scene_Event 顾炎武领奖入口 | ✅ 第一阶段完成 | 6ae59c5 |
| P27 | Scene_Event 平一指击杀任务与战斗回写 | ✅ 第一阶段完成 | 3868448 |
| P28 | 三大任务超时奖励清零与 0 奖励文本 | ✅ 第一阶段完成 | edcc792 |
| P29 | 捕快通缉犯任务生成与战斗清理 | ✅ 第一阶段完成 | ccf71fb |
| P30 | 通缉犯动态地图事件与真实 198 战斗入口 | ✅ 第一阶段完成 | 6d56a06 |
| P31 | 通缉犯奖励发放与战斗奖励 UI | ✅ 第一阶段完成 | 648417f |
| P32 | 坛主单敌战斗与坛任务奖励发放 | ✅ 第一阶段完成 | 5d7a162 |
| P33 | 铸剑挑战入口、四段战斗与通关传送 | ✅ 第一阶段完成 | de7950e |
| P34 | 状态页任务摘要与浏览器验证 | ✅ 第一阶段完成 | b3e8804 |
| P35 | Scene_Event 非 NPC 拾取/喝水事件 | ✅ 第一阶段完成 | 1b15002 |
| P36 | Scene_Event 非 NPC 钓鱼/义工/告示牌 | ✅ 第一阶段完成 | 773ecd8 |
| P37 | Scene_Event 非 NPC 喝酒/坛地图跳转 | ✅ 第一阶段完成 | 49a0087 |
| P38 | Scene_Event 非 NPC BOSS 对话与战斗 | ✅ 第一阶段完成 | 37a90e3 |
| P39 | Scene_Event 非 NPC 上吊确认 | ✅ 第一阶段完成 | 277121a |
| P40 | Scene_Event 非 NPC 桃花源小屋入口 | ✅ 第一阶段完成 | 8c21102 |
| P41 | Scene_Event 非 NPC 游戏厅菜单壳 | ✅ 第一阶段完成 | 3daae61 |
| P42 | Scene_Event 非 NPC 铸剑首次类别选择 | ✅ 第一阶段完成 | 6af8f49 |
| P43 | Scene_Event 非 NPC 铸剑重铸确认 | ✅ 第一阶段完成 | a7e0d13 |
| P44 | Scene_Event 非 NPC 桃花源已有房屋返回 | ✅ 第一阶段完成 | 9f452e2 |
| P45 | Scene_Event 非 NPC 桃花源首次发现与山大王 | ✅ 第一阶段完成 | 9e6438c |
| P46 | Scene_Event 非 NPC 铸剑命名输入 | ✅ 第一阶段完成 | f219282 |
| P47 | Scene_Event 非 NPC 游戏厅小游戏 | ✅ 第一阶段完成 | 1fdf8ea |
| P48 | Scene_Event 夫妻 kf_list 接受协议 | ✅ 第一阶段完成 | c7de1d4 |
| P49 | Scene_Skill 武功分类与装备 | ✅ 第一阶段完成 | 84e34e8 |
| P50 | 装备拳脚武功物理攻击加成 | ✅ 第一阶段完成 | 8d46d11 |
| P51 | 装备兵刃武功物理攻击加成 | ✅ 第一阶段完成 | f3a462a |
| P52 | 轻功/基础招架普通攻击命中率 | ✅ 第一阶段完成 | c7f83b9 |
| P53 | 法术武功技能伤害/命中率 | ✅ 第一阶段完成 | f0060ae |
| P54 | 招架匹配攻击武功加成 | ✅ 第一阶段完成 | c186f55 |
| P55 | 学艺地图背景/帧率对齐 | ✅ 第一阶段完成 | ee55eb5 |
| P56 | 独立招架槽 UI/存档 | ✅ 第一阶段完成 | fadf054 |
| P57 | Game_Character 移动路线覆盖率补强 | ✅ 完成 | eb9b08a |
| P58 | Scene_Skill 覆盖率补强 | ✅ 完成 | 35dfd27 |
| P59 | Scene_Item 覆盖率补强 | ✅ 完成 | ed39834 |
| P60 | Game_Event 覆盖率补强 | ✅ 完成 | c8a961a |
| P61 | Scene_Item 秘籍错误对话窗口 | ✅ 第一阶段完成 | 本轮提交 |
| P62 | 内功/法术资源规则 | ✅ 第一阶段完成 | 7516bb6 |
| P63 | 法术特殊状态 | ✅ 第一阶段完成 | d980153 |
| P64 | 绝招冷却/互斥门禁 | ✅ 第一阶段完成 | 43fc7c4 |
| P65 | Game_Battler 覆盖率补强 | ✅ 完成 | 本轮提交 |

验收现状：`npm test` 602/602 通过；`npm run build` 干净；`npm run export` 产出 96 data + 69 地图 + manifest；`npm run verify:browser-smoke -- <url>` 已在 dev server 与 production preview 各跑通（新游戏/创建/地图/非 NPC 拾取物品/拾取武器/拾取防具/喝水/游戏厅确认与放弃/游戏厅跳舞毯得分/游戏厅投铅球得分/钓鱼/义工/告示牌/喝酒/坛地图跳转/BOSS 对话与 196 号战斗/上吊二次确认取消/桃花源小屋传送/桃花源已有房屋返回/桃花源首次发现与山大王/铸剑首次类别选择/铸剑重铸确认/铸剑命名输入/商店购买/Scene_Event 交易/交谈/隐藏任务交换/中年妇人找物确认/顾炎武领奖/过期找物任务奖励清零/0 奖励文本/捕快发布通缉犯/通缉犯真实地图事件/198 号恶人战斗/通缉奖励 UI/击杀清理/坛主单敌战斗/坛奖励 UI/干匠铸剑挑战入口/四段墨邪挑战/通关传送铸剑谷/平一指发击杀任务/目标 NPC 战斗/战斗结果回写/拜师/夫妻传授取消/夫妻接受 kf_list 成功/武功分类装备/装备拳脚攻击加成/装备兵刃类型与刀法攻击状态/轻功与基础招架命中率/菜单/装备/状态页任务摘要/任务状态/武功潜能与铸剑挑战状态存档/继续）；最新全量 c8 为 92.25% statements / 77.12% branches。

---

## 全局约束

- 代码分层目录：`src/rgss`、`src/data`、`src/systems`、`src/scenes`、`src/shell`
- 路径别名：`@rgss`、`@data`、`@systems`、`@scenes`、`@shell` → `src/<层>`
- TypeScript strict + `noUnusedLocals` 开启
- 测试框架：Vitest（jsdom 环境）
- 覆盖率目标：生产代码 100%（纯函数模块），UI 模块至少核心逻辑覆盖
- 提交粒度：每个 GREEN 通过后提交一次

---

# P0：基础设施

依赖顺序：

```
project-scaffold (无依赖，最先)
   ├── asset-pipeline
   ├── rgss-core
   └── rgss-render
          └── rgss-window
```

## Task 1：project-scaffold（脚手架）✅

**目标**：建立可构建、可启动的 Phaser + TS 项目骨架。

**TDD 验证（RED→GREEN）**：

- [x] RED：断言 `tsconfig.compilerOptions.strict === true` 且 paths 含全部别名
- [x] GREEN：配置 tsconfig
- [x] RED：断言 `package.json` 含 phaser/vite/vitest/marshal 依赖与脚本
- [x] GREEN：写好 package.json
- [x] 运行 `npm install` 成功
- [x] 运行 `npm run build` 产出 `dist/`
- [x] 提交

**验收**：`npm install && npm run build && test -d dist` ✅

## Task 2：asset-pipeline（数据导出管线）✅

**目标**：Node 脚本把 `RMXP-Hero/Data/*.rxdata`、`Gmud*.dat` 解析为 `public/data/*.json`，处理图形音频，生成 manifest。

**TDD 验证**：

- [x] RED：真实 Map001.rxdata → JSON 有 width>0/height>0/data 多图层/events/tileset_name
- [x] GREEN：实现 marshal-loader + map-exporter
- [x] RED：GmudKungfu.dat → JSON 可解析且含 name
- [x] GREEN：实现 gmud-exporter
- [x] RED：manifest 条目数与处理文件数一致
- [x] GREEN：实现 manifest
- [x] 运行 `npm run export` 产出全部 `public/data/*.json`（94 数据 + 69 地图 + 213 图 + 21 音频）
- [x] 提交

**验收**：`npm run export` ✅

## Task 3：rgss-core（Input/Audio/Graphics 垫片）✅

**目标**：实现 RMXP 的 Input、Audio、Graphics 三个模块，包裹 Phaser。

**TDD 验证**：

- [x] RED：keydown 序列断言 trigger/press/dir4
- [x] GREEN：实现 `src/rgss/Input.ts`
- [x] RED：Graphics.freeze → transition 完成，frame_count 递增
- [x] GREEN：实现 `src/rgss/Graphics.ts`
- [x] RED：Audio.bgm_play 调用 Phaser Sound.play（mock）
- [x] GREEN：实现 `src/rgss/Audio.ts`
- [x] 运行 `npm test -- rgss/core` 通过
- [x] 提交

**验收**：`npm test -- rgss/core` ✅

## Task 4：rgss-render（Bitmap/Sprite/Viewport/Font 垫片）✅

**目标**：用 Phaser 实现位图与精灵渲染原语。

**TDD 验证**：

- [x] RED：Bitmap fill_rect 取像素
- [x] GREEN：实现 Bitmap（Phaser CanvasTexture）
- [x] RED：Sprite z 序/opacity/zoom
- [x] GREEN：实现 Sprite
- [x] RED：Viewport 裁剪
- [x] GREEN：实现 Viewport
- [x] 运行 `npm test -- rgss/render` 验证
- [x] 提交

**验收**：`npm test -- rgss/render` ✅

## Task 5：rgss-window（Window 基类系统，依赖 rgss-render）✅

**目标**：实现 Window_Base/Selectable/Command/Help。

**TDD 验证**：

- [x] RED：WindowCommand item_max/index/回绕
- [x] GREEN：实现 WindowCommand + Selectable
- [x] RED：WindowHelp.set_text 显示文本
- [x] GREEN：实现 WindowHelp
- [x] RED：WindowBase 用 windowskin 绘制背景和边框
- [x] GREEN：实现 WindowBase
- [x] 运行 `npm test -- rgss/window` 通过
- [x] 提交

**验收**：`npm test -- rgss/window` ✅

---

# P1：开局系统（标题画面 + 角色创建）✅

## Task 6：data-game-state（全局状态容器）✅

**文件**：Game_System / Game_Switches / Game_Variables / Game_SelfSwitches / Game_Temp / Game_Screen / Game_Picture / index
**参考**：Script/013-019
**TDD**：默认 500 开关/变量、set/get、selfswitch 键格式 1_2_A、timer、screen tone 每帧衰减
**验收**：`npm test -- data/game-state` ✅

## Task 7：data-actors-party（角色与队伍）✅

**文件**：Game_Actor / Game_Actors / Game_Party / index
**参考**：Script/024/025/027/029 + Actors.json（潘小莲）/ GmudCore.json
**TDD**：name=潘小莲、level1→2 maxhp/atk 增加、装备增减属性、Party gain/lose gold、gain/lose item、add_actor
**验收**：`npm test -- data/actors-party` ✅

## Task 8：scene-framework（场景框架 + Title/Begin/Create）✅

**文件**：Scene / Scene_Title / Scene_Begin / Scene_Create / scene-registry / index
**参考**：Script/074/075/077
**TDD**：菜单 3 项、选新游戏跳 Begin、退出 scene=null、Begin 确认跳 Create、Create 产出 actor 入 party
**验收**：`npm test -- scenes` + `npm run build` ✅

**整体验收**：npm test 全绿 + npm run build 成功 + 浏览器能跑标题画面+创建角色 ✅

---

# P2：地图系统（渲染 + 探索 + 事件交互）✅

提交：e152179（地图数据层+事件解释器）、8f791c6（渲染桥接 + 流程打通）

**已实现**：

- 数据层：Game_Map / Game_Character / Game_Event / Game_Player + Interpreter
- 系统：Spriteset_Map / Sprite_Character（角色精灵桥接）
- 场景：Scene_Map（含_handleMenu / _handleTransfer /_handleSceneCalls）
- 渲染桥接修复：角色精灵黑影 + 裁切坐标 + texture frame（提交 84bb05d 等）

**验收**：`npm test -- data/map` + `npm test -- systems` ✅

---

# P3：菜单系统 ✅

提交：f6404e1

**已实现**：

- Scene_Menu（6 项命令：物品/技能/装备/状态/存档/退出）
- Window_MenuCommand
- 子场景：Scene_Item / Scene_Skill / Scene_Status（装备待实现）

**验收**：`npm test -- scenes/menu` ✅

---

# P4：战斗系统（9 个模块）✅

提交：8890444（详见 `.pi/plan-p4.md`）

**数据层**：RPG_Item/Weapon/Armor/Skill、Game_Battler/Enemy/Troop
**战斗逻辑层**：damage / states / actions / result / ai
**场景层**：Scene_Battle / Sprite_Battler / Window_BattleStatus / Window_BattleCommand / Arrow_Base/Enemy/Actor / Spriteset_Battle

**验收**：`npm test` + `npm run build` ✅（329/329 通过）

---

# P5：存档系统 + 循环依赖修复 ✅

提交：37c353f

## 存档系统（新增）

- [x] `src/shell/save.ts`：saveGame/loadGame/hasSave/deleteSave + 内存 storage fallback（jsdom localStorage 不可用）
- [x] `src/scenes/menu/Scene_Save.ts`：3 槽存档界面
- [x] 数据层序列化：Game_Actor/Actors/Party/System/Switches/Variables/SelfSwitches 加 toJSON/restore
- [x] 测试：tests/shell/save.test.ts + tests/scenes/menu/Scene_Save.test.ts（全绿）

## 循环依赖修复

- [x] 根因：scene-registry → Scene_Battle → Scene_Map → Spriteset_Map → Game_Map → Game_Event → Game_Character → globals → 回到场景图，导致模块加载期崩溃
- [x] scene-registry 移除 Scene_Menu/Scene_Battle 静态 import
- [x] menuCalling/battleCalling 处理移至 Scene_Map._handleSceneCalls()
- [x] Scene_Map 构造函数加可选 registry 参数；6 处 new Scene_Map 全部传入 registry
- [x] 空安全守卫：Game_Character.moveto / Game_Event.checkEventTriggerAuto
- [x] globals.setGameMap/setGamePlayer 同步到 globalThis

## 待办

- [x] 提交 P5 改动
- [x] Scene_Menu 子菜单补全：物品/技能/状态已接入，装备入口已接到 Scene_Item 装备交互

---

# P6：商店系统 ✅

参考：`RMXP-Hero/Script/104 - Scene_Shop.rb`、`056 - Window_ShopDialog.rb`、`057 - Window_ShopBuy.rb`、`058 - Window_ShopSell.rb`、`059 - Window_ShopNumber.rb`、`072 - Interpreter 6.rb`。

**已实现**：

- [x] `Window_ShopDialog` / `Window_ShopBuy` / `Window_ShopSell` / `Window_ShopNumber`
- [x] `shop-data.ts` 统一 RGSS 事件商品 tuple、库存条目与价格映射
- [x] `Scene_Shop`：买入、卖出、数量确认、取消返回地图
- [x] `Interpreter.command_302`：处理事件商店指令并合并后续 605 商品行
- [x] `Scene_Map._handleSceneCalls()`：响应 `$game_temp.shopCalling`，动态切入 `Scene_Shop`，避免恢复 registry 静态场景 import
- [x] `globals.setGameTemp()` / `syncToGlobalThis()` 同步 `__game_temp`，支持运行时、存档与浏览器 smoke 观测

**验收**：

- [x] `npm test -- WindowShop Scene_Shop Interpreter Scene_Map globals` 通过（54/54）
- [x] `npm run build` 通过
- [x] `npm test` 通过（373/373）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（89.57% statements / 79.36% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

---

# P7：任务系统基础 ✅

参考：`RMXP-Hero/Script/010 - RPGTask.rb`、`028 - Game_Task.rb`。

**已实现**：

- [x] `RPG_Task`：加载并规范化 `GmudTask.json` 的 `npc_list`、`find_list`、`quest_list`、`bad_map`、`bad_area`、`tan_reward` 等任务静态表
- [x] `Game_Task`：义工任务、石料任务、三大任务候选过滤/生成、奖励发放、隐藏任务可完成判定、任务状态序列化
- [x] `Game_Actor` 增加 `pot` / `gainPot()`，用于任务潜能奖励
- [x] `$game_task` 接入 `globals.ts`、`globalThis.__game_task` 和 `save.ts`
- [x] `tools/browser-smoke.mjs` 增加任务状态保存/读档断言

**验收**：

- [x] `npm test -- RPG_Task Game_Task globals save` 通过（23/23）
- [x] `npm run build` 通过
- [x] `npm test` 通过（384/384）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（89.80% statements / 78.24% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 通缉犯 `set_badman` 动态 NPC/敌人克隆与地图事件接入
- [x] 三大任务 NPC 对话事件链路接入 Scene_Event
- [x] 坛任务奖励、铸剑挑战与相关 battle result 分支完整接入
- [x] 任务 UI / 状态追踪展示

---

# P8：武功/学艺基础 ✅

参考：`RMXP-Hero/Script/008 - RPGKungfu.rb`、`009 - RPGSkill.rb`、`087 - Scene_Study.rb`、`024 - Game_Actor 1.rb`、`025 - Game_Actor 2.rb`。

**已实现**：

- [x] `RPG_Kungfu`：加载并规范化 `GmudKungfu.json` 的 id、名称、类型、关联技能与攻防文本
- [x] `RPG_Skill`：扩展 Gmud 技能字段（描述、hp/fp/mp 消耗、类型、目标、学习条件、文本、互破/法术数据），保持原战斗字段兼容
- [x] `Game_Actor`：武功列表、等级、学艺点数、装备标记、20 项上限、潜能 clamp、经验门槛检查与序列化恢复
- [x] `studyKungfuStep()`：按 Ruby `Scene_Study` 语义实现单步学艺，包含读书花费、潜能/金钱消耗、资质/福缘速度、升级阈值与失败原因
- [x] `globals.syncToGlobalThis()` 同步 `__game_actor`，让存档系统、浏览器 smoke 与运行时观测共享同一 actor
- [x] `tools/browser-smoke.mjs` 增加潜能与武功等级的保存/读档断言

**验收**：

- [x] `npm test -- RPG_Kungfu RPG_Skill Game_Actor study save globals` 通过（38/38）
- [x] `npm run build` 通过
- [x] `npm test` 通过（398/398）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.06% statements / 78.71% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `Scene_Study` 第一阶段场景壳与学习列表
- [x] `Scene_Study` 续学确认/进度条
- [x] NPC 教师事件入口第一阶段接入（脚本命令数字形式）
- [x] 秘籍物品入口第一阶段接入（`GmudItem.skill_list`）
- [x] 秘籍门派限制第一阶段接入（读书入逍遥 + 非本门阻止）
- [x] 夫妻传授 `studyType=2` 第一阶段接入（`actor.coupleKungfuList`）
- [x] `Scene_Study` 教师请教入口第一阶段接入（`Scene_Event` 菜单）
- [x] `Scene_Study` 教师事件完整接入（自定义 Scene_Event 拜师链路；P16/P21）
- [x] `Scene_Skill` 武功菜单交互音效对齐 Ruby，空分类/基础功夫/知识按 C 播放 buzzer，进入/返回/装备写入对应 SE
- [x] 师徒/夫妻/帮派等可学武功列表来源与 Ruby 事件链路接入（`Scene_Map` 按 `studyType` 从 NPC/秘籍/夫妻列表解析，`Scene_Event` 与 `Scene_Item` 入口测试覆盖教师、夫妻、秘籍三类 Ruby 链路）
- [x] 练功规则层第一阶段接入（`practiceList` / `practiceKungfuStep` 对齐 Ruby 可练列表、武器/基础功夫/经验/内力上限检查与单步进度）
- [x] `Scene_Practice` 练功入口第一阶段接入（主菜单入口、Ruby 文案错误提示、进度条与 browser smoke 覆盖）
- [x] 特殊技能资源消耗第一阶段接入（HP/FP/MP 成本、Ruby 动态 FP 与 `magic_data` MP 成本、资源不足不执行）
- [x] `Scene_Battle` 技能命令第一阶段接入（从装备武功推导攻击型绝招并执行资源消耗）
- [x] 武功装备、特殊技能使用、练功与战斗公式完整联动
- [x] 武功列表/学艺状态在菜单或任务 UI 中展示（`Scene_Skill` 显示武功列表与等级/学习点数帮助文本，browser smoke 覆盖菜单入口、列表展示与装备持久化）

---

# P9：学艺场景壳 ✅

参考：`RMXP-Hero/Script/087 - Scene_Study.rb`。

**已实现**：

- [x] `Scene_Study`：可直接构造教师武功列表，显示 `GmudKungfu.json` 名称与教师等级
- [x] C 键调用 `studyKungfuStep()`，成功时刷新等级/潜能/进度提示
- [x] B 键返回 `Scene_Map`，延续现有场景返回模式并传入 registry
- [x] 失败路径提示：潜能不足、金钱不足、经验不足、列表已满、等级上限
- [x] `src/scenes/index.ts` 导出 `Scene_Study` 及相关类型

**验收**：

- [x] `npm test -- Scene_Study study` 通过（11/11）
- [x] `npm run build` 通过
- [x] `npm test` 通过（402/402）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.10% statements / 78.36% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] Interpreter/事件脚本接入教师、秘籍、夫妻传授入口（P11/P12/P14）
- [x] 按 Ruby 补齐续学确认窗口和学习进度条
- [x] 学习期间帧率/地图背景行为补齐（P55）
- [x] 师徒/夫妻/秘籍 skill list 数据源接入（P11/P12/P14/P16）

---

# P10：学艺续学/进度条 ✅

参考：`RMXP-Hero/Script/087 - Scene_Study.rb`。

**已实现**：

- [x] `Window_StudyProgress`：绘制学习进度条，公开 points/required/level/ratio 方便测试与场景观测
- [x] `Scene_Study` 非升级学习显示进度条，升级后隐藏进度并打开“继续/取消”确认窗口
- [x] 确认窗口“继续”会继续学习当前武功，“取消”/B 返回学习列表且不额外消耗潜能
- [x] 确认期间学习列表 inactive，避免输入同时作用到列表和确认窗口
- [x] `src/rgss/window/index.ts` 导出 `Window_StudyProgress`

**验收**：

- [x] `npm test -- Scene_Study WindowStudy tests/rgss/window/index.test.ts` 通过（9/9）
- [x] `npm run build` 通过
- [x] `npm test` 通过（406/406）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.14% statements / 78.53% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 学艺从事件解释器实际切入 `Scene_Study`（`Scene_Study.new(id,type)` 数字形式）
- [x] 学艺期间地图背景/帧率表现与 Ruby 进一步对齐（P55）
- [x] 使用导出的教师、秘籍、夫妻传授数据源替代测试构造列表（P11/P12/P14）

---

# P11：学艺事件入口 ✅

参考：`RMXP-Hero/Script/073 - Interpreter 7.rb`、`082 - Scene_Event 2.rb`、`087 - Scene_Study.rb`。

**已实现**：

- [x] `Game_Temp` 增加 `studyCalling` / `studyId` / `studyType` / `studySkillList`
- [x] `Interpreter.command_355` 保持“不 eval Ruby”原则，只识别数字形式 `Scene_Study.new(id)` / `Scene_Study.new(id,type)`，并兼容 655 续行拼接
- [x] `Scene_Map._handleSceneCalls()` 响应 `studyCalling`，动态 import `Scene_Study`
- [x] NPC 教师数据源从 `public/data/Enemies.json` 的 `skill_list` 转为 `Scene_Study` 学习列表
- [x] 保持原有非学艺 Ruby script 跳过行为，不执行任意脚本

**验收**：

- [x] `npm test -- Game_Temp Interpreter Scene_Map Scene_Study` 通过（53/53）
- [x] `npm run build` 通过
- [x] `npm test` 通过（408/408）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.20% statements / 78.60% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `Scene_Event` NPC 菜单“请教”链路接入 `Scene_Study`
- [x] 秘籍 item `skill_list` 解析后接入 `studyType=1`
- [x] 夫妻传授 `studyType=2` 与 actor couple skill list 接入（P14/P48）

---

# P12：秘籍学艺入口 ✅

参考：`RMXP-Hero/Script/004 - RPGItem.rb`、`088 - Scene_Item.rb`。

**已实现**：

- [x] `RPG_Item` 解析 `GmudItem.json` 的 `description`、`is_book`、`skill_list`
- [x] `Scene_Map` 的 `studyType=1` 改用 `GmudItem.json`，脚本入口可从秘籍读取学习列表
- [x] `Scene_Item` 使用秘籍时检查读书识字等级，符合条件后直接切入 `Scene_Study`
- [x] 普通恢复物品、武器/防具装备路径保持原行为
- [x] 使用秘籍不消耗物品，符合当前 Ruby 读书入口语义

**验收**：

- [x] `npm test -- RPG_Item Scene_Item Scene_Map` 通过（20/20）
- [x] `npm run build` 通过
- [x] `npm test` 通过（412/412）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.29% statements / 78.56% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `菜花宝典` 性别/确认分支与 Ruby 文本进一步对齐
- [x] 读书门派限制、逍遥派 class 切换与 actor class mutation 接入
- [x] 夫妻传授 `studyType=2` 与 actor couple skill list 接入

---

# P13：秘籍门派限制 ✅

参考：`RMXP-Hero/Script/024 - Game_Actor 1.rb`、`020 - Game_Battler 1.rb`、`088 - Scene_Item.rb`。

**已实现**：

- [x] `Game_Actor` 运行态默认门派改为 `0`，对齐 Ruby `Game_Actor#initialize`
- [x] `Game_Actor` 增加可序列化/恢复的 `classId` 与 `gender`
- [x] `Scene_Item.readBook` 对齐 Ruby 文本：读书识字不足提示“你还是文盲！”
- [x] 已有非逍遥门派角色阅读秘籍时提示“还是先练好本门武功吧。”且不进入学艺
- [x] 无门派或逍遥派角色阅读秘籍后切为逍遥派 `classId=9`，再进入 `Scene_Study`

**验收**：

- [x] `npm test -- Game_Actor Scene_Item` 通过（22/22）
- [x] `npm run build` 通过
- [x] `npm test` 通过（413/413）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.38% statements / 78.54% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `菜花宝典` 男性二次确认、自宫后 `gender=2` 与女性拒绝分支
- [x] `Scene_Item` 的秘籍错误提示切换到 Ruby 对话窗口形态
- [x] 夫妻传授 `studyType=2` 与 actor couple skill list 接入

---

# P14：夫妻传授学艺入口 ✅

参考：`RMXP-Hero/Script/087 - Scene_Study.rb`、`086 - Scene_Event 6.rb`。

**已实现**：

- [x] `Game_Actor` 增加 `coupleKungfuList` 运行态数据，格式对齐 Ruby `couple_kf_list`
- [x] `Game_Actor.setCoupleKungfuList()` 规范化 `[武功ID, 等级]` 元组并过滤非法项
- [x] `Game_Actor.toJSON()/restore()` 保存与恢复夫妻传授武功列表
- [x] `Scene_Map._resolveStudySkillList()` 在 `studyType=2` 时读取 `actor.coupleKungfuList`
- [x] `Scene_Study` 复用现有学习列表与学习流程，不新增静态场景 import

**验收**：

- [x] `npm test -- Game_Actor Scene_Map` 通过（25/25）
- [x] `npm run build` 通过
- [x] `npm test` 通过（414/414）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.39% statements / 78.52% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `Scene_Event` 夫妻 NPC 菜单“请教”链路接入 `Scene_Study`
- [x] `Scene_Event` 夫妻 NPC 菜单传授/接受与空列表接受第一阶段状态机
- [x] `coupleNetwork` 适配器收发 `request_player_crc` / `player_crc` / `kf_list` / `success` / `error_player`
- [x] 联机传授/接受协议接入配置驱动 WebSocket 实际收发

---

# P15：菜花宝典确认分支 ✅

参考：`RMXP-Hero/Script/088 - Scene_Item.rb`、`106 - New_Data.rb`。

**已实现**：

- [x] `Scene_Item` 增加内部确认窗口，复用 `WindowCommand`
- [x] 男性 `gender=0` 第一次读 `菜花宝典` 显示“真的要修炼吗？”
- [x] 第一次确认后显示“不后悔吗？”，第二次确认后设置 `gender=2`
- [x] 自宫确认完成后不立即进入学艺，需再次阅读才进入 `Scene_Study`，对齐 Ruby
- [x] 女性 `gender=1` 阅读 `菜花宝典` 不弹确认、不进入学艺、不改物品
- [x] 放弃确认或 B 取消时不改变 `gender` / `classId`

**验收**：

- [x] `npm test -- Scene_Item Game_Actor` 通过（25/25）
- [x] `npm run build` 通过
- [x] `npm test` 通过（417/417）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.45% statements / 78.51% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `Scene_Item` 的秘籍错误提示切换到 Ruby 对话窗口形态
- [x] `菜花宝典` 分支补音效与更完整的 UI 层次（确认文案切到 `$data_text.caihua_ask*`，女性/文盲/非本门失败与 B 取消写入 `$game_system.lastSe`；`npm run build`、`npm test` 552/552 通过）

---

# P16：Scene_Event 请教入口 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb`、`082 - Scene_Event 2.rb`、`086 - Scene_Event 6.rb`。

**已实现**：

- [x] `Scene_Event` 从占位场景扩展为可构造 NPC/夫妻菜单的场景
- [x] 普通 NPC 菜单根据 `Enemies.json.type` 与 `actor.teacherId` 决定是否显示“请教”
- [x] 师父菜单选择“请教”可直接进入 `Scene_Study`
- [x] 独行大侠 `id=7` 保留经验门槛，不足 200000 经验时显示 Ruby 文本
- [x] 夫妻菜单选择“请教”可从 `actor.coupleKungfuList` 进入 `Scene_Study`
- [x] `Game_Actor` 增加 `teacherId`，并纳入 `toJSON()/restore()`
- [x] 无参 `new Scene_Event()` 生命周期仍保持兼容

**验收**：

- [x] `npm test -- Scene_Event Game_Actor Scene_Map Scene_Study` 通过（36/36）
- [x] `npm run build` 通过
- [x] `npm test` 通过（420/420）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.33% statements / 78.02% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `$scene = Scene_Event.new(...)` 事件脚本入口接入（保持不 eval）
- [x] 拜师链路接入
- [x] 交易链路接入
- [x] 战斗链路接入
- [x] 查看链路接入
- [x] 夫妻菜单“传授/接受”与空列表接受第一阶段状态机

---

# P17：Scene_Event 脚本入口 ✅

参考：`RMXP-Hero/Script/073 - Interpreter 7.rb`、`106 - New_Data.rb`、`081 - Scene_Event 1.rb`。

**已实现**：

- [x] `Game_Temp` 增加 `eventCalling` / `eventType` / `eventId` / `eventNumber`
- [x] `Interpreter.command_355` 识别数字形式 `$scene=Scene_Event.new(type,id,number)`，并兼容 655 续行
- [x] 保持“不 eval Ruby”原则，非数字 `Scene_Event.new(...)` 不调度
- [x] `Scene_Map._handleSceneCalls()` 响应 `eventCalling`，动态 import `Scene_Event`
- [x] `Scene_Event` 保留 Ruby 构造参数 type/id/number，其中 NPC 菜单继续使用 id

**验收**：

- [x] `npm test -- Game_Temp Interpreter Scene_Map Scene_Event` 通过（55/55）
- [x] `npm run build` 通过
- [x] `npm test` 通过（423/423）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.36% statements / 78.17% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] `Scene_Event` 非 NPC type 分支第一阶段（物品/武器/防具拾取、喝水）接入
- [x] `Scene_Event` 非 NPC type 分支第二阶段（钓鱼、义工、告示牌）接入
- [x] `Scene_Event` 非 NPC type 分支第三阶段（喝酒、坛地图跳转）接入
- [x] `Scene_Event` 非 NPC type 分支第四阶段（BOSS 对话与战斗）接入
- [x] `Scene_Event` 非 NPC type 分支第五阶段（上吊确认）接入
- [x] `Scene_Event` 非 NPC type 分支第六阶段（桃花源小屋入口）接入
- [x] `Scene_Event` 非 NPC type 分支第七阶段（游戏厅菜单壳）接入
- [x] `Scene_Event` 非 NPC type 分支第八阶段（铸剑首次类别选择）接入
- [x] `Scene_Event` 非 NPC type 分支第九阶段（铸剑重铸确认/不改名完成）接入
- [x] `Scene_Event` 非 NPC type 分支第十阶段（桃花源已有房屋返回）接入
- [x] `Scene_Event` 非 NPC type 分支第十一阶段（桃花源首次发现/山大王）接入
- [x] `Scene_Event` 非 NPC type 分支第十二阶段（铸剑命名输入）接入
- [x] `Scene_Event` 非 NPC type 剩余分支（游戏厅小游戏）接入（P47）
- [x] 拜师链路接入
- [x] 交易链路接入
- [x] 战斗链路接入
- [x] 查看链路接入
- [x] 夫妻菜单“传授/接受”与空列表接受第一阶段状态机

---

# P18：Scene_Event 交易入口 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb`、`082 - Scene_Event 2.rb`、`104 - Scene_Shop.rb`。

**已实现**：

- [x] `Scene_Event` NPC 菜单选择“交易”时动态切入 `Scene_Shop`
- [x] 商品列表读取 `Enemies.json.sell_item`，归一化为现有商店 goods tuple
- [x] 保持商店场景现有买入/卖出逻辑，不新增静态场景循环依赖
- [x] 无商品商人按 Ruby `actor.sell_list` 等价规则进入当铺卖出模式
- [x] 当铺卖出列表按 Gmud `can_sell` 过滤，并跳过已装备武器/防具

**验收**：

- [x] `npm test -- Scene_Event Scene_Shop` 通过（10/10）
- [x] `npm run build` 通过
- [x] `npm test` 通过（424/424）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.42% statements / 78.09% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 按 Ruby `actor.sell_list` 精细化当铺/卖出限制
- [x] 交易菜单接入真实地图 NPC 交互 smoke

---

# P19：Scene_Event 战斗入口 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb`、`084 - Scene_Event 4.rb`。

**已实现**：

- [x] `Scene_Event` NPC 菜单选择“战斗”时动态切入 `Scene_Battle`
- [x] 使用 NPC id 作为当前战斗 troop id，对齐现有 `Scene_Battle` 数据入口
- [x] 清理 `$game_temp.menuCalling/menuBeep`，并记录 `$game_temp.battleTroopId`
- [x] 保持动态 import，避免扩大场景静态依赖环

**验收**：

- [x] `npm test -- Scene_Event Scene_Battle` 通过（11/11）
- [x] `npm run build` 通过
- [x] `npm test` 通过（425/425）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.51% statements / 78.15% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] Boss/type 参数、战斗 BGM、胜负后特殊事件分支对齐 Ruby
  - [x] `Scene_Event.call_battle` 记录 `mapBgm` 并按 `bossBattle` 选择 `battle_bgm`/`boss_bgm`
  - [x] `Scene_Battle` 进入战斗设置 `inBattle`，胜利/逃跑/回地图时还原 `mapBgm`
  - [x] `Scene_Map` 随机遇敌路径保存 `mapBgm`，播放 `battle_start_se` 与 `battle_bgm`
  - [x] Boss 战胜利设置 `toEnd = enemy.id - 193` 并切入 `Scene_Scroll`
- [x] 真实地图 NPC 发起战斗的浏览器交互 smoke

---

# P20：Scene_Event 查看入口 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb`、`084 - Scene_Event 4.rb`。

**已实现**：

- [x] `Scene_Event` NPC 菜单选择“查看”时隐藏菜单并显示状态窗口
- [x] 状态窗口按 Ruby `npc_status_text` 展示 NPC 名称、年龄、等级评价、出手评价、携带物与 `des_text`
- [x] 携带物名称从 Items/Weapons/Armors 数据表解析，并按 Ruby 包含武器装备
- [x] 查看状态下按 B/C 按 Ruby `update_text` 语义返回地图

**验收**：

- [x] `npm test -- Scene_Event` 通过（7/7）
- [x] `npm run build` 通过
- [x] `npm test` 通过（426/426）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.43% statements / 77.70% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 等级/攻击评价文本按 Ruby `$data_system.levels/attack_lv` 补齐
- [x] 真实地图 NPC 查看入口浏览器交互 smoke

---

# P21：Scene_Event 拜师入口 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb`、`084 - Scene_Event 4.rb`、`106 - New_Data.rb`。

**已实现**：

- [x] `Scene_Event` NPC 菜单选择“拜师”时执行门派限制与教师条件判断
- [x] 读取 `GmudTask.json.teacher_need`，支持无条件、性别、武功等级、内力上限、悟性/身法基础判断
- [x] 拜师成功后设置 `actor.teacherId` 与 `actor.classId`
- [x] 保留 Ruby 文本：自创门派、已有其他门派、商宝震/平婆婆基础拜师文案与拜师成功文本

**验收**：

- [x] `npm test -- Scene_Event` 通过（10/10）
- [x] `npm run build` 通过
- [x] `npm test` 通过（429/429）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.42% statements / 77.28% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 完整导出 Ruby `$data_text.baishi_text`，覆盖所有师父文案
- [x] 补齐外貌、先天/后天属性、法力等条件的运行态数据源
- [x] 拜师成功后的多段文本队列与真实地图交互 smoke

---

# P22：Scene_Event 夫妻传授/接受状态机 ✅

参考：`RMXP-Hero/Script/086 - Scene_Event 6.rb`、`106 - New_Data.rb`。

**已实现**：

- [x] 夫妻菜单“传授”隐藏菜单并进入 `marryStep=2` 客户端连接准备状态
- [x] 夫妻菜单“接受”隐藏菜单并进入 `marryStep=5` 服务端等待状态
- [x] 夫妻菜单“请教”在 `actor.coupleKungfuList` 为空时按 Ruby 语义跳到接受状态
- [x] 使用 Ruby 文本“请输入对方IP地址”“等待对方操作……”“取消连接！”
- [x] 联机准备状态下按 B 进入 `marryStep=3` 取消状态

**验收**：

- [x] `npm test -- Scene_Event` 通过（13/13）
- [x] `npm run build` 通过
- [x] `npm test` 通过（432/432）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.42% statements / 77.34% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 实现 `kf_list` / `success` 的武功列表收发与本地协议钩子
- [x] 收到 `kf_list` 后写入 `actor.coupleKungfuList` 并显示“接受成功！”
- [x] 夫妻接受成功路径 browser smoke
- [x] 实现 `request_player_crc` / `player_crc` 与 Ruby 兼容 CRC 校验路径
- [x] 接入真实 WebSocket 会话层（`globalThis.__llmgalCoupleNetwork` / `localStorage` URL 配置）

---

# P23：Scene_Event 浏览器 smoke 与生产态可观测性 ✅

参考：`tools/browser-smoke.mjs`、`src/scenes/scene-registry.ts`。

**已实现**：

- [x] `SceneRegistry` 同步 `globalThis.__scene_registry` 与 `__current_scene_name`，便于浏览器 smoke 读取当前场景
- [x] `Scene` 增加稳定 `sceneName` 观测入口，`Scene_Map` / `Scene_Event` / `Scene_Shop` 覆盖硬编码名称，避免 production preview 下 constructor name 被压缩导致 smoke 误判
- [x] `tools/browser-smoke.mjs` 的 `appState` 增加 `sceneName`、`sceneNpcId`、`marryStep`、`teacherId`、`classId`
- [x] 浏览器 smoke 通过真实 `Scene_Map._handleSceneCalls()` 调度 `Scene_Event`，覆盖 NPC 交易、拜师、夫妻传授取消状态机
- [x] smoke 最终保存并继续读档，断言 `teacherId=39`、`classId=1` 与既有任务/潜能/武功/装备状态一并持久化
- [x] 修复 `WindowHelp.set_text()` 绑定 Phaser 场景后不刷新文本对象的问题，夫妻传授/取消和拜师提示在浏览器中可见

**验收**：

- [x] `npm test -- golden Scene_Event Scene_Map Scene_Shop scene-registry` 通过（60/60）
- [x] `npm run build` 通过
- [x] `npm test` 通过（433/433）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.49% statements / 77.48% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 浏览器 smoke 的静态角色 NPC、NPC 26 tile 事件与动态平一指目标改为从真实地图事件脚本定位，并通过地图确认键触发；`eventCalling` 仅保留非 NPC 事件
- [x] 浏览器 smoke 从地图角色碰撞/确认键触发真实 NPC 事件，而不是直接注入 `eventCalling`
- [x] 夫妻联机协议完成后补传授/接受成功路径的浏览器 smoke

---

# P24：Scene_Event 交谈/隐藏任务第一阶段 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb`、`084 - Scene_Event 4.rb`、`074 - Scene_Title.rb`。

**已实现**：

- [x] `tools/lib/gmud-exporter.mjs` 解包 `GmudCore.dat` 的压缩核心段，新增导出 `public/data/GmudSystem.json` 与 `public/data/GmudText.json`
- [x] `Scene_Event` 菜单“交谈”接入真实 `$data_text.normal_talk` / `sp_talk_text`，显示 NPC 专属对话并按键返回地图
- [x] `Scene_Event` 交谈后识别 `GmudTask.quest_list` 隐藏任务，满足物品条件时显示 `quest_talk` 确认窗口
- [x] 隐藏任务确认后按 Ruby 语义处理交换/展示物品奖励，更新 `Game_Party` 库存并显示完成文本
- [x] 村长交谈第一阶段接入 `Game_Task.setTask(1)`，可发布拜访任务并写入 `visitId` / `visitName`
- [x] 浏览器 smoke 覆盖 NPC 交谈、隐藏任务确认、库存交换奖励，并验证读档后奖励仍持久化

**验收**：

- [x] `npm run export` 通过（96 data / 69 maps / 213 graphics / 21 audio）
- [x] `npm test -- gmud-exporter Scene_Event Game_Task RPG_Task` 通过（30/30）
- [x] `npm run build` 通过
- [x] `npm test` 通过（437/437）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.60% statements / 77.12% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 中年妇人找物任务的“给予物品完成任务”确认链路
- [x] 顾炎武领奖入口与奖励发放
- [x] 平一指击杀任务与战斗结果回写
- [x] 通缉犯动态事件与奖励 UI
- [x] `GmudSystem.json` 逐步替换仍在硬编码的菜单/文案常量（NPC `menu_type` 与 `$data_text.have_school` 已接入导出数据；`npm run build`、`npm test` 550/550 通过）

---

# P25：Scene_Event 中年妇人找物任务确认 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb`、`084 - Scene_Event 4.rb`。

**已实现**：

- [x] `Scene_Event` 的三大任务对话从村长扩展到中年妇人（NPC 10）
- [x] 找物任务已发布且玩家持有目标物品时，按 Ruby `$data_text.woman_ask` 显示确认窗口
- [x] 确认后扣除 1 个目标物品，清空 `findType/findId`，写入 `guReward=findReward`，设置 `finishFlag=true`
- [x] 完成后显示 `$data_text.finish_task_text`，再次按键返回地图
- [x] 浏览器 smoke 覆盖找物确认、物品扣除、任务奖励标记与读档持久化

**验收**：

- [x] `npm test -- Scene_Event` 通过（17/17）
- [x] `npm run build` 通过
- [x] `npm test` 通过（438/438）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.59% statements / 76.88% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 顾炎武领奖入口与 `Game_Task.taskReward()` UI
- [x] 平一指击杀任务与战斗结果回写
- [x] 通缉犯动态事件、奖励 UI 与真实地图 NPC 事件链路

---

# P26：Scene_Event 顾炎武领奖入口 ✅

参考：`RMXP-Hero/Script/084 - Scene_Event 4.rb`、`028 - Game_Task.rb`。

**已实现**：

- [x] `Scene_Event` 的“交谈”接入 NPC 31 顾炎武领奖分支
- [x] 有待领奖任务时调用 `Game_Task.taskReward()`，按 Ruby 70% 经验 / 30% 潜能语义发放奖励并清除 `finishFlag`
- [x] 奖励文本使用导出的 `$data_text.reward_text` / `reward_exp_text` / `reward_pot_text` / `reward_money_text`
- [x] 没有待领奖任务时显示 `$data_text.gu_no_reward`
- [x] 浏览器 smoke 覆盖中年妇人完成任务后找顾炎武领奖，并断言经验/潜能变化与读档路径稳定

**验收**：

- [x] `npm test -- Scene_Event` 通过（18/18）
- [x] `npm run build` 通过
- [x] `npm test` 通过（439/439）
- [x] `npx c8 --reporter=text --reporter=lcov npm test` 通过（90.63% statements / 76.74% branches）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5174/` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过

**后续范围**：

- [x] 平一指击杀任务与战斗结果回写
- [x] 通缉犯动态事件、奖励 UI 与真实地图 NPC 事件链路
- [x] 任务超时奖励清零与更多奖励文本分支补测

---

# P27：Scene_Event 平一指击杀任务与战斗回写 ✅

参考：`RMXP-Hero/Script/084 - Scene_Event 4.rb`、`099 - Scene_Battle 4.rb`、`024 - Game_Actor 1.rb`。

**已实现**：

- [x] `Game_Actor` 增加并序列化 `morals` / `killNum` / `badmanKill` / `taskKill` / `killList`
- [x] `Scene_Event` 接入 NPC 26 平一指：高道德拒绝、低道德发布击杀任务、已有目标时提示未完成、战斗完成后可进入待领奖状态
- [x] `systems/battle/result.ts` 增加击杀任务回写：目标敌人死亡后记录 NPC kill、`taskKill += 1`、`killId=-1`、`finishFlag=true`
- [x] `Scene_Battle` 调用 `applyResult(..., $game_task)`，让 NPC 战斗胜利能更新三大任务状态
- [x] 生产构建场景名稳定化：`Scene.sceneName` 优先读取静态场景名，避免类名压缩导致 browser smoke 误判
- [x] 战斗可视层修复：地图 spriteset dispose 销毁 tilemap layers，战斗命令/状态窗口绑定 Phaser 场景且避免重叠
- [x] 浏览器 smoke 覆盖平一指发任务、目标 NPC 战斗、战斗完成回写、保存/继续后的 `actorTaskKill=1`

**验收**：

- [x] `npm test -- Scene_Event battle/result Game_Actor Scene_Battle` 通过
- [x] `npm test -- Scene_Battle Spriteset_Map` 通过（12/12）
- [x] `npm run build` 通过
- [x] `npm test` 通过（444/444）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过（dev）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过（production preview）

**后续范围**：

- [x] 通缉犯动态事件、奖励 UI 与真实地图 NPC 事件链路
- [x] 任务超时奖励清零与更多奖励文本分支补测
- [x] 坛任务/铸剑挑战奖励分支与战斗结算继续补齐

---

# P28：三大任务超时奖励清零与 0 奖励文本 ✅

参考：`RMXP-Hero/Script/084 - Scene_Event 4.rb` 的 `task_finish`，以及 `028 - Game_Task.rb` 的 `give_reward`。

**已实现**：

- [x] `Game_Task.completeTask(type)` 统一结算拜访/找物/击杀三大任务，完成时间超过任务允许时间 1200 秒时将 `guReward` 清为 0
- [x] 找物确认、拜访回报、平一指击杀回写统一调用 `completeTask()`，避免各分支各自复制奖励逻辑
- [x] `RewardResult` 增加 `showExp/showPot/showMoney`，对齐 Ruby “参数小于 0 才隐藏文本”的语义，0 奖励会显示 `0 点...`
- [x] 浏览器 smoke 增加过期找物任务路径：完成过期任务、顾炎武领奖、断言页面文本包含 `0 点`

**验收**：

- [x] `npm test -- Game_Task Scene_Event battle/result Scene_Battle` 通过（40/40）
- [x] `npm run build` 通过
- [x] `npm test` 通过（447/447）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过（dev）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过（production preview）
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p28-r2/17d-scene-event-expired-gu-yanwu-reward.png`，确认显示 `你被奖励了： 0 点实战经验`

**后续范围**：

- [x] 通缉犯动态事件、奖励 UI 与真实地图 NPC 事件链路
- [x] 坛任务/铸剑挑战奖励分支与战斗结算继续补齐

---

# P29：捕快通缉犯任务生成与战斗清理 ✅

参考：`RMXP-Hero/Script/028 - Game_Task.rb#set_badman`、`084 - Scene_Event 4.rb#arrest_talk`、`099 - Scene_Battle 4.rb`。

**已实现**：

- [x] `Game_Task.setBadman()` 生成通缉地点、姓名、计数/轮次、奖励和 198 号恶人派生数据，并同步到 `Game_Temp.badmanPlace/badMan`
- [x] `Game_Task.clearWanted()` / `wantedExpired()` / `wantedCooldownReady()` / `giveWantedReward()` 提供后续地图事件、捕快领奖和战斗清理入口
- [x] `Scene_Event` 接入 NPC 3 捕快交谈：低道德拒绝、已有任务未过期提示、冷却完成后发布新通缉犯任务
- [x] 战斗结算识别死亡的 198 号恶人，增加 `actor.badmanKill` 并清空 `wantedPlace` / `badmanPlace`
- [x] `loadGame()` 恢复后同步 `globalThis.__game_actor` 到队伍主角，避免继续读档后浏览器/运行态看到旧 actor
- [x] 浏览器 smoke 覆盖捕快发布通缉犯任务，并断言 `taskWantedPlace`、`badmanPlace`、`badmanName` 同步

**验收**：

- [x] `npm test -- save Game_Task Game_Temp Scene_Event battle/result Scene_Battle` 通过（56/56）
- [x] `npm run build` 通过
- [x] `npm test` 通过（452/452）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过（dev）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过（production preview）
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p29-r2/17f-scene-event-catcher-wanted.png`，确认捕快通缉犯文本显示地图名和恶人姓名

**后续范围**：

- [x] 将通缉犯动态数据挂到真实地图事件刷新中，而不是只通过捕快对话与运行态保存
- [x] 捕快领奖 UI 接入 `giveWantedReward()`，覆盖击杀恶人后的领奖流程
- [x] 通缉犯真实地图战斗入口与浏览器 smoke
- [x] 坛任务/铸剑挑战奖励分支与战斗结算继续补齐

---

# P30：通缉犯动态地图事件与真实 198 战斗入口 ✅

参考：`RMXP-Hero/Script/013 - Game_Temp.rb`、`028 - Game_Task.rb#create_badman`、`031 - Game_Map.rb`、`026 - Game_Enemy.rb`、`099 - Scene_Battle 4.rb`。

**已实现**：

- [x] 拆分 Ruby 语义：`Game_Task.wantedData` 保持 198 号恶人的战斗数据，`Game_Temp.badMan` 改为可插入地图的 `MapEventData`
- [x] `Game_Task.setBadman()` 按 `bad_area` 生成动态通缉犯坐标、事件图像（`Bad_Man` / `Bad_Woman`）与脚本入口 `Scene_Event.new(0,198)`
- [x] `Game_Map._buildEvents()` 在当前地图等于 `badmanPlace` 时追加动态通缉犯事件，并分配不冲突的事件 id
- [x] `save.loadGame()` 在任务恢复后同步 `Game_Temp.badmanPlace/badMan`，保证读档后地图 setup 仍能挂载通缉犯事件
- [x] `Scene_Event` 的 198 号 NPC 信息读取 `Game_Task.wantedData`，`Scene_Battle` 的 troopId 198 直接构造动态恶人战斗
- [x] 浏览器 smoke 从捕快发布任务继续到目标地图，触发动态地图事件，进入 198 战斗，击杀后确认 `wantedPlace/badmanPlace` 清零且 `actor.badmanKill` 增加

**验收**：

- [x] `npm test -- Game_Task Game_Temp Game_Map Scene_Map Scene_Event Scene_Battle battle/result save` 通过（84/84）
- [x] `npm run build` 通过
- [x] `npm test` 通过（455/455）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p30-r2`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p30`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p30/17g-wanted-badman-map-event.png` 与 `17i-wanted-badman-battle.png`，确认动态地图 NPC 与生成恶人战斗显示正常

**后续范围**：

- [x] 捕快领奖 UI 接入 `giveWantedReward()`，覆盖击杀恶人后的领奖流程
- [x] 坛任务/铸剑挑战奖励分支与战斗结算继续补齐

---

# P31：通缉犯奖励发放与战斗奖励 UI ✅

参考：`RMXP-Hero/Script/099 - Scene_Battle 4.rb#update_phase5_reward` 与 `028 - Game_Task.rb#give_wanted_reward`。

**已实现**：

- [x] `systems/battle/result` 在击杀 198 号恶人时调用 `Game_Task.giveWantedReward()`，实际发放 `wantedReward` 经验与 `wantedReward / 4` 潜能
- [x] `BattleResult` 返回 `wantedReward`，`Scene_Battle` 在通缉犯胜利后进入 `reward` 阶段，显示奖励文本，确认后再回地图
- [x] 新增 `src/scenes/reward-text.ts` 复用 `$data_text.reward_text` / `reward_exp_text` / `reward_pot_text` / `reward_money_text`，顾炎武领奖与通缉奖励共用同一套文本格式
- [x] 奖励阶段隐藏战斗状态窗口，避免奖励文本与 HP/SP 状态重叠
- [x] 浏览器 smoke 断言通缉奖励 UI 出现，并验证经验/潜能增加、读档后既有潜能状态仍可稳定恢复

**验收**：

- [x] `npm test -- battle/result Scene_Battle Scene_Event` 通过（35/35）
- [x] `npm run build` 通过
- [x] `npm test` 通过（455/455）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p31-r3`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p31-r2`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p31-r2/17j-wanted-badman-reward.png`，确认显示 `你被奖励了： ... 点实战经验 ... 点潜能` 且无状态窗口重叠

**后续范围**：

- [x] 坛任务奖励分支与战斗结算继续补齐
- [x] 铸剑挑战奖励分支与战斗结算继续补齐

---

# P32：坛主单敌战斗与坛任务奖励发放 ✅

参考：`RMXP-Hero/Script/028 - Game_Task.rb#give_tan_reward`、`084 - Scene_Event 4.rb#task_talk`、`099 - Scene_Battle 4.rb#update_phase5_tan`。

**已实现**：

- [x] `Game_Actor` 增加 `tanId`、`gainMaxSp()` 与 `raiseKungfuLevels()`，并将 `tanId/maxspBonus` 纳入存档恢复
- [x] `Game_Task.giveTanReward()` 按 Ruby 的 1-8 关奖励表发放经验、金钱、内力上限与武功等级奖励，并推进 `tanId`
- [x] `systems/battle/result` 识别死亡的 163-170 号坛主，记录击杀、移除对应坛地图物品，并返回坛奖励文本
- [x] `Scene_Battle` 在没有 Troop 数据但存在 NPC enemy 模板时 fallback 为单敌战斗，使 163-170 号 NPC 可直接进入战斗
- [x] `Scene_Battle` 复用 reward 阶段显示坛奖励文本，确认后返回地图
- [x] 浏览器 smoke 覆盖 163 号青龙坛主单敌战斗、奖励 UI、`tanId` 推进与地图物品消耗

**验收**：

- [x] `npm test -- Game_Actor Game_Task battle/result Scene_Battle` 通过（40/40）
- [x] `npm run build` 通过
- [x] `npm test` 通过（459/459）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p32`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p32`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p32/17n-tan-leader-reward.png`，确认显示 `你得到了50000经验值。`

**后续范围**：

- [x] 铸剑挑战奖励分支与战斗结算继续补齐

---

# P33：铸剑挑战入口、四段战斗与通关传送 ✅

参考：`RMXP-Hero/Script/084 - Scene_Event 4.rb#sword_talk`、`082 - Scene_Event 2.rb#update_sword_battle`、`096 - Scene_Battle 1.rb`、`099 - Scene_Battle 4.rb#show_sword_battle/#show_sword_pass/#update_phase6`。

**已实现**：

- [x] `Game_Actor` 增加 `swordBattle`，并纳入 `toJSON()/restore()`，支持旧 Ruby 风格 `sword_battle`
- [x] `Scene_Event` 对齐干匠 148 号 NPC：经验达到 150000 且未击杀墨邪时，交谈进入铸剑挑战确认；已通关时交谈传送到 67 号铸剑谷 9,11
- [x] `Scene_Battle` 增加 `battleType=1` 铸剑挑战模式，读取 `GmudTask.sword_weapon` 的四把挑战武器，逐轮发放并装备指定武器
- [x] 铸剑挑战胜利校验当前武器，正确则移除临时武器并进入下一轮；不匹配或失败时显示 Ruby 文本并返回地图；四轮通过后写入 `actor.swordBattle=true` 并传送铸剑谷
- [x] `WindowHelp` 二行文本实际显示位置修正，`splitHelpText()` 按中文标点拆分长铸剑文本，避免 64px 帮助窗截断
- [x] 浏览器 smoke 覆盖干匠入口、确认挑战、四段墨邪战斗、通关文本、铸剑谷传送、临时武器清理与存档/继续恢复 `swordBattle`

**验收**：

- [x] `npm test -- help-text WindowHelp Scene_Event Scene_Battle Game_Actor` 通过（53/53）
- [x] `npm run build` 通过
- [x] `npm test` 通过（465/465）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p33-final`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p33`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p33/17q-sword-challenge-start.png`，确认铸剑挑战提示分两行完整显示；查看 `/tmp/llmgal-browser-smoke-preview-p33/17t-sword-valley.png`，确认通关传送到铸剑谷

---

# P34：状态页任务摘要与浏览器验证 ✅

参考：当前 `Scene_Menu` → `Scene_Status` 菜单路径、`Game_Task` 运行态任务字段与既有任务 smoke 状态。

**已实现**：

- [x] `Window_Status` 可接收 `Game_Task`，在角色属性和装备后显示任务摘要
- [x] 状态页展示顾炎武领奖数值、通缉任务、拜访任务、找物任务、击杀任务与义工编号；无任务时显示“暂无进行中的任务”
- [x] `Scene_Menu` 状态入口向 `Scene_Status` 传入 `$game_task`
- [x] 浏览器 smoke 在保存前打开状态页，断言 `顾炎武领奖 88`、`寻找 糖葫芦`、`义工 2` 实际渲染

**验收**：

- [x] `npm test -- Scene_Status Scene_Menu WindowStatus` 通过（10/10）
- [x] `npm run build` 通过
- [x] `npm test` 通过（466/466）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p34-task-status`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p34-task-status`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p34-task-status/25b-task-status.png`，确认状态页显示任务摘要

---

# P35：Scene_Event 非 NPC 拾取/喝水事件 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#get_item/#drink_water`、`082 - Scene_Event 2.rb#update_text`。

**已实现**：

- [x] `Scene_Event.start()` 按 `eventType` 分流，非 NPC 事件不再创建 NPC 菜单，而是进入文本确认返回地图流程
- [x] type 1/2/3 分别接入物品、武器、防具拾取，按 `eventNumber` 写入 `Game_Party` 库存并显示 `发现name。`
- [x] type 5 喝水事件接入第一阶段，显示 Ruby 文本并回复当前角色 HP
- [x] 浏览器 smoke 覆盖 `Scene_Event.new(1,2,2)` 拾取包子、`Scene_Event.new(2,2)` 拾取匕首、`Scene_Event.new(3,3)` 拾取绿牡丹、`Scene_Event.new(5)` 喝水并返回地图

**验收**：

- [x] `npm test -- Scene_Event` 通过（30/30）
- [x] `npm run build` 通过
- [x] `npm test` 通过（469/469）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p35-nonnpc`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p35-nonnpc`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p35-nonnpc/04c-non-npc-weapon-pickup.png`，确认非 NPC 拾取文本显示正常

---

# P36：Scene_Event 非 NPC 钓鱼/义工/告示牌 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#fish/#free_work/#arrest_board`、`082 - Scene_Event 2.rb#update_fish`。

**已实现**：

- [x] type 4 钓鱼事件接入：检查已装备 31 号钓竿、HP>40 才能开始，按 Ruby 消耗 40 HP，鱼篓存在时成功获得 17 号鲤鱼
- [x] type 7 义工事件接入：匹配 `$game_task.freeWork` 后调用 `checkWorkHp()` 扣体力，按 Ruby 文案队列展示并发放 20 经验/10 潜能/50 金钱
- [x] type 9 告示牌事件接入：低道德显示玩家通缉文本，已有通缉任务时显示恶人姓名和地图，否则显示治安良好
- [x] `WindowBase` 在 Phaser renderer context 暂不可用时延迟同步 Phaser Text，避免 CDP/manual tick 刷新文本时崩溃
- [x] 浏览器 smoke 覆盖钓鱼开始/上钩/入鱼篓、义工奖励、告示牌通缉文本并返回地图

**验收**：

- [x] `npm test -- Scene_Event` 通过（35/35）
- [x] `npm run build` 通过
- [x] `npm test` 通过（475/475）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p36-nonnpc-rest`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p36-nonnpc-rest`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p36-nonnpc-rest/04h-non-npc-fishing-success.png`、`04i-non-npc-free-work.png`、`04j-non-npc-wanted-board.png`，确认文本显示正常

---

# P37：Scene_Event 非 NPC 喝酒/坛地图跳转 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#drink_wine/#move_to_tan/#move_to_map`。

**已实现**：

- [x] type 11 喝酒事件第一阶段：有 16 号女儿红时消耗 1 个，回退通缉/石料任务计时 10800 秒，并显示 Ruby 喝酒文本；无女儿红直接返回地图
- [x] type 13 坛地图跳转：按 `GmudTask.tan_map_xy` 的 0-based 入口坐标切换到指定地图和坐标
- [x] `Scene_Event` 支持 start 阶段产生的立即返回/切图延迟到首个 update 执行，避免 `SceneRegistry` 当前 tick 清掉 pending scene
- [x] 浏览器 smoke 覆盖喝酒文本/计时变化与 `Scene_Event.new(13,59,0)` 跳转 59 号地图入口

**验收**：

- [x] `npm test -- Scene_Event` 通过（38/38）
- [x] `npm run build` 通过
- [x] `npm test` 通过（478/478）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p37-nonnpc-wine-transfer`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p37-nonnpc-wine-transfer`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p37-nonnpc-wine-transfer/04k-non-npc-drink-wine.png`、`04l-non-npc-tan-transfer.png`，确认文本和跳转地图显示正常

---

# P38：Scene_Event 非 NPC BOSS 对话与战斗 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#boss_fight`、`083 - Scene_Event 3.rb#update_boss/#update_text_gp`。

**已实现**：

- [x] type 8 BOSS 事件按 Ruby 条件选择 BOSS：道德 `>=160` 进入东方求败分支；道德 `<100` 且杀过 125 号进入道德和尚分支；其他进入“我是谁”分支
- [x] `GmudText.boss_text` 的 `[说话人标记, 文本]` 队列转为连续文本显示，文本结束后设置 `$game_temp.bossBattle=true` 并进入对应 195/196/197 敌人战斗
- [x] 浏览器 smoke 覆盖高道德 BOSS 对话、196 号东方求败战斗、战斗后回图并复位临时 BOSS 标志

**验收**：

- [x] `npm test -- Scene_Event` 通过（39/39）
- [x] `npm run build` 通过
- [x] `npm test` 通过（479/479）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p38-nonnpc-boss`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p38-nonnpc-boss`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-preview-p38-nonnpc-boss/04m-non-npc-boss-dialogue.png`、`04n-non-npc-boss-battle.png`，确认 BOSS 文本和战斗显示正常

---

# P39：Scene_Event 非 NPC 上吊确认 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#suicide`、`083 - Scene_Event 3.rb#update_kill_self`。

**已实现**：

- [x] type 10 上吊事件接入：无 5 号武器麻绳时只显示 Ruby 文本并返回地图；有麻绳时进入二次确认状态
- [x] 确认窗口复用 `WindowCommand(["确定", "放弃"])`，显示 `suicide_ask` 文本；取消/B 返回地图
- [x] 选择确定时调用 `clearAllSaves()` 删除本地存档，并动态切换回 `Scene_Title`，避免在 `Scene_Event` 静态 import 标题场景引入新循环
- [x] 浏览器 smoke 覆盖有麻绳进入上吊二次确认、确认框显示与取消回图；单测覆盖确认后清档并回标题

**验收**：

- [x] `npm test -- Scene_Event` 通过（41/41）
- [x] `npm run build` 通过
- [x] `npm test` 通过（481/481）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p39-suicide`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p39-suicide`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p39-suicide/04o-non-npc-suicide-text.png`、`04p-non-npc-suicide-confirm.png`，确认上吊文本与二次确认窗口显示正常

---

# P40：Scene_Event 非 NPC 桃花源小屋入口 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#go_to_home` 与 `GmudSystem.home_position`。

**已实现**：

- [x] `Game_Actor` 增加 `haveNewHome` 与 `roomLevel`，并兼容恢复 Ruby 风格 `have_new_home` / `room_level`
- [x] type 16 桃花源小屋入口接入：按 `roomLevel` 读取 `home_position`，即时切换到对应房屋地图坐标
- [x] 浏览器 smoke 覆盖设置二级房屋后触发 `Scene_Event.new(16)`，进入 68 号房屋地图并在后续流程前清理临时房屋状态

**验收**：

- [x] `npm test -- Game_Actor Scene_Event` 通过（57/57）
- [x] `npm run build` 通过
- [x] `npm test` 通过（482/482）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p40-home-transfer`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p40-home-transfer`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p40-home-transfer/04q-non-npc-home-transfer.png`，确认二级房屋地图显示正常

---

# P41：Scene_Event 非 NPC 游戏厅菜单壳 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#game_hall`、`082 - Scene_Event 2.rb#update_hall`。

**已实现**：

- [x] type 6 游戏厅事件接入初始确认：显示 `game_hall_text` 与确定/放弃窗口，放弃或 B 返回地图
- [x] 确认后显示 `play_what_text` 与 `GmudSystem.game_choice` 三列选择窗口；本阶段覆盖“放弃”返回地图，跳舞毯/投铅球场景待后续单独翻译
- [x] 浏览器 smoke 覆盖初始确认、游戏选择菜单渲染、选择“放弃”返回地图

**验收**：

- [x] `npm test -- Scene_Event` 通过（43/43）
- [x] `npm run build` 通过
- [x] `npm test` 通过（483/483）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p41-game-hall`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p41-game-hall`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p41-game-hall/04e2-non-npc-game-hall-entry.png`、`04e3-non-npc-game-hall-choice.png`，确认确认框与三项选择菜单显示正常

---

# P42：Scene_Event 非 NPC 铸剑首次类别选择 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#make_sword`、`082 - Scene_Event 2.rb#update_make_sword`。

**已实现**：

- [x] `Game_Actor` 增加自制武器运行态字段：`swordType/inputName/swordName/swordTimes/sword1/sword2/sword3`，并兼容 Ruby snake_case 存档恢复
- [x] type 14 铸剑事件接入首次铸造：显示 `welcome_sword + choose_type`，用 `GmudSystem.sword_menu` 选择剑/刀/杖/鞭
- [x] 确认类别后写入 `actor.swordType`、`actor.inputName=true`，显示 `sword_is_making`，后续重铸、命名输入与自制武器属性生成留到下一阶段
- [x] 浏览器 smoke 覆盖首次进入铸剑、类别菜单渲染、选择默认类别后进入待命名状态，并在后续流程前清理临时状态

**验收**：

- [x] `npm test -- Game_Actor Scene_Event` 通过（59/59）
- [x] `npm run build` 通过
- [x] `npm test` 通过（484/484）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p42-make-sword`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p42-make-sword`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p42-make-sword/04r-non-npc-make-sword-type.png`、`04s-non-npc-make-sword-making.png`，确认铸剑类别菜单与待命名文本显示正常

---

# P43：Scene_Event 非 NPC 铸剑重铸确认 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb#update_make_sword`、`084 - Scene_Event 4.rb#refresh_sword_data`。

**已实现**：

- [x] 已有自制武器时显示铸剑状态、经验/金钱需求，并提供确定/放弃确认
- [x] 重铸前置检查：经验不足、金钱不足、已装备自制武器时显示对应 Ruby 文本并返回普通确认流程
- [x] 重铸成功时扣除金钱、按 Ruby 公式生成 `sword1/sword2/sword3`，显示 `rename_sword` 改名确认；本阶段覆盖“不改名”完成并推进 `swordTimes`
- [x] `splitHelpText()` 支持显式换行合并到二行帮助窗，避免铸剑状态文本越界
- [x] 浏览器 smoke 覆盖铸剑状态、重铸成功、改名询问与“不改名”返回地图，并在后续流程前清理临时铸剑状态

**验收**：

- [x] `npm test -- help-text Scene_Event` 通过（49/49）
- [x] `npm run build` 通过
- [x] `npm test` 通过（487/487）
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p43-reforge`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p43-reforge`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p43-reforge/04t-non-npc-reforge-status.png`、`04u-non-npc-reforge-rename.png`，确认重铸状态和改名询问显示正常

---

# P44：Scene_Event 非 NPC 桃花源已有房屋返回 ✅

参考：`RMXP-Hero/Script/081 - Scene_Event 1.rb#get_new_home`、`083 - Scene_Event 3.rb#update_new_home`、`106 - New_Data.rb` 的 `new_home_*` / `welcome_home` 文本。

**已实现**：

- [x] type 15 桃花源事件接入初始确认：显示 `new_home_ask` 与确定/放弃窗口，放弃或 B 返回地图
- [x] 已拥有桃花源时对齐 Ruby 分支：确认后显示登顶、脚印、发现山谷、老管家欢迎文本，结束后传送到 57 号地图 9,13
- [x] 老管家长文本拆为多页二行帮助窗，避免 640 宽窗口横向溢出；分页避开“老管家”“总算”等短语切断点
- [x] 浏览器 smoke 覆盖 type 15 入口确认、已有房屋返回文本队列、最终桃花源地图落点，并在后续流程前清理临时房屋状态

**验收**：

- [x] `npm test -- Scene_Event help-text` 通过（50/50）
- [x] `npm run build` 通过
- [x] `npm test` 通过（488/488）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p44-new-home`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p44-new-home`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p44-new-home/04q2-non-npc-new-home-entry.png`、`04q5-non-npc-new-home-welcome.png`、`04q5b-non-npc-new-home-welcome-finish.png`、`04q6-non-npc-new-home-map.png`，确认确认框、分页长文本与 57 号桃花源地图落点正常

---

# P45：Scene_Event 非 NPC 桃花源首次发现与山大王 ✅

参考：`RMXP-Hero/Script/083 - Scene_Event 3.rb#update_new_home`、`084 - Scene_Event 4.rb#show_walk_step/#show_direction_choose`、`099 - Scene_Battle 4.rb` 的山大王胜利分支。

**已实现**：

- [x] type 15 首次发现路径接入：未拥有桃花源时，确认后按 `rand(30 + luck)` 判断登顶成功；失败显示两段摔落文本并返回地图
- [x] 登顶成功后显示 `direction_menu` 四方向选择，按 Ruby 步序随机失败/推进，累计 5 步后显示发现山谷与山大王出场文本
- [x] 山大王出场后进入 162 号敌人战斗；战斗胜利写入 `actor.haveNewHome=true`、`actor.roomLevel=1`
- [x] `Scene_Battle` 对 162 胜利显示 `win_shan_king` 文本，并复用 `splitHelpText()` 避免奖励帮助窗长文本溢出
- [x] 浏览器 smoke 覆盖首次登顶、方向菜单、步序推进、山大王战斗、胜利授予桃花源，并在后续流程前清理临时房屋状态

**验收**：

- [x] `npm test -- Scene_Event Scene_Battle result` 通过（64/64）
- [x] `npm run build` 通过
- [x] `npm test` 通过（491/491）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p45-first-new-home`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p45-first-new-home`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p45-first-new-home/04q8-non-npc-first-new-home-direction.png`、`04q11-non-npc-first-new-home-king.png`、`04q13-non-npc-first-new-home-reward.png`，确认方向菜单、山大王文本与胜利授予文本显示正常

---

# P46：Scene_Event 非 NPC 铸剑命名输入 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb#update_make_sword`、`084 - Scene_Event 4.rb#input_sword_name/#check_sword_name`。

**已实现**：

- [x] `WindowCommand.change_item()` 接入 Ruby 风格命令改名 API，用于动态更新命名窗口第一项
- [x] 重铸成功后选择“确定”不再直接回地图，而是显示 `weapon_title` 和 `set_weapon_name` 两项命名窗口
- [x] 命名窗口支持 A-Z 原始键输入、Backspace 删除、8 字符上限；空名或与 1–30 号武器重名时显示 `name_error` 并停留在命名窗口
- [x] 确认合法名称后写入 `actor.swordName`、清理 `inputName`、推进 `swordTimes`、确保背包拥有 31 号自制武器并返回地图
- [x] 浏览器 smoke 覆盖改名窗口打开、输入 `HERO`、确认后保存名称/清理输入标志/获得 31 号武器，并在后续流程前清理临时铸剑状态

**验收**：

- [x] `npm test -- Scene_Event rgss/window` 通过（93/93）
- [x] `npm run build` 通过
- [x] `npm test` 通过（494/494）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p46-sword-name`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p46-sword-name`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p46-sword-name/04u2-non-npc-reforge-name-input.png`、`04u3-non-npc-reforge-name-typed.png`，确认命名窗口和输入内容显示正常

---

# P47：Scene_Event 非 NPC 游戏厅小游戏 ✅

参考：`RMXP-Hero/Script/082 - Scene_Event 2.rb#update_hall`、`102 - Scene_Dance.rb`、`103 - Scene_ThrowBall.rb`、`GmudText.game_score`。

**已实现**：

- [x] 游戏厅确认后第二级菜单不再只放弃，选择“跳舞毯”动态进入 `Scene_Dance`，选择“投铅球”动态进入 `Scene_ThrowBall`
- [x] `Game_Actor` 接入 `dance` / `ball` 最高分字段，并纳入存档序列化与恢复
- [x] `Scene_Dance` 第一阶段对齐 Ruby 玩法：显示 SCORE/TOP，按当前方向得 3 分并刷新方向，按错或 B/Esc 返回地图
- [x] `Scene_ThrowBall` 第一阶段对齐 Ruby 玩法：Enter 开始/投球，命中 110..128 区间加 10 分，失误累计 7 次或 B/Esc 返回地图
- [x] 单测覆盖两个小游戏得分与返回地图，`Scene_Event` 覆盖游戏厅菜单进入两个小游戏
- [x] 浏览器 smoke 覆盖游戏厅确认、跳舞毯得分、投铅球得分、放弃返回地图，并暴露小游戏状态用于断言

**验收**：

- [x] `npm test -- Scene_GameHall Scene_Event Game_Actor` 通过（69/69）
- [x] `npm run build` 通过
- [x] `npm test` 通过（498/498）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p47-game-hall-games`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p47-game-hall-games`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p47-game-hall-games/04e4-non-npc-dance-start.png`、`04e5-non-npc-dance-score.png`、`04e6-non-npc-throw-ball-start.png`、`04e7-non-npc-throw-ball-score.png`，确认两个小游戏窗口与得分显示正常

---

# P48：Scene_Event 夫妻 kf_list 接受协议 ✅

参考：`RMXP-Hero/Script/086 - Scene_Event 6.rb#update_check_result/#update_wait_msg/#request_player_kf`、`106 - New_Data.rb` 的 `net_info`。

**已实现**：

- [x] `Scene_Event` 增加轻量 `CoupleNetworkAdapter`、`receiveCoupleNetworkMessage()` 和 `coupleSentMessages`，用于承接 Ruby 的夫妻联机消息协议
- [x] 夫妻“接受”进入等待后会一次性发送 `kf_list` 请求；收到 `kf_list|id*1000+lv...` 后解析为 `[武功ID, 等级]` 并写入 `actor.coupleKungfuList`
- [x] 接受成功后发送 `success` 并显示 Ruby 文本“接受成功！”
- [x] 夫妻“传授”收到 `kf_list` 请求时会按 Ruby 编码发送当前 `actor.kungfuList`，无可传授武功时发送 `kf_list0`
- [x] 浏览器 smoke 暴露 `coupleKungfuList` / `coupleSentMessages`，覆盖真实 `Scene_Event` 中选择“接受”、注入 `kf_list|12080|22060`、保存夫妻武功列表并返回地图

**验收**：

- [x] `npm test -- Scene_Event` 通过（54/54）
- [x] `npm run build` 通过
- [x] `npm test` 通过（500/500）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p48-couple-kf-list`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p48-couple-kf-list`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p48-couple-kf-list/22a-scene-event-couple-accept-wait.png`、`22b-scene-event-couple-accept-success.png`，确认等待与接受成功文本显示正常

---

# P49：Scene_Skill 武功分类与装备 ✅

参考：`RMXP-Hero/Script/089 - Scene_Skill.rb`、`053 - Window_Skill.rb`、`GmudSystem.skill_menu/levels`。

**已实现**：

- [x] `Window_Skill` 从 RPG skill 列表改为读取 `actor.kungfuList`，按 Ruby 分类过滤拳脚/兵刃/轻功/内功/招架/法术/知识
- [x] 武功条目显示名称、等级、装备标记，并在帮助栏显示 Ruby 等级描述与 `level/points`
- [x] `Scene_Skill` 增加左侧分类窗口与右侧武功窗口；Enter 从分类进入列表，B 从列表回分类，B 从分类回菜单
- [x] 列表中 Enter 可装备/卸下非基础、非知识武功；同分类内只保留一个 `equipped`
- [x] 浏览器 smoke 覆盖菜单进入武功页、拳脚分类显示八卦游身掌、进入列表、装备并显示 `[E]`

**验收**：

- [x] `npm test -- WindowSkill Scene_Skill` 通过（6/6）
- [x] `npm run build` 通过
- [x] `npm test` 通过（502/502）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p49-skill-kungfu-menu`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p49-skill-kungfu-menu`
- [x] 人工查看 `/tmp/llmgal-browser-smoke-dev-p49-skill-kungfu-menu/23a-skill-category.png`、`23b-skill-list.png`、`23c-skill-equipped.png`，确认分类、列表帮助栏和装备标记显示正常

---

# P50：装备拳脚武功物理攻击加成 ✅

参考：`RMXP-Hero/Script/020 - Game_Battler 1.rb#attack_kf_lv/#hand_kf_lv/#get_kf_efflv`。

**已实现**：

- [x] `systems/battle/actions.ts` 增加 `physicalAttackValue()` / `equippedHandKungfuLevel()`，未装备武器时按 Ruby 第一阶段语义计算拳脚有效等级：基本拳脚等级/2 + 已装备门派拳脚等级
- [x] 普通物理攻击使用 `physicalAttackValue()`，让 `Scene_Skill` 装备的拳脚武功进入战斗伤害计算
- [x] 非伤害动作的 `ActionResult` 显式补齐 `critical:false`，与攻击/技能返回结构一致
- [x] 使用轻量拳脚 ID 常量，避免为了战斗公式把完整 `GmudKungfu.json` 拉进主入口 bundle

**验收**：

- [x] `npm test -- actions` 通过（6/6）
- [x] `npm run build` 通过
- [x] `npm test` 通过（503/503）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173/` 通过，输出 `/tmp/llmgal-browser-smoke-dev-p50-kungfu-battle-attack`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173/` 通过，输出 `/tmp/llmgal-browser-smoke-preview-p50-kungfu-battle-attack`

---

# P51：装备兵刃武功物理攻击加成 ✅

参考：`RMXP-Hero/Script/020 - Game_Battler 1.rb#weapon_basic_kf/#weapon_match_kf?/#weapon_kf_lv`、`005 - RPGWeapon.rb`、`GmudWeapon.dat`。

**已实现**：

- [x] `RPG_Weapon` / `EquipItem` 增加 Ruby 武器 `type` 字段，并新增 `weaponEquipData()` 从 `GmudWeapon.json` 合成运行态武器装备快照
- [x] `Scene_Item` 菜单装备与 `Scene_Battle` 干匠铸剑挑战自动装备统一使用 `weaponEquipData()`，装备快照保留 `atk/type`
- [x] `physicalAttackValue()` 改为读取 `equippedAttackKungfuLevel()`：空手沿用拳脚有效等级；持武器时按 `weapon.type + 3` 找基础兵刃武功，匹配已装备门派兵刃时计算 `基础/2 + 门派`，不匹配时只用基础半级
- [x] `actions` 测试覆盖匹配剑法加成与武器类型不匹配时回退基础刀法；`Scene_Item` 测试覆盖菜单装备后 `atk/type` 不丢失
- [x] `BootScene` 异步 create 测试增加局部超时，避免全量并发冷启动地图模块时超过默认 5s
- [x] 浏览器 smoke 暴露装备 `atk/type`，并覆盖菜单装备菜刀后推导基本刀法/柳叶刀法攻击状态

**验收**：

- [x] `npm test -- RPG_Weapon Scene_Item actions` 通过（26/26）
- [x] `npm run build` 通过
- [x] `npm test` 通过（506/506）
- [x] `git diff --check` 通过
- [x] `node --check tools/browser-smoke.mjs` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P52：轻功/基础招架普通攻击命中率 ✅

参考：`RMXP-Hero/Script/021 - Game_Battler 2.rb#kf_power`、`023 - Game_Battler 4.rb#attack_effect`、`020 - Game_Battler 1.rb#dodge_kf_lv/#parry_kf_lv`。

**已实现**：

- [x] `calculateDamage()` 支持显式 `hitRate`，保留技能/法术默认 90% 命中率
- [x] 普通物理攻击命中率改为由 `physicalAttackHitRate()` 提供，按攻击方攻击武功参数、目标轻功参数、目标基础招架参数做两段命中概率
- [x] 新增 `equippedDodgeKungfuLevel()`：基本轻功等级/2 + 已装备门派轻功等级
- [x] 新增 `equippedParryKungfuLevel()` 第一阶段：基本招架等级/2；当前数据暂无门派招架武功，后续若补独立招架槽再扩展匹配加成
- [x] 测试覆盖显式命中率、轻功/基础招架降低命中率、强轻功/招架导致普通攻击 miss 且不扣血

**验收**：

- [x] `npm test -- actions damage` 通过（14/14）
- [x] `npm run build` 通过
- [x] `npm test` 通过（509/509）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P53：法术武功技能伤害/命中率 ✅

参考：`RMXP-Hero/Script/023 - Game_Battler 4.rb#magic_hit`、`022 - Game_Battler 3.rb` 法术分支、`020 - Game_Battler 1.rb#fp_kf_lv/#mp_kf_lv`。

**已实现**：

- [x] 新增 `equippedInternalKungfuLevel()` / `equippedMagicKungfuLevel()`，按 `基础/2 + 已装备门派武功` 计算内功、法术有效等级
- [x] `executeAction(kind:'skill')` 的现有技能伤害入口使用 `magicalSkillPower()`，让法术有效等级加成进入 `intF - mdef` 伤害
- [x] 新增 `magicalSkillHitRate()`，优先读取 `magic_data[2]` 作为法术基础命中，并按 Ruby `magic_hit` 第一阶段公式用法术有效等级、使用者经验、目标经验计算命中率
- [x] 保留现有非特殊技能路径，不在本阶段实现法术反弹、状态附加、内功资源消耗和绝招冷却

**验收**：

- [x] `npm test -- actions` 通过（13/13）
- [x] `npm run build` 通过
- [x] `npm test` 通过（512/512）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P54：招架匹配攻击武功加成 ✅

参考：`RMXP-Hero/Script/020 - Game_Battler 1.rb#parry_match_atk?/#parry_kf_lv`。

**已实现**：

- [x] `equippedParryKungfuLevel()` 从“只取基本招架半级”扩展为“基本招架半级 + 匹配攻击武功等级”
- [x] 空手时已装备拳脚武功可作为招架匹配加成
- [x] 持武器时仅武器 `type` 匹配的已装备兵刃武功可作为招架匹配加成，避免持刀时剑法错误参与招架
- [x] 仍保留未来独立招架槽扩展空间：当前 TS 模型没有 Ruby `skill_use[4]`，本阶段按已有装备攻击武功作为可用招架源

**验收**：

- [x] `npm test -- actions` 通过（15/15）
- [x] `npm run build` 通过
- [x] `npm test` 通过（514/514）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P55：学艺地图背景/帧率对齐 ✅

参考：`RMXP-Hero/Script/087 - Scene_Study.rb#main/#study/#update_confirm/#stop_learn`。

**已实现**：

- [x] `Graphics` 增加 RGSS 兼容的 `frame_rate` 状态，默认 40，允许学艺场景按 Ruby 语义切换帧率
- [x] `Scene_Study` 启动时创建 `Spriteset_Map` 作为学艺窗口背后的地图背景，并在每帧更新、退出时释放
- [x] 学艺进度阶段将 `frame_rate` 设为 120；升级确认、失败、取消返回地图与 dispose 时恢复 40
- [x] 测试覆盖 `Scene_Study` 背景 spriteset 创建/更新、进度阶段 120、确认/退出恢复 40，以及 `Graphics.frame_rate` 垫片状态

**验收**：

- [x] `npm test -- Scene_Study Graphics` 通过（14/14）
- [x] `npm run build` 通过
- [x] `npm test` 通过（516/516）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P56：独立招架槽 UI/存档 ✅

参考：`RMXP-Hero/Script/025 - Game_Actor 2.rb#equip_kf`、`RMXP-Hero/Script/053 - Window_Skill.rb#judge_kf/#draw_item`、`RMXP-Hero/Script/020 - Game_Battler 1.rb#parry_match_atk?/#parry_kf_lv`。

**已实现**：

- [x] `Game_Actor` 增加独立 `parryKungfuId`，序列化/恢复时保留，源攻击武功卸下时同步清空招架槽
- [x] `Window_Skill` 的招架分类按 Ruby 语义显示基本招架，以及当前已装备的拳脚/兵刃攻击武功；招架分类中的 `[E]` 只表示独立招架槽
- [x] `Scene_Skill` 在招架分类中切换 `parryKungfuId`，不改动原武功条目的攻击/轻功/内功装备标志
- [x] `equippedParryKungfuLevel()` 对真实 actor 要求独立招架槽匹配当前攻击武功才加攻击武功等级；无独立槽的简化 battler/NPC 数据仍保留旧 fallback

**验收**：

- [x] `npm test -- Game_Actor Scene_Skill actions` 通过（37/37）
- [x] `npm run build` 通过
- [x] `npm test` 通过（520/520）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P57：Game_Character 移动路线覆盖率补强 ✅

范围：`tests/data/map/Game_Character.test.ts`，仅补测试，不改生产代码。

**已覆盖新增分支**：

- [x] move route 31/34/36/38/40：恢复行走动画、关闭踏步动画、解除方向固定、关闭穿透、关闭置顶
- [x] 阻塞移动路线的 `skippable=false` 与 `skippable=true` 分支差异
- [x] forced move route 的 wait 命令延迟继续执行
- [x] forced move route 结束后恢复原始 custom route

**验收**：

- [x] `npm test -- Game_Character` 通过（18/18）
- [x] `npm run build` 通过
- [x] `npm test` 通过（525/525）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P58：Scene_Skill 覆盖率补强 ✅

范围：`tests/scenes/menu/Scene_Skill.test.ts`，仅补测试，不改生产代码。

**已覆盖新增分支**：

- [x] 选中空分类时不进入技能列表
- [x] 知识分类技能按 Ruby 语义不可装备
- [x] 非招架分类中的基础攻击武功不可装备

**验收**：

- [x] `npm test -- Scene_Skill` 通过（7/7）
- [x] `npm run build` 通过
- [x] `npm test` 通过（528/528）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P59：Scene_Item 覆盖率补强 ✅

范围：`tests/scenes/menu/Scene_Item.test.ts`，仅补测试，不改生产代码。

**已覆盖新增分支**：

- [x] 空背包按确定时保持当前 `Scene_Item`，不产生副作用
- [x] 非恢复物品在当前第一阶段物品菜单中不消耗、不改 HP
- [x] `菜花宝典` 二次确认可用 B 键取消，角色性别与窗口激活状态正确恢复
- [x] 队伍无 actor 时使用秘籍或装备条目均被 guard 掉，不切场景、不丢物品

**验收**：

- [x] `npm test -- Scene_Item` 通过（16/16）
- [x] `npm run build` 通过
- [x] `npm test` 通过（533/533）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P60：Game_Event 覆盖率补强 ✅

范围：`tests/data/map/Game_Event.test.ts`，仅补测试，不改生产代码。

**已覆盖新增分支**：

- [x] switch2、变量、独立开关事件页条件优先级与 `refresh()` 切换
- [x] 无满足事件页与 `erase()` 后的事件状态清理
- [x] `overTrigger()` 的角色图形阻挡、穿透、不可通行坐标分支
- [x] map interpreter 正在运行时接触触发被阻止
- [x] touch/autorun 自动启动与 parallel interpreter setup/update 分支

**验收**：

- [x] `npm test -- Game_Event` 通过（11/11）
- [x] `npm run build` 通过
- [x] `npm test` 通过（539/539）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# P61：Scene_Item 秘籍错误对话窗口 ✅

参考：`RMXP-Hero/Script/088 - Scene_Item.rb#draw_error/#read_book/#return_item`。

**已实现**：

- [x] `Scene_Item` 新增 480x160 的 `talkWindow`，位置和 Ruby `@talk_window = Window_Help.new(480,160); x=80; y=304` 对齐
- [x] 读书识字不足、非逍遥/无门派限制、`菜花宝典` 两段确认提示改走 `talkWindow`，不再覆盖顶部物品描述 helpWindow
- [x] 对话窗口显示时冻结 itemWindow，按 B/C 关闭后恢复物品窗口；确认窗口关闭时同步隐藏 talkWindow
- [x] 测试覆盖文盲提示、门派限制提示、菜花确认两段文案、B 键关闭对话窗口与窗口 active/visible 状态

**验收**：

- [x] `npm test -- Scene_Item` 通过（16/16）
- [x] `npm run build` 通过
- [x] `npm test` 通过（539/539）
- [x] `git diff --check` 通过
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:5173` 通过，输出 `/tmp/llmgal-browser-smoke`
- [x] `npm run verify:browser-smoke -- http://127.0.0.1:4173` 通过，输出 `/tmp/llmgal-browser-smoke`

---

# 待办与遗留

- [x] 同步 P5 提交
- [x] Scene_Item 扩展装备交互（weapon/armor 穿脱）— 362/362 测试通过
- [x] 装备系统（Scene_Menu case 2 → Scene_Item）
- [x] 顶层 README
- [x] 浏览器 smoke test（dev + production preview：新游戏/创建/地图/商店购买/菜单/装备/任务状态存档/继续）
- [x] 覆盖率统计（c8：89.80% statements / 78.24% branches；报告在本地 `coverage/`）
- [x] 覆盖率补强第一轮：Window_Message、Scene_BattleResult 达到 100%，Scene_Menu 提升至 96.05%，Game_Character 提升至 67.56%
- [x] 商店系统（事件 302 + Scene_Shop + Window_Shop*）
- [x] 任务系统基础（RPG_Task + Game_Task + 存档接入）
- [x] 武功/学艺基础（RPG_Kungfu + RPG_Skill 扩展 + study tick）
- [x] 学艺场景壳（Scene_Study 学习列表 + study tick 接入）
- [x] 学艺续学/进度条（Window_StudyProgress + 继续/取消确认）
- [x] 学艺事件入口（Interpreter script → Game_Temp → Scene_Map → Scene_Study）
- [x] 秘籍学艺入口（GmudItem skill_list + Scene_Item → Scene_Study）
- [x] 秘籍门派限制（运行态 class/gender + 读书入逍遥）
- [x] 夫妻传授学艺入口（actor couple_kf_list + studyType=2）
- [x] Scene_Skill 武功分类与装备第一阶段
- [x] 装备拳脚武功物理攻击加成第一阶段
- [x] 菜花宝典确认分支（男性二次确认 + gender=2）
- [x] Scene_Event 请教入口（NPC/夫妻菜单 → Scene_Study）
- [x] Scene_Event 脚本入口（Interpreter → Game_Temp → Scene_Map → Scene_Event）
- [x] Scene_Event 交易入口（NPC 菜单 → Scene_Shop）
- [x] Scene_Event 战斗入口（NPC 菜单 → Scene_Battle）
- [x] Scene_Event 查看入口（NPC 菜单 → 状态窗口）
- [x] Scene_Event 拜师入口（NPC 菜单 → teacher/class）
- [x] Scene_Event 夫妻传授/接受第一阶段状态机
- [x] Scene_Event 夫妻 kf_list 接受/传授协议第一阶段
- [x] Scene_Event 浏览器 smoke 覆盖交易/拜师/夫妻传授取消与生产态稳定场景名
- [x] Scene_Event 交谈/隐藏任务交换第一阶段
- [x] Scene_Event 中年妇人找物任务确认
- [x] Scene_Event 顾炎武领奖入口
- [x] Scene_Event 平一指击杀任务与战斗结果回写
- [x] 生产态稳定场景名与战斗可视层 smoke 回归
- [x] 三大任务超时奖励清零与 0 奖励文本
- [x] 捕快通缉犯任务生成与战斗清理第一阶段
- [x] 通缉犯动态地图事件与真实 198 战斗入口
- [x] 通缉犯奖励发放与战斗奖励 UI
- [x] 坛主单敌战斗与坛任务奖励发放
- [x] 任务系统后续（铸剑奖励 UI）
- [x] Scene_Event 非 NPC 拾取/喝水事件第一阶段
- [x] Scene_Event 非 NPC 钓鱼/义工/告示牌第一阶段
- [x] Scene_Event 非 NPC 喝酒/坛地图跳转第一阶段
- [x] Scene_Event 非 NPC BOSS 对话与战斗第一阶段
- [x] Scene_Event 非 NPC 上吊确认第一阶段
- [x] Scene_Event 非 NPC 桃花源小屋入口第一阶段
- [x] Scene_Event 非 NPC 游戏厅菜单壳第一阶段
- [x] Scene_Event 非 NPC 铸剑首次类别选择第一阶段
- [x] Scene_Event 非 NPC 铸剑重铸确认第一阶段
- [x] Scene_Event 非 NPC 桃花源已有房屋返回第一阶段
- [x] Scene_Event 非 NPC 桃花源首次发现/山大王第一阶段
- [x] Scene_Event 非 NPC 铸剑命名输入第一阶段
- [x] Scene_Event 非 NPC 游戏厅小游戏第一阶段
- [x] 装备兵刃武功物理攻击加成第一阶段
- [x] 轻功/基础招架普通攻击命中率第一阶段
- [x] 法术武功技能伤害/命中率第一阶段
- [x] 招架匹配攻击武功加成第一阶段
- [x] 学艺地图背景/帧率对齐第一阶段
- [x] 独立招架槽 UI/存档第一阶段
- [x] 内功/法术资源规则第一阶段（打坐/冥思两倍上限、加力/法点上限、吸气恢复 HP、actor 持久化）
- [x] 法术特殊状态第一阶段（`magic_data` 附加命中降低/灼烧/呆若木鸡，技能动作自动触发，状态效果随 duration 自然解除）
- [x] 绝招冷却/互斥门禁第一阶段（`cool_down` 生命周期、`crashSkill`、自身/目标呆若木鸡拦截、使用后固定冷却记录）
- [ ] 武功/学艺后续（完整内功资源/法术特殊状态）
- [x] Game_Character 移动路线覆盖率补强
- [x] Scene_Skill 覆盖率补强
- [x] Scene_Item 覆盖率补强
- [x] Game_Event 覆盖率补强
- [x] 覆盖率继续补强（后续按 c8 报告继续收敛）

  - [x] `Game_System.sePlay` 空 SE/清理分支补测试；全量 c8 通过（91.76% statements / 77.11% branches）
  - [x] `Game_Battler` 构造/snapshot、状态效果合并、冷却非法输入/移除分支补测试；全量 c8 通过（92.25% statements / 77.12% branches）
