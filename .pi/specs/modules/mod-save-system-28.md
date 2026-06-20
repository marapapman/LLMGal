# Module: save-system

存档系统（浏览器持久化）。序列化与反序列化全局游戏状态：Game_System/Switches/Variables/SelfSwitches/Party（金钱/物品/队伍）、Game_Actors（所有角色属性/装备/技能）、当前 Game_Map id/玩家位置/朝向、Game_Screen。存储后端 localStorage（多存档槽，3-4个）或 IndexedDB；读写接口（原作整合在 Scene_End/Function）；版本号与存档迁移；防止存档损坏的校验。

- **ID**: mod-save-system-28
- **Status**: draft
- **Parent**: root
- **Dependencies**: (none)

## Inputs

*None defined.*

## Outputs

*None defined.*

## Golden Tests

*None defined.*
