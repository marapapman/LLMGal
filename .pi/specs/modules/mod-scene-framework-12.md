# Module: scene-framework

场景框架（对应 074/075/107 脚本）。基于 Phaser Scene 实现 RMXP 风格场景状态机：Scene 基类（main 循环、$scene 赋值切换、Graphics.freeze/transition 统一封装）、场景注册表、场景间数据传递（经 Game_Temp）；Scene_Title（标题画面、开始/继续/退出、标题图与BGM）；Scene_Begin（开场说明）。是所有具体场景的承载框架，与 rgss-core/render/window 合称 RMXP 运行时。

- **ID**: mod-scene-framework-12
- **Status**: draft
- **Parent**: root
- **Dependencies**: (none)

## Inputs

*None defined.*

## Outputs

*None defined.*

## Golden Tests

*None defined.*
