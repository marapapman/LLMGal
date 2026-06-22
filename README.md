# LLMGal

LLMGal 是 RMXP-Hero（文曲星英雄坛说的 RPG Maker XP 版）的网页复刻版。项目目标是把原作 RGSS/Ruby 脚本和 RMXP 数据迁移到 TypeScript + Phaser 3，在浏览器中运行地图、菜单、战斗、事件、存档等 RPG 流程。

源参考仓库位于 `RMXP-Hero/`，包含原始 Ruby 脚本、`.rxdata` 数据、美术与音频资源。该目录作为翻译和校验依据使用，开发时不要直接改动。

## 当前进度

截至 2026-06-22，`.pi/plan.md` 记录的 P0-P5 主线已推进到：

- P0 基础设施：Vite + Phaser + TypeScript 脚手架、资源导出管线、RGSS 垫片、窗口系统。
- P1 开局系统：标题画面、开始/继续、角色创建。
- P2 地图系统：地图数据、角色移动、事件启动、场景切换。
- P3 菜单系统：主菜单、物品、技能、状态、存档入口。
- P4 战斗系统：战斗角色、敌群、伤害、状态、行动、结算、AI 与战斗 UI。
- P5 存档系统与循环依赖修复：localStorage/内存 fallback、存档槽、地图菜单/战斗切换路径。

后续计划和验收细节以 `.pi/plan.md` 为准。

## 运行

```bash
npm install
npm run dev
```

开发服务器默认从 `http://localhost:5173` 启动；端口占用时 Vite 会自动递增。

常用输入：

| 按键 | 功能 |
|---|---|
| Enter / Space | 确认 |
| Esc / X | 取消 / 打开或关闭菜单 |
| 方向键 | 移动 / 菜单选择 |
| Z | RMXP A 键 |

## 验证

每次改动后至少运行：

```bash
npm run build
npm test
```

数据或资源导出逻辑变更后运行：

```bash
npm run export
```

标题菜单光标回归检查：

```bash
npm run verify:title-cursor
```

浏览器端 smoke test（需要先启动 `npm run dev`，默认访问 `http://127.0.0.1:5175/`，也可传入 URL）：

```bash
npm run verify:browser-smoke -- http://127.0.0.1:5175/
```

## 目录

```text
src/
  rgss/      RMXP Input/Audio/Graphics/Bitmap/Sprite/Window 兼容层
  data/      游戏状态、RPG 数据模型、地图和战斗数据类
  systems/   事件解释器、地图精灵集、战斗纯逻辑
  scenes/    标题、开局、地图、菜单、战斗等场景
  shell/     Phaser 入口、全局状态容器、存档、资源加载
tests/       与 src/ 镜像的 Vitest 测试
tools/       RMXP 数据、地图、Gmud、manifest 和资源导出脚本
public/      导出的 JSON 数据和浏览器可加载资源
RMXP-Hero/   原项目参考仓库
```

## 开发约束

- TypeScript strict 开启，构建会检查未使用变量、参数和 switch fallthrough。
- 跨层 import 使用 `@rgss/*`、`@data/*`、`@systems/*`、`@scenes/*`、`@shell/*` 别名；同层优先相对路径。
- RGSS 语义以 `RMXP-Hero/Script/*.rb` 为准，不凭空改玩法。
- 场景注册和全局状态有循环依赖风险，改 `Scene_Map`、`scene-registry`、`globals` 前先看 `AGENTS.md` 和 `.pi/plan.md`。
