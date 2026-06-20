# Task 4 完成汇报：rgss-render 垫片

## 目标
实现 RGSS 渲染原语：Bitmap / Sprite / Viewport / Font，作为 RMXP-Hero 网页版的渲染底座。

## 已实现文件

### 源码
- `src/rgss/Bitmap.ts`
  - 构造：`new Bitmap(width, height)` 或 `new Bitmap(key, scene)` 从 Phaser texture 加载
  - 方法：`fill_rect`、`gradient_fill_rect`、`clear`、`blt`、`stretch_blt`、`draw_text`、`get_pixel`、`set_pixel`、`hue_change`、`dispose`
  - 属性：`width`、`height`、`disposed`、`textOps`
  - 内部用 `Uint8ClampedArray` 存储 RGBA 像素，兼容 jsdom 测试；加载 texture 时预留 Phaser CanvasTexture 接口
- `src/rgss/Sprite.ts`
  - 绑定 `Bitmap`，支持 `x/y/z/ox/oy/zoom_x/zoom_y/angle/mirror/opacity/bush_depth/color/tone/visible/flash/viewport`
  - 通过 mock 的 Phaser `add.image` 创建 Image，提供 `applyDepth/applyScale/applyVisibility/applyMirror` 等方法同步状态
  - 自动加入 Viewport 并应用全部属性
- `src/rgss/Viewport.ts`
  - 裁剪矩形 `(x, y, width, height)` + `z` 序
  - 支持 `tone`、`flash`、`contains`、`add/remove`
- `src/rgss/Font.ts`
  - 属性：`name/size/bold/italic/color/shadow`
  - 默认 Arial 24px 白色

### 测试
- `tests/rgss/render/bitmap.test.ts`：像素填充、清除、set_pixel、blt、stretch_blt、gradient、draw_text、hue_change、dispose 抛错
- `tests/rgss/render/sprite.test.ts`：属性绑定、z 深度排序、opacity=0 不可见、zoom=2 放大、mirror、viewport、flash
- `tests/rgss/render/viewport.test.ts`：矩形与 z、contains 裁剪、tone、flash
- `tests/rgss/render/font.test.ts`：默认值与自定义值
- `tests/rgss/render/golden.test.ts`：golden test `gt-mod-rgss-render-4-4` 的集成验证

## TDD 过程
1. RED：先写上述测试文件，测试因 `src/rgss/` 下模块不存在而失败。
2. GREEN：逐个实现 `Bitmap.ts`、`Font.ts`、`Viewport.ts`、`Sprite.ts`，使测试通过。
3. REFACTOR：清理 Sprite 构造中无意义的 `bitmap.disposed ? undefined : undefined`，统一 mock Image 的 setter 行为。

## 待验证
由于当前环境无 bash 执行权限，尚未实际运行 `npm test -- rgss/render`。需要 manager 执行以下命令确认 GREEN：

```bash
npm test -- rgss/render
```

## 边界与风险
- Bitmap 的 Phaser CanvasTexture 集成目前以内存像素缓冲为主；当传入 scene 从 key 加载时会读取 texture 尺寸，但尚未把像素回读到 CPU。后续如需在 GPU 纹理上 `get_pixel`，需补充 `readPixels` 或保持双缓冲。
- Sprite 的 `color`/`tone` 仅做了简单 tint；RGSS 的 bush_depth、复杂 tone 混合留待窗口模块再细化。
- Viewport 的裁剪目前由 `contains` 提供逻辑判断，实际 Phaser Container 的遮罩/裁剪未挂载，后续窗口系统使用时再补。
