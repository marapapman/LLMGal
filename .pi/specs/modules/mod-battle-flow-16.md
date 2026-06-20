# Module: battle-flow

战斗流程编排（对应 096 Scene_Battle 1）。回合制战斗主状态机：战斗开始初始化（生成敌群、设置背景）、回合循环调度（回合开始→输入指令阶段→执行行动阶段→回合结束）、先手排序、逃跑判定、胜负判定、调度 battle-actions/battle-ui/battle-ai/battle-result 各子模块。是战斗系统的协调中枢。

- **ID**: mod-battle-flow-16
- **Status**: draft
- **Parent**: root
- **Dependencies**: (none)

## Inputs

*None defined.*

## Outputs

*None defined.*

## Golden Tests

*None defined.*
