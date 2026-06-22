# 装备系统实现计划

> 设计文档：`.pi/specs/2026-06-22-equip-design.md`
> 方案：B（保留 Map 背包，Game_Actor._equips 为装备真相源）
> 对齐：RMXP-Hero 原版（装备逻辑嵌入 Scene_Item，不新建独立场景）

## 关键发现

- JSON 导出数据字段名：`str_plus/agi_plus/int_plus/dex_plus`（标准 RMXP），不是 Ruby 脚本的 `add_*`
- 当前 TS 代码只有 atk/pdef/mdef/agi 四个战斗属性，没有 str/int/bon/fac 的 getter
- equipParam 已存在，对 atk/def/spi/agi 做装备叠加
- Scene_Menu case 2（装备）在 Ruby 原版实际打开 Scene_Skill（装备功夫），武器/防具穿脱在 Scene_Item 里

## 任务分解

### Task 1：RPG_Weapon 补字段 ✅

**文件**：`src/data/rpg/RPG_Weapon.ts`

补字段（对应 JSON 导出数据）：

- `str_plus: number`
- `agi_plus: number`
- `int_plus: number`
- `dex_plus: number`

同时补 `RPG_WeaponData` 接口和构造函数。

**TDD**：

- RED：测试 `new RPG_Weapon({str_plus: 5})` 后 `w.str_plus === 5`
- GREEN：实现字段

### Task 2：RPG_Armor 补字段 ✅

**文件**：`src/data/rpg/RPG_Armor.ts`

补字段（对应 JSON 导出数据）：

- `str_plus: number`
- `agi_plus: number`
- `int_plus: number`
- `dex_plus: number`

**TDD**：同上

### Task 3：EquipItem 接口扩展 + Game_Actor 装备方法 ✅

**文件**：`src/data/Game_Actor.ts`

改动：

1. `EquipItem` 接口加 `str_plus?`, `agi_plus?`, `int_plus?`, `dex_plus?`
2. `equipParam` 已存在，自动覆盖新字段（reduce 遍历所有 key）
3. 新增 `equipByType(type: 'weapon' | 'armor', item: EquipItem | null): void` 方法：
   - weapon → slot 0
   - armor → 按 `item.kind` 映射到 slot 1-4（同 kind 替换）
4. 新增 `isEquipped(itemId: number): boolean` 方法（供 Window_Item 判断）

**TDD**：

- RED：equipByType('weapon', weaponItem) 后 _equips[0] === weaponItem
- RED：equipByType('armor', armorItem) 后对应 slot 被设置
- RED：isEquipped 返回正确状态
- GREEN：实现

### Task 4：Scene_Item 扩展装备交互 ✅

**文件**：`src/scenes/menu/Scene_Item.ts`

改动：

1. `_useItem()` 扩展：type==='weapon' 或 type==='armor' 时调 `actor.equipByType(type, item)` 切换穿脱
2. 需要获取当前 actor（`this._party.actors[0]`）
3. 播放装备音效（可选）
4. 刷新物品窗口

**TDD**：

- RED：选中武器条目按 C → actor._equips[0] 被设置
- RED：再次选中同一武器按 C → 卸下（_equips[0] === null）
- GREEN：实现

### Task 5：Window_Item 显示装备状态 ✅

**文件**：`src/rgss/window/Window_Item.ts`

改动：

1. `ItemEntry` 加 `equipped?: boolean`
2. `_slotToEntry` 中检查 `actor.isEquipped(slot.id)` 设置 equipped
3. `draw_item` 对已装备条目加 `[E]` 前缀或不同颜色

**TDD**：

- RED：已装备武器条目显示 `[E]` 前缀
- GREEN：实现

### Task 6：Scene_Menu case 2 连接 ✅

**文件**：`src/scenes/menu/Scene_Menu.ts`

改动：case 2（装备）改为打开 Scene_Item（与 case 0 相同，但可后续加分类过滤）

**TDD**：测试 case 2 跳转到 Scene_Item

## 依赖顺序

```
Task 1 ─┐
         ├─→ Task 3 ─→ Task 4 ─→ Task 5
Task 2 ─┘
                          Task 6（独立，最后做）
```

Task 1/2 可并行。Task 3 依赖 1/2。Task 4/5 依赖 3。Task 6 独立。

## 验收

- `npm test` 全绿（新增 5+ 测试 + 现有 329 不受影响）
- `npm run build` 干净
- 浏览器中：Scene_Item 里选中武器/防具按 C 可穿脱，已装备条目有标识
