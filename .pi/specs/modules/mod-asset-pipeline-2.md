# Module: asset-pipeline

资源与数据导出管线（构建期工具）。写 Node 脚本，用 @savannstm/marshal 解析 RMXP-Hero/Data/*.rxdata（Actors/Animations/Armors/Classes/CommonEvents/Enemies/Items/Skills/States/System/Tilesets/Troops/Weapons/MapInfos/Map001-069）和 Data/Gmud*.dat（自定义类 Marshal，结构参考 004-010 脚本），输出为 public/data/*.json；同时处理 Graphics/ 下的 PNG（图块按 RMXP 32px 规则、角色图 4方向×4帧、战斗图、标题图、窗口皮肤）转为 Phaser 可用 Tileset/Atlas，以及 Audio/ 下 ME/SE。产出可被 game-shell 预加载的全部静态资源。

- **ID**: mod-asset-pipeline-2
- **Status**: golden-ready
- **Parent**: root
- **Dependencies**: project-scaffold

## Inputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| rxdata_files | binary[] | RMXP-Hero/Data/*.rxdata（Marshal 格式）：Actors/Items/Skills/Weapons/Armors/Enemies/Troops/States/Tilesets/System/Animations/MapInfos/Map001-069 | Data/Map001.rxdata |
| gmud_dat_files | binary[] | RMXP-Hero/Data/Gmud*.dat（自定义类 Marshal）：GmudItem/Weapon/Armor/Enemy/EnemyPlus/Kungfu/Skill/Task/Core/Config | Data/GmudKungfu.dat |
| graphics_dir | directory | RMXP-Hero/Graphics/ 下全部 PNG：Tilesets/Characters/Battlers/Titles/Pictures/Icons/Windowskins/Animations/Battlebacks | - |
| audio_dir | directory | RMXP-Hero/Audio/ 下 BGM/ME/SE 音频文件 | - |

## Outputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| data_json | json[] | public/data/*.json：每个 .rxdata/.dat 导出为一个 JSON，字段对应 RPG::* 类（Maps/MapInfos/Tilesets/System/Items/Weapons/Armors/Skills/Enemies/Troops/States/Actors/Animations + Gmud*） | - |
| map_json | json[] | public/data/maps/MapNNN.json：69 张地图，含宽高、图块ID二维数组（多图层）、事件列表、通行度 | - |
| graphics_processed | image[] | public/assets/：按用途处理的 PNG（图块保留原样供 Tilemap 切割；角色/战斗图记录帧布局元数据 json） | - |
| audio_processed | audio[] | public/assets/audio/：可被 Phaser 直接加载的音频文件（ogg/mp3），原 BGM 缺失则生成占位 | - |
| manifest | json | public/data/manifest.json：全部资源清单（路径+类型+尺寸），供 game-shell 预加载遍历 | - |

## Golden Tests

### gt-mod-asset-pipeline-2-2: 用仓库里真实的 Map001.rxdata 作为输入，验证导出脚本能正确解析 Ruby Marshal 并输出符合预期的 JSON：地图有 width/height、data 是多图层图块ID二维数组、events 列表结构正确。同时验证一个 Gmud*.dat 自定义类（如 GmudKungfu.dat）能被解析（字段对齐 008 脚本定义）。这是数据层保真的核心验证。

- **Refinement**: 1

```json
{
  "input": {
    "map_file": "RMXP-Hero/Data/Map001.rxdata",
    "kungfu_file": "RMXP-Hero/Data/GmudKungfu.dat"
  },
  "expectedOutput": {
    "map_json": {
      "width_gt_zero": true,
      "height_gt_zero": true,
      "data_is_array_of_layers": true,
      "events_array_exists": true,
      "tileset_name_present": true
    },
    "kungfu_json_parseable": true,
    "kungfu_has_expected_fields": [
      "name",
      "type",
      "related_skills"
    ],
    "manifest_entries_match_file_count": true
  },
  "edgeCases": [
    "Marshal 中含 Ruby 符号(Symbol)的编码处理",
    "UTF-8/ASCII 字符串实例变量(:E/:encoding)差异",
    ".dat 自定义类结构未对齐导致字段缺失",
    "图块自动图块(autotile)ID 范围(2048-5887)特殊处理",
    "地图事件含脚本调用(script)命令需保留原文"
  ]
}
```

