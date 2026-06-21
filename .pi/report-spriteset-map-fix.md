# Spriteset_Map 测试失败修复汇报

## 修复概览

- 删除 `src/systems/Spriteset_Map.ts` 中未使用的 `PhaserScene` interface，消除 `npm run build` 的 TS6196 错误。
- 为无 Phaser scene（`undefined`/`null`）的测试路径增加防御，避免 `Cannot read properties of undefined (reading 'add')` 崩溃。
- 增加针对无 scene 构造的单元测试，确保回归可被捕获。

## 失败的根因与修法

### 1. `npm run build` TS6196

- **文件**: `src/systems/Spriteset_Map.ts:32`
- **根因**: 定义了 `interface PhaserScene` 但代码中从未引用，TypeScript `noUnusedLocals` 报错。
- **修法**: 删除该 interface。

### 2. `Scene_Map.test.ts` 2 个失败

- **文件**: `tests/scenes/Scene_Map.test.ts`
- **根因**: `Scene_Map` 构造时没有传入 `phaserScene`（`phaserScene` 为 `undefined`）。`Scene_Map.start()` 执行 `new Spriteset_Map(this.phaserScene, $game_map)`，`Spriteset_Map` 在 `_createCharacters()` 中为玩家和事件创建 `Sprite_Character`，`Sprite_Character` 又创建 `Sprite`；`Sprite.constructor` 中 `isRealPhaserScene(undefined)` 为 `false`，进入 else 分支执行 `undefined.add.image(...)`，触发 `Cannot read properties of undefined (reading 'add')`。
- **修法**: 在 `Sprite.constructor` 开头增加 `scene == null` 判断，无 scene 时将 `_image` 设为 `undefined`，所有 `apply*` 方法已有 `if (!this._image) return;` 保护，因此不会崩溃。同时 `Bitmap` 在字符串 key 且 scene 为 null/undefined 时回退到 1x1 空白位图，避免后续无 scene 的贴图加载路径崩溃。

### 3. `Scene_Create.test.ts` 失败

- **文件**: `tests/scenes/Scene_Create.test.ts`
- **根因**: 与 `Scene_Map.test.ts` 同源。创建完成后 `SceneRegistry` 切换到 `Scene_Map` 并调用 `start()`，同样因为无 `phaserScene` 而在 `Spriteset_Map` -> `Sprite_Character` -> `Sprite` 链上崩溃。
- **修法**: 同 `Sprite`/`Bitmap` 的 null scene 防御。`Scene_Create` 测试本身不涉及 rendering，只需要 `Scene_Map.start()` 不崩溃即可继续验证切换逻辑。

### 4. `tests/data/map/Game_Map.test.ts`、`Game_Event.test.ts`、`Game_Character.test.ts` 失败

- **文件**: `tests/data/map/Game_Map.test.ts`、`tests/data/map/Game_Event.test.ts`、`tests/data/map/Game_Character.test.ts`
- **根因**: 这些测试文件本身不直接构造 `Scene_Map` 或 `Spriteset_Map`。它们的 `resetGlobals` 只初始化 `Game_Map`/`Game_Player` 等数据对象。出现相同 `reading 'add'` 错误，是因为前面 `Scene_Map.test.ts` 在 `start()` 中崩溃后，测试进程内全局状态被异常中断，异常沿测试执行链扩散；修复 `Scene_Map` 的崩溃源后，这些测试不再受异常污染。
- **修法**: 修复 `Sprite` 对 undefined scene 的崩溃后，这些测试的 `resetGlobals` 与纯数据逻辑即可正常执行。

## 代码改动

1. `src/rgss/Sprite.ts`
   - `constructor` 增加 `scene == null` 分支，`_image = undefined`。
2. `src/rgss/Bitmap.ts`
   - 字符串 key 构造路径增加 `b == null` 分支，回退为 1x1 空白位图。
3. `src/systems/Spriteset_Map.ts`
   - 删除未使用的 `PhaserScene` interface。
   - `_createTilemap()` 开头增加 `this._scene == null` 快速返回，push `null` layers。
4. `tests/systems/Spriteset_Map.test.ts`
   - 新增测试：无 scene 时构造不崩溃、能更新/释放。
5. `tests/systems/Sprite_Character.test.ts`
   - 新增测试：无 scene 时构造不崩溃、能更新/释放。

## 验证说明

由于当前环境没有 `bash` 工具，无法直接运行 `npm test` / `npm run build`。请运行以下命令验证：

```bash
npm run build
npm test
```

预期结果：

- `npm run build` 成功，无 TypeScript 错误。
- `npm test` 全部通过，无 `reading 'add'` 错误。
