# PPT Editor 产品化第一阶段：文件管理与防丢机制

本计划实现 PPT 编辑器的核心产品化功能：
1. **多文件管理**：支持打开任意本地 `.html` PPT 文件，并支持「保存」与「另存为」到自定义路径。
2. **安全退出机制**：窗口关闭前检测是否有未保存的修改，若有，弹出确认对话框提示用户保存，避免数据丢失。

---

## User Review Required

> [!IMPORTANT]
> - 本次修改在 Rust 端新增了 `tauri-plugin-dialog` 依赖，以便在桌面端调起原生「打开/另存为」文件选择框与关闭提示。
> - 需要通过 npm 安装前端对应的 `@tauri-apps/plugin-dialog` 包。

---

## Proposed Changes

### 1. Tauri 后端与依赖配置

#### [MODIFY] [Cargo.toml](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/Cargo.toml)
添加 `tauri-plugin-dialog` 依赖。

#### [MODIFY] [lib.rs](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/src/lib.rs)
注册 `tauri-plugin-dialog` 插件，并配置窗口关闭监听器，在检测到未保存状态时拦截关闭事件。

#### [MODIFY] [default.json](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/capabilities/default.json)
添加 dialog 插件所需的系统权限。

#### [MODIFY] [commands.rs](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/src/commands.rs)
修改 `get_ppt` 与 `save_ppt` 逻辑，支持传入/返回具体的文件路径（而不是固定的 `需要被编辑得ppt.html`），并将图片上传路径与当前打开的 HTML 文件相对路径动态绑定。

---

### 2. 前端界面调整

#### [MODIFY] [api.js](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src/utils/api.js)
更新前端 API 封装，以传递选定的路径。

#### [MODIFY] [App.jsx](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src/App.jsx)
- 新增未保存状态（`dirty` flag）追踪。
- 在顶部工具栏/菜单中引入「打开文件」、「新建」、「另存为」操作按钮。
- 在 Tauri 窗口关闭事件触发时，如为 `dirty` 状态，则调起原生确认框。

---

## Verification Plan

### 1. 编译与调试
运行以下命令以安装新插件并启动开发调试：
```bash
npm install @tauri-apps/plugin-dialog
npm run tauri dev
```

### 2. 功能测试
- **打开文件**：点击「打开」，应能弹出系统文件选择器，选取任意 HTML PPT 进行解析。
- **另存为**：点击「另存为」，应能选择任意路径，并成功将当前的 PPT 连同依赖的图片资源保存过去。
- **关闭提示**：修改内容后直接点击关闭窗口，应弹出原生系统对话框询问「有未保存的更改，是否确认退出？」。
