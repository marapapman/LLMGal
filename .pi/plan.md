# P0 实现计划：RMXP-Hero 网页版基础设施

> 设计文档：`.pi/specs/SPEC.md` 及 `.pi/specs/modules/`
> 源仓库：`/home/dingli/LLMGal/RMXP-Hero/`
> 技术栈：Vite 5 + Phaser 3.80 + TypeScript 5.x（strict）+ `@savannstm/marshal`

## 总体说明

P0 共 5 个模块，构成整个网页游戏的底座。依赖顺序：

```
project-scaffold (无依赖，最先)
   ├── asset-pipeline
   ├── rgss-core
   └── rgss-render
          └── rgss-window
```

- project-scaffold 必须先完成（其余都依赖它的目录/配置）
- asset-pipeline / rgss-core / rgss-render 互不依赖，可在 scaffold 后并行
- rgss-window 依赖 rgss-render（Window 用 Bitmap/Sprite）

## 全局约束

- 代码分层目录：`src/rgss`、`src/data`、`src/systems`、`src/scenes`、`src/shell`
- 路径别名：`@rgss`、`@data`、`@systems`、`@scenes`、`@shell` → `src/<层>`
- TypeScript strict 模式开启
- 测试框架：Vitest（与 Vite 集成）
- 覆盖率目标：生产代码 100%（纯函数模块），UI 模块至少核心逻辑覆盖
- 提交粒度：每个 GREEN 通过后提交一次

---

## Task 1：project-scaffold（脚手架，先做）

**目标**：建立可构建、可启动的 Phaser + TS 项目骨架。

**创建/修改文件**：
- `package.json` — 依赖：phaser@3.80, typescript, vite, vitest, @savannstm/marshal；脚本：dev/build/preview/test
- `tsconfig.json` — strict、paths 别名
- `vite.config.ts` — base 路径、server、test 配置
- `vitest.config.ts`（或合并进 vite.config）— jsdom 环境用于 DOM 测试
- `index.html` — `<div id="game">` 根容器
- `src/shell/main.ts` — 创建 `new Phaser.Game({...})`，分辨率 640×480，Scale.FIT
- 目录：`src/rgss`、`src/data`、`src/systems`、`src/scenes`、`src/shell`、`public/data`、`public/assets`
- `.gitignore`（node_modules、dist）

**TDD 验证（RED→GREEN）**：
- [ ] RED：写测试断言 `tsconfig.compilerOptions.strict === true` 且 paths 含 `@rgss/@data/@systems/@scenes/@shell`
- [ ] GREEN：配置 tsconfig 使测试通过
- [ ] RED：写测试断言 `package.json` 含 phaser、vite、vitest、@savannstm/marshal 依赖与 dev/build/test 脚本
- [ ] GREEN：写好 package.json
- [ ] 运行 `npm install` 成功（无错误）
- [ ] 运行 `npm run build` 产出 `dist/`
- [ ] 提交

**验收命令**：`npm install && npm run build && test -d dist`

---

## Task 2：asset-pipeline（数据导出管线）

**目标**：Node 脚本把 `RMXP-Hero/Data/*.rxdata`、`Gmud*.dat` 解析为 `public/data/*.json`，处理图形音频，生成 manifest。

**创建文件**：
- `tools/export-data.mjs` — 主导出脚本
- `tools/lib/marshal-loader.mjs` — 封装 `@savannstm/marshal` 加载 .rxdata/.dat
- `tools/lib/map-exporter.mjs` — 地图导出（多图层 data、events、tileset 引用）
- `tools/lib/gmud-exporter.mjs` — Gmud*.dat 自定义类导出（结构对齐 004-010 脚本）
- `tools/lib/graphics-copier.mjs` — 复制 Graphics/ 到 public/assets，生成帧布局元数据
- `tools/lib/audio-copier.mjs` — 复制 Audio/ 到 public/assets/audio，BGM 缺失记占位
- `tools/lib/manifest.mjs` — 生成 public/data/manifest.json
- `package.json` 加脚本：`"export": "node tools/export-data.mjs"`

**关键参考**：读 `RMXP-Hero/Script/004 - RPGItem.rb` ~ `010 - RPGTask.rb` 了解 .dat 自定义类字段结构；读 `031 - Game_Map.rb` 了解地图字段。

**TDD 验证**：
- [x] RED：测试用真实 `RMXP-Hero/Data/Map001.rxdata` 作为输入，断言输出 JSON 有 `width>0`、`height>0`、`data` 是数组（多图层）、`events` 数组存在、`tileset_name` 存在
- [x] GREEN：实现 marshal-loader + map-exporter
- [x] RED：测试用真实 `RMXP-Hero/Data/GmudKungfu.dat`，断言输出 JSON 可解析且含 `name` 字段
- [x] GREEN：实现 gmud-exporter
- [x] RED：测试 manifest 条目数与处理文件数一致
- [x] GREEN：实现 manifest
- [ ] 运行 `npm run export` 成功产出 `public/data/` 全部文件（当前环境无 shell，待 manager 执行）
- [ ] 提交

**验收命令**：`npm run export && test -f public/data/maps/Map001.json && test -f public/data/manifest.json`

---

## Task 3：rgss-core（Input/Audio/Graphics 垫片）

**目标**：实现 RMXP 的 Input、Audio、Graphics 三个模块，包裹 Phaser。

**创建文件**：
- `src/rgss/Input.ts` — 按键映射（RMXP 固定键）+ trigger?/press?/repeat?/dir4/dir8
- `src/rgss/Audio.ts` — bgm_*/bgs_*/me_*/se_* 包裹 Phaser Sound
- `src/rgss/Graphics.ts` — update/freeze/transition/frame_count/fadein/fadeout
- `src/rgss/keymap.ts` — 键码→RMXP 符号映射表

**TDD 验证**：
- [ ] RED：测试模拟 keydown 序列 `[ArrowDown,ArrowDown,Enter,Enter,ArrowDown]`，断言 `trigger?(:C)` 第一帧 true、第二帧 false，`press?(:C)` 持续 true，`dir4===2`
- [ ] GREEN：实现 Input（用 fake Phaser keyboard 注入事件）
- [ ] RED：测试 `Graphics.freeze` 后 `transition` 能完成，frame_count 递增
- [ ] GREEN：实现 Graphics
- [ ] RED：测试 `Audio.bgm_play` 调用 Phaser Sound 的 play（mock）
- [ ] GREEN：实现 Audio
- [ ] 提交

**TDD 验证**：
- [x] RED 测试已写入：`tests/rgss/core/Input.test.ts` 等（模拟 keydown 序列，断言 trigger/press/dir4）
- [x] GREEN 实现已写入：`src/rgss/Input.ts`
- [x] RED 测试已写入：`tests/rgss/core/Graphics.test.ts`
- [x] GREEN 实现已写入：`src/rgss/Graphics.ts`
- [x] RED 测试已写入：`tests/rgss/core/Audio.test.ts`
- [x] GREEN 实现已写入：`src/rgss/Audio.ts`
- [ ] 运行 `npm test -- rgss/core` 通过（当前环境无 shell，待 manager 执行）
- [ ] 提交

**验收命令**：`npm test -- rgss/core`

> 状态：实现与测试文件均已就位，需执行验收命令验证。

---

## Task 4：rgss-render（Bitmap/Sprite/Viewport/Font 垫片）

**目标**：用 Phaser 实现位图与精灵渲染原语。

**创建文件**：
- `src/rgss/Bitmap.ts` — fill_rect/gradient_fill_rect/clear/blt/stretch_blt/draw_text/get_pixel/set_pixel/hue_change/dispose
- `src/rgss/Sprite.ts` — 全部变换属性，挂 DisplayList 按 z 排序
- `src/rgss/Viewport.ts` — 裁剪矩形 + z 序
- `src/rgss/Font.ts` — name/size/bold/italic/color/shadow

**TDD 验证**：
- [x] RED：测试 `new Bitmap(32,32)` + `fill_rect(0,0,32,32,#FF0000)` 后取像素为红色
- [x] GREEN：实现 Bitmap（用 Phaser CanvasTexture）
- [x] RED：测试两个 Sprite z=100/50，渲染顺序（高 z 在上）；opacity=0 不可见；zoom=2 放大
- [x] GREEN：实现 Sprite（用 Phaser Image/Container）
- [x] RED：测试 Viewport 裁剪超出矩形内容
- [x] GREEN：实现 Viewport
- [ ] 提交（需 manager 执行 `npm test -- rgss/render` 验证后提交）

**验收命令**：`npm test -- rgss/render`

---

## Task 5：rgss-window（Window 基类系统，依赖 rgss-render）

**目标**：实现 Window_Base/Selectable/Command/Help。

**创建文件**：
- `src/rgss/window/WindowBase.ts` — 9 宫格背景/边框绘制 + draw_text/draw_icon/draw_actor_*
- `src/rgss/window/WindowSelectable.ts` — index 光标移动、item_max、翻页箭头
- `src/rgss/window/WindowCommand.ts` — 命令列表构造
- `src/rgss/window/WindowHelp.ts` — set_text/clear

**TDD 验证**：
- [ ] RED：测试 `new WindowCommand(['新游戏','继续','退出'])` 后 `item_max===3`、index===0，按 DOWN 后 index===1，从最后回绕到 0
- [ ] GREEN：实现 WindowCommand + Selectable
- [ ] RED：测试 Window_Help.set_text 显示文本
- [ ] GREEN：实现 Window_Help
- [ ] RED：测试 Window_Base 用 windowskin 绘制背景和边框（检查非空绘制）
- [ ] GREEN：实现 WindowBase
- [ ] 提交

**验收命令**：`npm test -- rgss/window`

---

## 执行顺序与并行度

1. **串行先做 Task 1**（project-scaffold）—— 其余都依赖它
2. **并行做 Task 2/3/4**（asset-pipeline / rgss-core / rgss-render）—— 3 个独立任务，最多 3 个 coder 并行
3. **串行做 Task 5**（rgss-window）—— 等 Task 4 完成

## 整体验收（P0 完成）

- `npm install && npm run build` 成功
- `npm run export` 产出全部 `public/data/*.json` + manifest
- `npm test` 全部通过
- `npm run dev` 能启动，浏览器打开看到 Phaser 黑色 640×480 画布（标题画面留待 P1）

---

# P1 实现计划：开局系统（标题画面 + 角色创建）

> P1 共 3 个模块。data-game-state / data-actors-party 互不依赖可并行；scene-framework 依赖前两个的数据类最后做。

## Task 6：data-game-state（全局状态容器）

**创建文件**：src/data/Game_System.ts / Game_Switches.ts / Game_Variables.ts / Game_SelfSwitches.ts / Game_Temp.ts / Game_Screen.ts / Game_Picture.ts / index.ts
**参考**：RMXP-Hero/Script/013-019
**TDD**：tests/data/game-state/ 测试（默认500开关/变量、set/get、selfswitch键格式 1_2_A、timer、screen tone每帧衰减）。先看失败再实现。
**状态**：RED 测试与 GREEN 实现均已就位；当前环境无法执行 shell，待 manager 运行验收命令验证。
**验收**：`npm test -- data/game-state`

## Task 7：data-actors-party（角色与队伍）

**创建文件**：src/data/Game_Actor.ts / Game_Actors.ts / Game_Party.ts / index.ts
**参考**：RMXP-Hero/Script/024/025/027/029 + 读 public/data/Actors.json[1]（潘小莲）和 GmudCore.json 了解字段
**TDD**：tests/data/actors-party/ 测试（name=潘小莲、level1→2 maxhp/atk增加、装备增减属性、Party gain/lose gold 500→600→500、gain/lose item 0→3→0、add_actor数量+1）。先看失败再实现。
**验收**：`npm test -- data/actors-party`

## Task 8：scene-framework（场景框架 + Title/Begin/Create）

**创建文件**：src/scenes/Scene.ts / Scene_Title.ts / Scene_Begin.ts / Scene_Create.ts / scene-registry.ts / index.ts
**参考**：RMXP-Hero/Script/074/075/077
**TDD**：tests/scenes/ 测试（菜单3项、选新游戏跳Begin、退出scene=null、Begin确认跳Create、Create产出actor入party）。先看失败再实现。
**验收**：`npm test -- scenes` + `npm run build`

## 执行顺序
1. 并行 Task 6/7
2. 串行 Task 8
3. 整体验收：npm test 全绿 + npm run build 成功 + 浏览器能跑标题画面+创建角色
