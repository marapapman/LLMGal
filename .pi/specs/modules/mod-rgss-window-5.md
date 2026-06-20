# Module: rgss-window

RGSS 兼容垫片——窗口系统。实现 RMXP 的 Window 系列基类：Window_Base（窗口皮肤绘制、边框、背景、内容刷新）、Window_Selectable（光标移动、项数、顶/底箭头、鼠标支持）、Window_Command（命令列表）、Window_Help（两行帮助文本）。加载并解析 Windowskins/ 下的窗口皮肤 PNG（背景/边框/光标/暂停标志的 9宫格切片）。这是所有菜单和战斗 UI 的基础组件。

- **ID**: mod-rgss-window-5
- **Status**: golden-ready
- **Parent**: root
- **Dependencies**: project-scaffold, rgss-render

## Inputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| windowskin_png | image | RMXP 窗口皮肤 PNG（Graphics/Windowskins/），含背景/边框/光标/暂停标志/箭头等区域 | - |
| window_geometry | object | 窗口位置尺寸 x/y/width/height + 可见项数 + 项间距 + padding | - |
| content_data | object[] | 窗口内容：命令列表（Command）、可选项列表（Selectable）、帮助文本（Help） | - |

## Outputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| Window_Base | class | 窗口基类：从 windowskin 绘制背景（9宫格拉伸）、边框、光标；update/dispose/contents 刷新；提供 draw_text/draw_icon/draw_actor_* 辅助方法 | - |
| Window_Selectable | class(Window_Base) | 可选窗口：index 光标移动、item_max/item_height/顶底箭头、鼠标/键盘翻页、update_cursor_rect；供菜单/物品/技能列表继承 | - |
| Window_Command | class(Window_Selectable) | 命令窗口：从命令名数组生成列表、enable?/disabled 项、光标移动回调 | - |
| Window_Help | class(Window_Base) | 帮助窗口：两行文本，set_text(text)/clear，常作命令窗口的说明栏 | - |

## Golden Tests

### gt-mod-rgss-window-5-5: 验证窗口系统：命令数组 ['新游戏','继续','退出'] 构造 Window_Command，3项、光标 index0、DOWN 后移到1并循环回绕、Help 显示文本、9宫格皮肤绘制。用户确认命令词与操作。

- **Refinement**: 2

```json
{
  "input": {
    "commands": [
      "新游戏",
      "继续",
      "退出"
    ],
    "initial_index": 0,
    "key_press": "DOWN"
  },
  "expectedOutput": {
    "item_count": 3,
    "cursor_index_after_down": 1,
    "cursor_wraps_from_last_to_first": true,
    "help_text_displayed": true,
    "window_skin_background_drawn": true,
    "window_border_drawn": true
  },
  "edgeCases": [
    "空命令列表时 item_max=0 不报错",
    "项数超出可见区域时出现上下箭头翻页",
    "禁用项(disabled)光标跳过且灰显",
    "鼠标点击直接定位到点击项",
    "窗口尺寸小于最小值时的裁剪"
  ]
}
```

