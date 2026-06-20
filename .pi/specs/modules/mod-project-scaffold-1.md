# Module: project-scaffold

项目脚手架与构建环境。初始化 Vite 5 + Phaser 3.80 + TypeScript 5.x 项目，配置目录结构（src/ 分层、public/data、public/assets）、tsconfig、ESLint、构建脚本（dev/build/preview）。确立代码分层规范（rgss/data/systems/scenes/shell）、命名约定、路径别名。这是所有模块的代码载体，最先落地。

- **ID**: mod-project-scaffold-1
- **Status**: golden-ready
- **Parent**: root
- **Dependencies**: (none)

## Inputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| phaser_version | string | Phaser 3 版本号，默认 3.80 | 3.80.0 |
| ts_strict | boolean | 是否启用 TypeScript strict 模式 | true |

## Outputs

| Name | Type | Description | Example |
|------|------|-------------|---------|
| package_json | file | package.json，含 phaser/typescript/vite/@savannstm/marshal 依赖与 dev/build/preview 脚本 | - |
| vite_config | file | vite.config.ts，配置 base 路径、构建输出、开发服务器 | - |
| tsconfig | file | tsconfig.json，含 strict、路径别名（@rgss/@data/@systems/@scenes/@shell） | - |
| dir_structure | directory | src 下分层目录：src/rgss、src/data、src/systems、src/scenes、src/shell，及 public/data、public/assets | - |
| index_html | file | index.html，挂载 Phaser canvas 的根容器 | - |

## Golden Tests

### gt-mod-project-scaffold-1-1: 验证项目脚手架可正常构建：运行 npm install 成功，npm run build 产出 dist/ 目录，npm run dev 能启动开发服务器且 Phaser 实例被创建。用户确认输入值 Phaser 3.80.0 + TS strict。

- **Refinement**: 2

```json
{
  "input": {
    "phaser_version": "3.80.0",
    "ts_strict": true
  },
  "expectedOutput": {
    "build_succeeds": true,
    "dist_exists": true,
    "dev_server_starts": true,
    "tsconfig_strict": true,
    "path_aliases": [
      "@rgss",
      "@data",
      "@systems",
      "@scenes",
      "@shell"
    ],
    "phaser_game_created": true
  },
  "edgeCases": [
    "Node 版本不满足时给出明确提示",
    "路径别名未配置导致模块解析失败",
    "strict 模式下原有宽松代码报错"
  ]
}
```

