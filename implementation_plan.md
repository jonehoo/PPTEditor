# 用 Rust 把 PPT Editor 项目改造成桌面端 (Tauri)

把当前的 React + Vite + Express（NodeJS）项目改造为基于 Rust + Tauri 的桌面端应用程序。

Tauri 是目前最流行的高性能、小体积桌面端开发框架。在这个设计中，我们将：
1. **保留前端 React 实现**：通过 Tauri 载入 Vite 构建的 React 界面，提供极致的原生体验。
2. **用 Rust 替代 Express 后端**：在 Rust 编写 Tauri 内部命令（Commands），实现读取 PPT、保存 PPT 及图片上传功能。
3. **完美处理图片与本地资源**：
   - 载入时，Rust 会自动将 PPT 文件中相对的 `/uploads/...` 路径转换为 Tauri 的本地安全资源协议 `https://asset.tauri.localhost/` 路径，使 Webview 能够正常加载并预览本地图片。
   - 保存时，Rust 会自动把 `https://asset.tauri.localhost/` 路径还原回相对路径 `/uploads/...`，从而保持 `.html` 文件的独立性与通用性。
   - 开发与生产环境中均不需要后台开启额外的 HTTP 端口。

---

## User Review Required

> [!IMPORTANT]
> **Tauri 开发环境要求**：
> - 您的系统上已安装 Rust 环境（已验证已安装 `rustc 1.95.0` / `cargo 1.95.0`）。
> - 如果需要在本地构建/运行桌面端，可能需要安装 Tauri 依赖（如 Windows 上的 C++ Build Tools，通常已包含在 VS 或者 Rust 安装程序中）。
>
> **改造后的运行模式**：
> - 开发环境下，可以通过 `npm run tauri dev` 启动桌面端调试。
> - 生产环境下，通过 `npm run tauri build` 编译打包出体积小巧（约十几MB）、独立运行的 `.exe` 桌面程序，不再依赖 Node.js 或 Express 后端服务。

---

## Proposed Changes

### 1. 前端与 Tauri 桥接层

#### [NEW] [api.js](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src/utils/api.js)
新建一个 API 桥接层。当在 Tauri 环境（桌面端）中运行时，调用 Rust 命令；当在浏览器中运行时，回退到 `/api` REST 接口。

```javascript
import { invoke } from '@tauri-apps/api/core';

const isTauri = !!window.__TAURI_INTERNALS__;

export async function getPpt() {
  if (isTauri) {
    return await invoke('get_ppt');
  } else {
    const res = await fetch('/api/ppt');
    if (!res.ok) throw new Error('读取 PPT 失败');
    return await res.json();
  }
}

export async function savePpt(html) {
  if (isTauri) {
    return await invoke('save_ppt', { html });
  } else {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html })
    });
    return await res.json();
  }
}

export async function uploadImage(imageName, base64Data) {
  if (isTauri) {
    return await invoke('upload_image', { imageName, base64Data });
  } else {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageName, base64Data })
    });
    return await res.json();
  }
}
```

---

### 2. 前端界面调整

#### [MODIFY] [App.jsx](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src/App.jsx)
替换原有的 `fetch('/api/ppt')` 和 `fetch('/api/save')` 调用，改用桥接层中定义的 `getPpt` 和 `savePpt`。

#### [MODIFY] [Inspector.jsx](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src/components/Inspector.jsx)
替换原有的 `fetch('/api/upload')` 调用，改用桥接层中定义的 `uploadImage`。

---

### 3. Tauri 配置与 Rust 后端

#### [NEW] [Tauri 初始化与配置]
在根目录下运行 `npx @tauri-apps/cli init --ci` 初始化 `src-tauri` 目录。
我们需要自定义生成的 `src-tauri/tauri.conf.json` 以及 `src-tauri/capabilities/default.json`。

- 配置 `tauri.conf.json` 中允许的 `security.csp` 和 `security.assetProtocol` 的 scope 限制，确保可以安全读取本地 `uploads` 文件夹中的图片。
- 为 Rust 后端引入依赖：修改 `src-tauri/Cargo.toml` 加入必要的依赖（如果需要 base64 解码，可以用 `base64` crate）。

#### [NEW] [src-tauri/src/commands.rs](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/src/commands.rs)
实现 Rust 命令函数：
- `get_ppt`
  - 获取当前运行目录。
  - 读取 `需要被编辑得ppt.html`。
  - 获取 Tauri 资产协议（`https://asset.tauri.localhost/` 加上本地 `uploads` 文件夹的绝对路径），将 HTML 内的 `"/uploads/` 批量替换为该资产协议路径。
  - 返回 `{ html }` JSON。
- `save_ppt`
  - 获取 Tauri 资产协议的前缀。
  - 将接收到的 HTML 中的资产协议路径批量替换回相对路径 `/uploads/`。
  - 备份原文件为 `需要被编辑得ppt.html.bak`。
  - 覆盖写入新内容到 `需要被编辑得ppt.html`。
- `upload_image`
  - 接收文件名及 Base64 字符串。
  - 解码 Base64 并保存至 `uploads/` 文件夹。
  - 返回图片的安全路径（如 `https://asset.tauri.localhost/.../uploads/xxx.png`）。

#### [MODIFY] [src-tauri/src/lib.rs](file:///d:/A-Project/6-My-PRJ/王部/PPT%20Editor/src-tauri/src/lib.rs)
在 Tauri v2 中注册这三个 Rust 命令：
```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            crate::commands::get_ppt,
            crate::commands::save_ppt,
            crate::commands::upload_image
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

---

## Verification Plan

### 开发阶段验证 (Manual Development Testing)
1. 运行 `npm i` 安装前端依赖。
2. 运行 `npm i -D @tauri-apps/cli @tauri-apps/api` 安装 Tauri 前端库。
3. 运行 `npm run tauri dev` 启动桌面端应用程序。
4. **验证功能**：
   - 检查 PPT 页面是否能成功加载、解析并在桌面端窗口中渲染。
   - 尝试新增幻灯片、修改文字样式、撤销/重做操作。
   - 点击“保存修改”，检查同目录下是否成功生成 `需要被编辑得ppt.html.bak` 备份文件，且 `需要被编辑得ppt.html` 是否保存了新内容。
   - 插入新图片/上传本地图片，看图片是否成功保存在 `uploads/` 中且能在舞台中正确显示。
   - 再次保存，用文本编辑器打开 `需要被编辑得ppt.html` 检查图片路径是否仍为相对路径 `/uploads/...`（不含有 `asset://` 路径）。

### 构建桌面安装包 (Build Release Package)
1. 运行 `npm run tauri build`。
2. 构建成功后，验证打包体积和是否能双击打开独立运行。
