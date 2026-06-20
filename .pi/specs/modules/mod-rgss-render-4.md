# Module: rgss-render

RGSS 兼容垫片——渲染原语。用 Phaser 实现 Bitmap 类（dispose、fill_rect、gradient_fill_rect、clear、blt/stretch_blt、draw_text、get_pixel、hue_change）和 Sprite/Viewport/Font 类（Sprite 带 x/y/z/ox/oy/zoom_x/zoom_y/angle/mirror/opacity/bush_depth/color/tone/flash，Viewport 裁剪矩形与 z 序，Font 字体名/大小/粗斜体）。包裹 Phaser GameObjects.Image/Graphics/Text 与 DisplayList。是所有精灵和窗口的渲染底座。

- **ID**: mod-rgss-render-4
- **Status**: golden-ready
- **Parent**: root
- **Dependencies**: project-scaffold

## Inputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| bitmap_ops | DrawOp[] | 绘图指令：fill_rect/gradient_fill_rect/clear/blt/stretch_blt/draw_text/get_pixel/hue_change/dispose | - |
| sprite_props | object | Sprite 属性集：bitmap/x/y/z/ox/oy/zoom_x/zoom_y/angle/mirror/opacity/bush_depth/color/tone/visible/flash/viewport | - |
| viewport_rect | Rect | Viewport 裁剪矩形（x,y,width,height）与 z 序 | - |

## Outputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| Bitmap | class | 位图类：构造(width,height)或从图片加载；提供 fill_rect/gradient_fill_rect/clear/blt/stretch_blt/draw_text/get_pixel/set_pixel/hue_change/dispose/disposed?；包裹 Phaser CanvasTexture + Graphics | - |
| Sprite | class | 精灵类：绑定 Bitmap，支持全部变换属性（缩放/旋转/透明/闪烁/tone/color/bush/镜像），自动加入 DisplayList 按 z 排序 | - |
| Viewport | class | 视口类：裁剪矩形 + z 序 + 关联色调/闪烁动画；Sprite 可挂载到 Viewport | - |
| Font | class | 字体类：name/size/bold/italic/color/shadow；供 Bitmap.draw_text 使用 | - |

## Golden Tests

### gt-mod-rgss-render-4-4: 验证渲染原语：32x32 位图红色填充、draw_text、blt，双精灵 z=100/50 排序，opacity=0 不可见，zoom=2 放大。用户确认这些代表性数值。

- **Refinement**: 2

```json
{
  "input": {
    "bitmap_width": 32,
    "bitmap_height": 32,
    "fill_rect": {
      "x": 0,
      "y": 0,
      "width": 32,
      "height": 32,
      "color": "#FF0000"
    },
    "sprite_a_z": 100,
    "sprite_b_z": 50
  },
  "expectedOutput": {
    "fill_rect_pixels_red": true,
    "draw_text_renders_glyphs": true,
    "blt_copies_region": true,
    "sprite_higher_z_renders_on_top": true,
    "opacity_zero_invisible": true,
    "zoom_doubles_size": true
  },
  "edgeCases": [
    "Bitmap 在 dispose 后再调用方法应抛错或 no-op",
    "hue_change 对含透明通道图片的处理",
    "Sprite.opacity 与 Bitmap 自身 alpha 的叠加",
    "Viewport 裁剪超出矩形的内容",
    "tone(色调)负值/正值对 RGB 的偏移方向"
  ]
}
```

