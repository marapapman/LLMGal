# 装备系统设计文档

> 日期：2026-06-22
> 方案：B（保留 Map 背包，Game_Actor._equips 为装备真相源）
> 对齐：RMXP-Hero 原版（装备逻辑嵌入 Scene_Item，不新建独立场景）

## 背景

原 Ruby 代码没有独立的 Scene_Equip。装备操作嵌入 Scene_Item（物品栏）和 Scene_Battle，通过分类窗口切换武器(2)/防具(3)类别，选中物品后调用 `Game_Actor#equip(type, bag_id)` 切换穿脱。

## 设计决策

### 方案 B：_equips 为真相源

Game_Actor 的 `_equips` 数组是装备状态唯一真相源。Game_Party 的三个 Map（items/weapons/armors）不变，只给 InventorySlot 加可选 `equipped` 标志供 UI 快速判断。

不选方案 A（背包条目加 equip 标志替换三个 Map）的原因：重构 Game_Party 全部物品操作的风险大于收益，且_equips 数组天然对应 Ruby 的 8 个 @weapon_id/@armor*_id 字段。

## 改动清单

### 数据层

| 文件 | 改动 |
|---|---|
| RPG_Weapon.ts | 补 add_str/add_agi/add_int/add_bon/add_fac/add_hit/add_eva 字段 |
| RPG_Armor.ts | 同上 |
| Game_Actor.ts | 补 equip_str()/equip_agi()/equip_int()/equip_bon()/equip_fac()/equip_hit()/equip_eva() 汇总方法；str getter 叠加 equip_str；按类型自动选槽位的 equip(type, item) 方法 |
| Game_Party.ts | InventorySlot 加 equipped?: boolean（可选） |

### 场景层

| 文件 | 改动 |
|---|---|
| Scene_Item.ts | _useItem() 扩展：type==='weapon' 调 equip，type==='armor' 调 equip；穿脱切换 |
| Window_Item.ts | draw_item 对已装备条目加标识（[E] 前缀或不同颜色） |

### 不改动

- 不新建 Scene_Equip
- 不新建 Window_Equip
- Game_Party 三个 Map 结构不变
- save.ts 不变（_equips 已在 Game_Actor.toJSON 序列化范围内）

## 装备槽位映射

Game_Actor._equips 当前 5 个槽位。对齐 Ruby 的 8 槽（weapon + armor1-7）需要扩展或按 kind 分配。先用现有 5 槽：

- 槽 0：武器
- 槽 1-4：防具（按 RPG_Armor.kind 分配，同 kind 替换）

## 验收

- npm test 全绿（新增装备测试 + 现有测试不受影响）
- npm run build 干净
- Scene_Item 中能对武器/防具执行穿脱，属性实时变化
