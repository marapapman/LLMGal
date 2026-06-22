# AGENTS.md

本文件供 AI 代码代理（pi/cursor/copilot 等）阅读。修改代码前请先读完。

## 项目简介

LLMGal 是 RMXP-Hero（文曲星英雄坛说的 RPG Maker XP 版）的网页复刻版。

把原项目的 109 个 Ruby 脚本（RGSS）1:1 翻译为 TypeScript，用 Phaser 3 渲染，在浏览器里跑出完整的 RPG 玩法（地图、战斗、NPC、养成、存档）。

**源参考仓库**：`RMXP-Hero/`（只读，含原 Ruby 脚本 `Script/*.rb`、原始数据 `Data/*.rxdata` 与 `Gmud*.dat`、美术 `Graphics/`、音频 `Audio/`）。翻译时对照源脚本，不要凭空发明。

## 技术栈

- Vite 5 + Phaser 3.80 + TypeScript 5（**strict + noUnusedLocals + noUnusedParameters + noFallthroughCasesInSwitch**）
- 测试：Vitest（jsdom 环境，`globals: false`）
- 数据解析：`@savannstm/marshal`（纯 TS 的 Ruby Marshal 解析器，无 Ruby 运行时依赖）

## 常用命令

```bash
npm install              # 安装依赖
npm run dev              # 启动 dev server（默认 http://localhost:5173，占用则递增）
npm run build            # tsc 类型检查 + vite build，产物到 dist/
npm run preview          # 预览 build 产物
npm test                 # 跑全部 vitest 测试（run 模式，非 watch）
npm test -- <pattern>    # 按路径过滤，如 npm test -- rgss/core
npm run export           # 从 RMXP-Hero/ 重新导出 public/data/*.json + manifest + assets
npm run verify:title-cursor  # 标题菜单光标校验脚本
```

**验收红线**：改动后必须同时满足 `npm run build` 无 TS 错误、`npm test` 全绿。任一失败不能算完成。

## 目录结构

```
src/
  rgss/        RGSS 兼容垫片（包裹 Phaser）
    Input.ts Audio.ts Graphics.ts Bitmap.ts Sprite.ts Viewport.ts Tone.ts Color.ts keymap.ts
    window/   WindowBase / WindowSelectable / WindowCommand / WindowHelp / WindowMenuCommand...
  data/        游戏数据模型（从 Ruby 翻译）
    Game_*.ts  全局状态类（System/Switches/Variables/Party/Actor/Actors/Temp/Screen/Picture）
    rpg/       RPG::* 元数据类（Item/Weapon/Armor/Skill/Enemy/Troop/Map...）
    map/       Game_Map / Game_Character / Game_Event / Game_Player
    battle/    Game_Battler / Game_Enemy / Game_Troop
  systems/     系统逻辑
    Spriteset_Map.ts Sprite_Character.ts Interpreter.ts（事件解释器）
    battle/    damage / states / actions / result / ai
  scenes/      场景
    Scene.ts Scene_Title / Begin / Create / Map / Event / Fly / Scroll
    scene-registry.ts   场景调度核心
    battle/    Scene_Battle / Sprite_Battler / Window_Battle* / Arrow_* / Spriteset_Battle
    menu/      Scene_Menu / Item / Skill / Status / Save
  shell/       应用外壳
    main.ts          Phaser.Game 入口（640×480，Scale.FIT）
    BootScene.ts     Phaser.Scene，initGlobals + 启动 Scene_Title
    globals.ts       全局状态容器（$game_*）+ setXxx 设置器
    save.ts          存档系统（localStorage + 内存 fallback）
    asset-loader.ts  manifest 资产注册
tests/         与 src/ 一一对应的测试，jsdom 环境
tools/         数据导出管线
  export-data.mjs  lib/marshal-loader / map-exporter / gmud-exporter / graphics-copier / audio-copier / manifest
public/
  data/        导出的 JSON（Actors/Enemies/Map*/Gmud*）+ manifest.json
  assets/      美术 + audio
RMXP-Hero/     源参考仓库（只读）
```

## 路径别名

tsconfig 与 vite 都配置了别名，**跨层 import 用别名，同层用相对路径**：

| 别名 | 指向 |
|---|---|
| `@rgss/*` | `src/rgss/*` |
| `@data/*` | `src/data/*` |
| `@systems/*` | `src/systems/*` |
| `@scenes/*` | `src/scenes/*` |
| `@shell/*` | `src/shell/*` |

示例：`src/data/Game_Screen.ts` 里 `import { Tone } from '@rgss/Tone'`（跨 data→rgss 层用别名）。

## 关键架构决策（修改前必读）

### 1. RGSS 垫片策略

`src/rgss/` 是兼容层，把 RMXP 的 Input/Audio/Graphics/Bitmap/Sprite/Window API 用 Phaser 重新实现。游戏逻辑层（data/scenes/systems）调用垫片 API，不直接碰 Phaser，尽量贴近原 Ruby 语义。

### 2. 全局状态容器

RMXP 用全局变量（`$game_party`、`$game_map` 等）。本项目用 `src/shell/globals.ts` 的 `export let $game_*` 模拟，配 `setXxx()` 设置器。

**重要约定**：

- `setGameMap` / `setGamePlayer` / `setGameActor` 会同时同步到 `globalThis.__game_*`（存档系统 `save.ts` 通过 `globalThis` 读取，避免循环依赖）。
- `initGlobals()` 一次性初始化所有全局，`syncToGlobalThis()` 同步。
- `ensureMapGlobals()` 异步延迟初始化 `$game_map` / `$game_player`（避免与 data/map 模块的循环依赖）。
- 新增需要被全局引用的类时，务必检查会不会引入循环 import。

### 3. 循环依赖陷阱（已踩过坑）

场景图存在天然循环：`scene-registry → Scene_Battle → Scene_Map → Spriteset_Map → Game_Map → Game_Event → Game_Character → globals → 场景图`。

**已确立的模式**：

- `scene-registry.ts` **不静态 import** 任何具体场景类（Scene_Menu/Scene_Battle 等）。
- `menuCalling` / `battleCalling` 的场景切换由 `Scene_Map._handleSceneCalls()` 处理（Scene_Map 静态 import Scene_Menu/Scene_Battle）。
- 所有 `new Scene_Map(...)` 调用点必须传 `registry` 参数（第 6 个参数），否则菜单/战斗切换失效。
- 翻译新场景时，若发现某个场景需要被 registry 直接切换，参考现有 Scene_Menu/Scene_Save 的写法，别让 registry 静态拉入它。

### 4. 存档系统

`src/shell/save.ts` 用 `getGlobals()` 延迟读 `globalThis.__game_*`（不直接 import globals）。测试环境 jsdom 的 `localStorage.setItem` 不是函数，所以 save.ts 内部有 `memStore` 内存 fallback。测试里清理存档用导出的 `clearAllSaves()`，不要直接调 `localStorage.clear()`。

### 5. 输入系统

RMXP 用符号键（`'C'`/`'B'`/`'A'`/`'X'`/`'Y'`/`'Z'`/`'L'`/`'R'`/`'UP'`...），映射见 `src/rgss/keymap.ts`：

| 物理键 | RMXP 符号 |
|---|---|
| Enter / Space / NumpadEnter | C（确定） |
| Esc / X | B（取消） |
| Z | A |
| 方向键 | UP/DOWN/LEFT/RIGHT |

`Input.trigger(key)` 是**帧级触发**（当前帧按下且上一帧没按）。`Input.update()` 在每帧开头消费 pending 事件并推进 previous/current 快照。

**测试坑**：不要在同一个 tick 里既调 `$input.update()` 又调 `scene.update()`（后者内部也调 update，会把 trigger 消费掉导致断言失败）。用 `registry.tick()` 驱动整个帧。

### 6. 数据导出管线

`npm run export` 把 `RMXP-Hero/Data/*.rxdata`（Marshal 二进制）和 `Gmud*.dat`（自定义类）解析为 `public/data/*.json`。改 `src/data/rpg/` 的字段结构后，若涉及 JSON schema，需同步改 `tools/lib/*-exporter.mjs` 并重跑 export。新增 `.rxdata` 类型时在 manifest 注册。

## 代码风格约定

- TypeScript strict 全开，**不允许** `any`（除非有明确 `eslint-disable` 注释且理由充分）。
- 未使用的局部变量/参数会编译失败（noUnusedLocals/noUnusedParameters）。
- switch 必须 default 或穷尽，禁止 fallthrough。
- ESM（`"type": "module"`），工具脚本用 `.mjs`。
- 中文注释可接受（项目历史如此），但标识符用英文。

## 测试约定

- 每个模块对应一个测试文件，放 `tests/` 下镜像路径。
- jsdom 环境，`globals: false`——测试里要显式 import `describe/it/expect/vi`。
- 涉及全局状态的测试，`beforeEach` 里调 `initGlobals()` 或对应 `setXxx()` 重置，避免测试间污染。
- 测试失败先看是不是全局状态没初始化（`$game_map`/`$game_player`/`$game_actor`/`$input` undefined 是最常见根因）。

## 当前进度与计划

详见 `.pi/plan.md`。概览：

- P0–P4 已完成（基础设施、开局、地图、菜单、战斗）。
- P5（存档系统 + 循环依赖修复）在开发分支，测试全绿但未提交。
- 待办：装备系统、顶层 README、Scene_Menu 部分子菜单占位补全。

## 修改代码前

1. 先读 `.pi/plan.md` 了解模块归属与依赖。
2. 涉及 Ruby 翻译时，读对应 `RMXP-Hero/Script/*.rb` 对齐语义。
3. 改全局状态类或场景结构时，检查第 3 条「循环依赖陷阱」。
4. 改完跑 `npm run build && npm test`，两个都绿才算完成。
