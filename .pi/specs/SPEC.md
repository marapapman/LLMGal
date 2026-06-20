# Spec: 将 RMXP-Hero（文曲星英雄坛说的 RPG Maker XP 复刻版）完整复刻为网页版。使用 Phaser.js 作为游戏引擎，TypeScript 开发，数据通过 marshal 库直接解析 .rxdata，联网对战改为本地 AI 对战。目标产出：在浏览器中可玩的完整英雄坛说网页游戏。

- **Project ID**: spec-mqmddvs2
- **Phase**: brainstorming
- **Modules**: 30
- **Clarifications**: 5
- **Created**: 2026-06-20T13:04:49.442Z
- **Updated**: 2026-06-20T16:05:13.589Z

## Clarifications

### clarify-1

- **Q**: 你希望的网页版范围是什么？109个Ruby脚本、大量地图和战斗系统，全部复刻工作量巨大。
- **A**: 完整复刻 - 所有玩法、地图、战斗、NPC、联网功能都搬到网页版

### clarify-2

- **Q**: 网页版你想用什么技术栈？
- **A**: Phaser.js - HTML5游戏框架，最成熟的2D RPG方案

### clarify-3

- **Q**: 游戏数据（.rxdata Ruby Marshal格式 + .dat自定义二进制）怎么处理？
- **A**: 先写Ruby数据导出工具，把.rxdata和.dat转成JSON

### clarify-4

- **Q**: 原作有网络对战功能，网页版怎么处理？
- **A**: 联网变成本地AI对战 - 保留对战玩法但用AI代替真人

### clarify-5

- **Q**: 战斗系统拆分粒度：拆成7个模块（流程/伤害/状态/行动/结算/UI/AI）可以吗？
- **A**: 战斗系统要拆得更细，拆成7个独立模块：battle-flow（回合流程编排）、battle-damage（伤害公式纯函数）、battle-states（状态附加/解除/持续/效果系统）、battle-actions（攻击/防御/逃跑/技能/物品行动执行）、battle-result（经验金钱物品结算+升级 Scene_BattleResult）、battle-ui（界面渲染）、battle-ai（AI对手）。伤害公式和状态系统作为独立纯逻辑模块，便于单独TDD。


## Module Summary

| Module | Status | Inputs | Outputs | Tests | Dependencies |
|--------|--------|--------|---------|-------|--------------|
| Root | draft | 0 | 0 | 0 | 0 |
| project-scaffold | golden-ready | 2 | 5 | 1 | 0 |
| asset-pipeline | golden-ready | 4 | 5 | 1 | 1 |
| rgss-core | golden-ready | 3 | 3 | 1 | 1 |
| rgss-render | golden-ready | 3 | 4 | 1 | 1 |
| rgss-window | golden-ready | 3 | 4 | 1 | 2 |
| data-rpg | draft | 0 | 0 | 0 | 0 |
| data-game-state | draft | 0 | 0 | 0 | 0 |
| data-actors-party | draft | 0 | 0 | 0 | 0 |
| data-battler-enemy | draft | 0 | 0 | 0 | 0 |
| data-map-character | draft | 0 | 0 | 0 | 0 |
| event-interpreter | draft | 0 | 0 | 0 | 0 |
| scene-framework | draft | 0 | 0 | 0 | 0 |
| map-rendering | draft | 0 | 0 | 0 | 0 |
| map-exploration | draft | 0 | 0 | 0 | 0 |
| menu-system | draft | 0 | 0 | 0 | 0 |
| battle-flow | draft | 0 | 0 | 0 | 0 |
| battle-damage | draft | 0 | 0 | 0 | 0 |
| battle-states | draft | 0 | 0 | 0 | 0 |
| battle-actions | draft | 0 | 0 | 0 | 0 |
| battle-result | draft | 0 | 0 | 0 | 0 |
| battle-ui | draft | 0 | 0 | 0 | 0 |
| battle-ai | draft | 0 | 0 | 0 | 0 |
| kungfu-study | draft | 0 | 0 | 0 | 0 |
| practice-system | draft | 0 | 0 | 0 | 0 |
| shop-system | draft | 0 | 0 | 0 | 0 |
| task-system | draft | 0 | 0 | 0 | 0 |
| minigames | draft | 0 | 0 | 0 | 0 |
| save-system | draft | 0 | 0 | 0 | 0 |
| game-shell | draft | 0 | 0 | 0 | 0 |

## Tree

```
# 将 RMXP-Hero（文曲星英雄坛说的 RPG Maker XP 复刻版）完整复刻为网页版。使用 Phaser.js 作为游戏引擎，TypeScript 开发，数据通过 marshal 库直接解析 .rxdata，联网对战改为本地 AI 对战。目标产出：在浏览器中可玩的完整英雄坛说网页游戏。
Phase: brainstorming

Research: 2 evidence (web_search_exa: 1, experience_search: 1)
Quality: 48/100
Completed: decomposition

Root [draft]
  project-scaffold [golden-ready]
    inputs: phaser_version, ts_strict
    outputs: package_json, vite_config, tsconfig, dir_structure, index_html
    golden tests: 1
  asset-pipeline [golden-ready] -> depends on: project-scaffold
    inputs: rxdata_files, gmud_dat_files, graphics_dir, audio_dir
    outputs: data_json, map_json, graphics_processed, audio_processed, manifest
    golden tests: 1
  rgss-core [golden-ready] -> depends on: project-scaffold
    inputs: keyboard_events, audio_buffers, frame_delta
    outputs: Input, Audio, Graphics
    golden tests: 1
  rgss-render [golden-ready] -> depends on: project-scaffold
    inputs: bitmap_ops, sprite_props, viewport_rect
    outputs: Bitmap, Sprite, Viewport, Font
    golden tests: 1
  rgss-window [golden-ready] -> depends on: project-scaffold, rgss-render
    inputs: windowskin_png, window_geometry, content_data
    outputs: Window_Base, Window_Selectable, Window_Command, Window_Help
    golden tests: 1
  data-rpg [draft]
  data-game-state [draft]
  data-actors-party [draft]
  data-battler-enemy [draft]
  data-map-character [draft]
  event-interpreter [draft]
  scene-framework [draft]
  map-rendering [draft]
  map-exploration [draft]
  menu-system [draft]
  battle-flow [draft]
  battle-damage [draft]
  battle-states [draft]
  battle-actions [draft]
  battle-result [draft]
  battle-ui [draft]
  battle-ai [draft]
  kungfu-study [draft]
  practice-system [draft]
  shop-system [draft]
  task-system [draft]
  minigames [draft]
  save-system [draft]
  game-shell [draft]
```
