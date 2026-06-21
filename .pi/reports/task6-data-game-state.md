# Task 6: data-game-state 全局状态容器

## 完成内容

- 在 `src/data/` 下实现 7 个全局状态容器类与聚合导出：
  - `Game_System.ts`：BGM 记忆/还原、计时器 start/working/update、帧计数。
  - `Game_Switches.ts`：默认 500 个 `false`，提供 `get/set/isOn`。
  - `Game_Variables.ts`：默认 500 个 `0`，提供 `set/add/sub/mul`。
  - `Game_SelfSwitches.ts`：以 `mapId_eventId_key`（如 `1_2_A`）为键的独立开关。
  - `Game_Temp.ts`：场景间临时数据、战斗参数、消息数据等字段初始化。
  - `Game_Screen.ts`：色调/震动/闪烁/天气每帧更新与 100 张图片管理。
  - `Game_Picture.ts`：图片显示/移动/旋转/色调/消除与每帧更新。
  - `index.ts`：统一导出。
- 补充 `src/rgss/Tone.ts` 与 `src/rgss/Color.ts`，为 `Game_Screen` / `Game_Picture` 提供可变颜色/色调值对象。
- 在 `tests/data/game-state/` 下按 TDD 顺序编写测试：
  - `Game_Switches.test.ts`
  - `Game_Variables.test.ts`
  - `Game_SelfSwitches.test.ts`
  - `Game_System.test.ts`
  - `Game_Screen.test.ts`
  - `Game_Picture.test.ts`
  - `Game_Temp.test.ts`

## TDD 状态

- **RED**：先写测试；此时 `src/data/*` 与 `src/rgss/Tone.ts`、`src/rgss/Color.ts` 尚未创建，测试会因导入失败而失败。
- **GREEN**：随后实现上述源文件，使测试意图可通过。
- **验证**：当前子代理环境无 shell 执行能力，尚未运行 `npm test -- data/game-state`。需要 manager 执行验收命令并查看结果。

## 验收命令

```bash
npm test -- data/game-state
```

## 依赖参考

- 规范：`.pi/specs/modules/mod-data-game-state-7.md`
- 源脚本：`RMXP-Hero/Script/013 - Game_Temp.rb` ~ `019 - Game_Picture.rb`
