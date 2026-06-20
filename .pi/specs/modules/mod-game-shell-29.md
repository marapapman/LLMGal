# Module: game-shell

游戏外壳与主入口。全局装配：index.html、Phaser.Game 配置（分辨率640×480或缩放适配、WebGL优先、Scale模式、输入绑定）、启动流程（预加载 asset-pipeline 产出的 JSON 数据和图形/音频→初始化全局单例 $game_system/$game_party/$game_temp/$game_map/$game_player→从 Scene_Title 启动）、场景注册（把所有 Scene_* 注册到 Phaser）、游戏主循环接线。是整个项目的组装层，确保所有模块接入主循环。

- **ID**: mod-game-shell-29
- **Status**: draft
- **Parent**: root
- **Dependencies**: (none)

## Inputs

*None defined.*

## Outputs

*None defined.*

## Golden Tests

*None defined.*
