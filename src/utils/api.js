import { invoke } from '@tauri-apps/api/core';
import { convertFileSrc } from '@tauri-apps/api/core';

// Detect if we are running in Tauri desktop environment
const isTauri = !!window.__TAURI_INTERNALS__;

// Keep track of the dynamically resolved asset URL base for uploads
let assetUploadsBase = '';

export async function getPpt(filePath = null) {
  if (isTauri) {
    try {
      const data = await invoke('get_ppt', { filePath }); // returns { html, filePath }
      
      // Resolve workspace directory (parent of filePath)
      const lastSlashIndex = data.filePath.lastIndexOf('/');
      const workspacePath = lastSlashIndex !== -1 ? data.filePath.substring(0, lastSlashIndex) : '';
      const uploadsPath = `${workspacePath}/uploads`;
      assetUploadsBase = convertFileSrc(uploadsPath);
      
      let html = data.html;
      // Convert all relative /uploads/ paths to asset protocol paths
      html = html.replaceAll('"/uploads/', `"${assetUploadsBase}/`);
      html = html.replaceAll("'/uploads/", `'${assetUploadsBase}/`);
      html = html.replaceAll("url(/uploads/", `url(${assetUploadsBase}/`);
      html = html.replaceAll("url('/uploads/", `url('${assetUploadsBase}/`);
      html = html.replaceAll("url(\"/uploads/", `url(\"${assetUploadsBase}/`);
      
      return { html, filePath: data.filePath };
    } catch (err) {
      console.error('Tauri get_ppt command failed:', err);
      throw err;
    }
  } else {
    const res = await fetch('/api/ppt');
    if (!res.ok) throw new Error('读取 PPT 失败');
    const data = await res.json();
    return { html: data.html, filePath: '需要被编辑得ppt.html' };
  }
}

export async function savePpt(filePath, html) {
  if (isTauri) {
    try {
      let cleanHtml = html;
      // Convert asset protocol paths back to /uploads/ relative paths
      if (assetUploadsBase) {
        cleanHtml = cleanHtml.replaceAll(assetUploadsBase + '/', '/uploads/');
      }
      const data = await invoke('save_ppt', { filePath, html: cleanHtml });
      return data;
    } catch (err) {
      console.error('Tauri save_ppt command failed:', err);
      throw err;
    }
  } else {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html })
    });
    if (!res.ok) throw new Error('保存 PPT 失败');
    return await res.json();
  }
}

export async function uploadImage(pptFilePath, imageName, base64Data) {
  if (isTauri) {
    try {
      const data = await invoke('upload_image', { pptFilePath, imageName, base64Data }); // returns { success, filename, error }
      if (data.success && data.filename) {
        return {
          success: true,
          url: `${assetUploadsBase}/${data.filename}`
        };
      } else {
        return {
          success: false,
          error: data.error || 'Failed to upload image'
        };
      }
    } catch (err) {
      console.error('Tauri upload_image command failed:', err);
      throw err;
    }
  } else {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageName, base64Data })
    });
    if (!res.ok) throw new Error('图片上传失败');
    return await res.json();
  }
}
