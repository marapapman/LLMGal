# P4 实现计划：战斗系统（9 个模块）

> 源仓库：`/home/dingli/LLMGal/RMXP-Hero/`
> 参考脚本：`020-023(Game_Battler)`、`026(Game_Enemy)`、`030(Game_Troop)`、`096-099(Scene_Battle)`、`039(Sprite_Battler)`、`062(Window_BattleStatus)`、`064-066(Arrow)`

## 总体说明

P4 共 9 个模块，分为三层：

- 数据层（2）：data-rpg、data-battler-enemy
- 战斗逻辑层（5）：battle-damage、battle-states、battle-actions、battle-result、battle-ai
- 战斗场景层（2）：battle-flow、battle-ui

依赖顺序：

```
data-rpg
   └── data-battler-enemy
          ├── battle-damage
            ├── battle-states
            ├── battle-actions
            ├── battle-result
            ├── battle-ai
            └── battle-flow + battle-ui
```

## 全局约束

- TypeScript strict、`noUnusedLocals` 开启
- 测试框架：Vitest（jsdom 环境）
- 覆盖率目标：纯逻辑模块 100%，场景/UI 模块核心逻辑覆盖
- 每个模块遵循 RED-GREEN-REFACTOR

## 文件清单

### A. 数据层

- `src/data/rpg/RPG_Item.ts`
- `src/data/rpg/RPG_Weapon.ts`
- `src/data/rpg/RPG_Armor.ts`
- `src/data/rpg/RPG_Skill.ts`
- `src/data/rpg/index.ts`
- `src/data/battle/Game_Battler.ts`
- `src/data/battle/Game_Enemy.ts`
- `src/data/battle/Game_Troop.ts`
- `src/data/battle/index.ts`

### B. 战斗逻辑层

- `src/systems/battle/damage.ts`
- `src/systems/battle/states.ts`
- `src/systems/battle/actions.ts`
- `src/systems/battle/result.ts`
- `src/systems/battle/ai.ts`

### C. 战斗场景层

- `src/scenes/battle/Scene_Battle.ts`
- `src/scenes/battle/Sprite_Battler.ts`
- `src/scenes/battle/Window_BattleStatus.ts`
- `src/scenes/battle/Window_BattleCommand.ts`
- `src/scenes/battle/Arrow_Base.ts`
- `src/scenes/battle/Arrow_Enemy.ts`
- `src/scenes/battle/Arrow_Actor.ts`
- `src/scenes/battle/Spriteset_Battle.ts`
- `src/scenes/battle/index.ts`

### 测试文件

- `tests/data/rpg/RPG_Item.test.ts`
- `tests/data/rpg/RPG_Weapon.test.ts`
- `tests/data/rpg/RPG_Armor.test.ts`
- `tests/data/rpg/RPG_Skill.test.ts`
- `tests/data/battle/Game_Battler.test.ts`
- `tests/data/battle/Game_Enemy.test.ts`
- `tests/data/battle/Game_Troop.test.ts`
- `tests/systems/battle/damage.test.ts`
- `tests/systems/battle/states.test.ts`
- `tests/systems/battle/actions.test.ts`
- `tests/systems/battle/result.test.ts`
- `tests/systems/battle/ai.test.ts`
- `tests/scenes/battle/Scene_Battle.test.ts`
- `tests/scenes/battle/Spriteset_Battle.test.ts`

## 验收命令

```bash
npm test
npm run build
```

## 进度

- [x] data-rpg RED/GREEN
- [x] data-battler-enemy RED/GREEN
- [x] battle-damage RED/GREEN
- [x] battle-states RED/GREEN
- [x] battle-actions RED/GREEN
- [x] battle-result RED/GREEN
- [x] battle-ai RED/GREEN
- [x] battle-flow + battle-ui RED/GREEN
- [x] npm test 全绿（329/329 通过）
- [x] npm run build 成功（strict + noUnusedLocals）
