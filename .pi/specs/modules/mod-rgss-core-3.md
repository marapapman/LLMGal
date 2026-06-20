# Module: rgss-core

RGSS 兼容垫片——输入输出核心。用 TS 实现 RMXP 的 Input 模块（按键轮询，A/B/C/X/Y/Z/L/R/上下左右/Shift/Ctrl/Alt 固定映射，trigger?/press?/repeat?）、Audio 模块（bgm_play/stop/fade、bgs、me_play、se_play，音量/音调控制，包裹 Phaser Sound）、Graphics 模块（帧率、update、freeze、transition 过渡效果、frame_count）。这些是所有上层逻辑与玩家交互的基石。

- **ID**: mod-rgss-core-3
- **Status**: golden-ready
- **Parent**: root
- **Dependencies**: project-scaffold

## Inputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| keyboard_events | event | 浏览器 KeyboardEvent，由 Phaser input.keyboard 捕获 | - |
| audio_buffers | AudioBuffer[] | 已加载的音频资源（由 asset-pipeline 产出，经 Phaser cache 引用） | - |
| frame_delta | number | Phaser 主循环每帧时间增量（ms），驱动 Graphics.update | - |

## Outputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| Input | module | 输入查询 API：Input.trigger?(key)/press?(key)/repeat?(key)/dir4/dir8，key 为 RMXP 固定映射（:A/:B/:C/:X/:Y/:Z/:L/:R/:UP/:DOWN/:LEFT/:RIGHT/:SHIFT/:CTRL/:ALT） | - |
| Audio | module | 音频控制 API：bgm_play(name,volume,pitch)/bgm_stop/bgm_fade(time)、bgs_*、me_play/me_stop、se_play(name,vol,pitch)/se_stop，内部委托 Phaser Sound | - |
| Graphics | module | 画面控制 API：update/freeze/transition(duration,filename,vague)/frame_count/frame_reset/wait(duration)/fadein/fadeout，管理冻结画面与过渡动画 | - |

## Golden Tests

### gt-mod-rgss-core-3-3: 验证 RGSS 核心 API 行为：Input 按键映射（确认键映射到 :C），trigger?/press?/dir4，Graphics.freeze/transition。用户确认按键序列 ArrowDown/Enter 等代表性输入。

- **Refinement**: 2

```json
{
  "input": {
    "keydown_sequence": [
      "ArrowDown",
      "ArrowDown",
      "Enter",
      "Enter",
      "ArrowDown"
    ],
    "confirm_key_maps_to": "C"
  },
  "expectedOutput": {
    "input_trigger_C_first_frame": true,
    "input_trigger_C_second_frame": false,
    "input_press_C_held": true,
    "input_dir4_down": 2,
    "graphics_freeze_then_transition_completes": true,
    "frame_count_increments": true
  },
  "edgeCases": [
    "多键同时按下时 dir4/dir8 的优先级",
    "trigger? 在场景切换帧的边界行为",
    "Audio bgm_fade 期间再次 bgm_play 的中断",
    "repeat? 的初始延迟与重复间隔",
    "键盘焦点丢失(失焦)时按键状态重置"
  ]
}
```

