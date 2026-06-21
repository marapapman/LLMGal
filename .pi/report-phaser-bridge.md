# Phaser 桥接修复汇报

## 问题
标题画面黑屏：Phaser.Game + canvas 创建成功（640×480，无 JS 错误），但 `Bitmap`/`Sprite` 是纯逻辑模拟，没有把真实 Phaser 纹理挂到 DisplayList 上。

## 改动

### 1. `src/rgss/Bitmap.ts`
- 新增导出 `isRealPhaserScene(scene)`：通过 `scene.add.image` 是函数且 `scene.sys !== undefined` 来区分真实 Phaser.Scene 与测试 mock。
- 新增公共字段 `textureKey?: string`。
- `Bitmap(key, scene)` 构造时仍从 `scene.textures.get(key).getSourceImage()` 读取宽高；若判定为真实 scene，则记录 `textureKey = key`，供 `Sprite` 使用。
- 无 scene 的像素版构造器行为不变，保证现有 155 个测试不破坏。

### 2. `src/rgss/Sprite.ts`
- 引入 `isRealPhaserScene`。
- 构造时：若真实 scene 且 `bitmap.textureKey` 存在，则调用 `scene.add.image(0, 0, bitmap.textureKey)`；否则保持原 `scene.add.image(0, 0)` 行为（兼容 mock）。
- 将 `x / y / z / opacity / zoom_x / zoom_y / visible` 改为 getter/setter，setter 中同步调用 Phaser.Image 的 `setPosition / setDepth / setAlpha / setScale / setVisible`。
- `z` 通过 `setDepth` 实现层级。
- 保留 `applyAll / apply*` 方法，供一次性批量同步。

### 3. `src/rgss/window/WindowBase.ts`
- 引入 `isRealPhaserScene`。
- 新增 `bindScene(scene)`：真实 scene 时创建 `Container(x, y)` 与 `Graphics`，并调用 `refresh()` 立即绘制。
- `refresh()` 拆分为 `_syncPhaserBackground()`（背景、边框、光标）和 `_syncPhaserText()`（文字）。
- `update()` 每帧同步背景/光标，不重建文字，避免性能问题。
- `draw_text()` 添加文字时只同步文字对象。
- `dispose()` 清理 container、graphics、text 对象。
- 未绑定 scene 时保持原有像素逻辑，测试不变。

### 4. `src/scenes/Scene_Title.ts`
- 创建标题 Sprite 后，若存在真实 `phaserScene`，对命令窗口调用 `bindScene(phaserScene)`，使菜单文字随标题图一起渲染。

### 5. 新增测试 `tests/rgss/render/bridge.test.ts`
- 覆盖 `isRealPhaserScene` 对真实 scene / mock scene / null / undefined / 非对象的判定。
- 覆盖真实 scene 下 `Bitmap` 记录 `textureKey` 并读取尺寸。
- 覆盖真实 scene 下 `Sprite` 调用 `add.image(0, 0, textureKey)`。
- 覆盖 `x / y / z / opacity / zoom_x / zoom_y / visible` setter 同步到 Phaser.Image。
- 覆盖 mock scene 下 `Sprite` 仍走原 `add.image(0, 0)` 路径。
- 覆盖 `WindowBase.bindScene` 对真实 scene 创建 container，对 mock scene 不动作。

## 验证状态
- 代码已按 TDD 流程编写（先写 `bridge.test.ts` 再实现桥接）。
- 当前环境无 shell/测试执行能力，**需要管理者运行**：
  - `npm test`（确保现有 155 测试 + 新增 bridge 测试全绿）
  - `npm run build`
  - 浏览器验证标题画面不再黑屏

## 风险与后续
- `WindowBase` 目前用纯色矩形代替 9 宫格皮肤，光标会随 `update()` 刷新；9 宫格皮肤可在后续迭代中替换为 `Phaser.NineSlice` 或纹理切片。
- 文字样式目前固定为 Arial 24px 白色；后续可接入 `Font` 类与系统皮肤。
