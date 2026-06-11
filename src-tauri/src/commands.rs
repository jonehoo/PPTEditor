use std::fs;
use std::path::PathBuf;
use serde::{Deserialize, Serialize};
use base64::{Engine as _, engine::general_purpose};

#[derive(Serialize, Deserialize)]
pub struct PptResponse {
    html: String,
    #[serde(rename = "filePath")]
    file_path: String,
}

#[derive(Serialize, Deserialize)]
pub struct SaveResponse {
    success: bool,
    error: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct UploadResponse {
    success: bool,
    filename: Option<String>,
    error: Option<String>,
}

#[tauri::command]
pub fn get_ppt(file_path: Option<String>) -> Result<PptResponse, String> {
    // If no path is provided, default to looking for "需要被编辑得ppt.html" in current exe / workspace dir
    let resolved_path = if let Some(path_str) = file_path {
        PathBuf::from(path_str)
    } else {
        // Fallback strategy to find "需要被编辑得ppt.html"
        let ppt_name = "需要被编辑得ppt.html";
        let mut found_path = None;
        if let Ok(cwd) = std::env::current_dir() {
            if cwd.join(ppt_name).exists() {
                found_path = Some(cwd.join(ppt_name));
            } else if let Some(parent) = cwd.parent() {
                if parent.join(ppt_name).exists() {
                    found_path = Some(parent.join(ppt_name));
                }
            }
        }
        if found_path.is_none() {
            if let Ok(exe) = std::env::current_exe() {
                let mut dir = exe.parent().map(|p| p.to_path_buf());
                for _ in 0..5 {
                    if let Some(d) = dir {
                        if d.join(ppt_name).exists() {
                            found_path = Some(d.join(ppt_name));
                            break;
                        }
                        dir = d.parent().map(|p| p.to_path_buf());
                    } else {
                        break;
                    }
                }
            }
        }
        found_path.ok_or_else(|| "Could not find need-to-edit PPT HTML".to_string())?
    };

    if !resolved_path.exists() {
        return Err(format!("File does not exist: {}", resolved_path.display()));
    }

    let html = fs::read_to_string(&resolved_path)
        .map_err(|e| format!("Failed to read PPT file: {}", e))?;

    let abs_path_str = resolved_path.canonicalize()
        .unwrap_or(resolved_path)
        .to_string_lossy()
        .replace("\\", "/");

    Ok(PptResponse {
        html,
        file_path: abs_path_str,
    })
}

#[tauri::command]
pub fn save_ppt(file_path: String, html: String) -> Result<SaveResponse, String> {
    let ppt_path = PathBuf::from(&file_path);
    
    // Create backup file next to it
    if ppt_path.exists() {
        let mut backup_path = ppt_path.clone();
        if let Some(filename) = ppt_path.file_name() {
            let mut backup_filename = filename.to_os_string();
            backup_filename.push(".bak");
            backup_path.set_file_name(backup_filename);
        } else {
            backup_path.push(".bak");
        }

        if let Err(e) = fs::copy(&ppt_path, &backup_path) {
            return Ok(SaveResponse {
                success: false,
                error: Some(format!("Failed to create backup: {}", e)),
            });
        }
    }

    // Write file
    match fs::write(&ppt_path, html) {
        Ok(_) => Ok(SaveResponse {
            success: true,
            error: None,
        }),
        Err(e) => Ok(SaveResponse {
            success: false,
            error: Some(format!("Failed to write HTML file: {}", e)),
        }),
    }
}

#[tauri::command]
pub fn upload_image(ppt_file_path: String, image_name: String, base64_data: String) -> Result<UploadResponse, String> {
    let ppt_path = PathBuf::from(&ppt_file_path);
    let workspace_dir = ppt_path.parent().ok_or_else(|| "Invalid PPT file path parent directory".to_string())?;
    let uploads_dir = workspace_dir.join("uploads");

    // Create uploads directory if it doesn't exist
    if !uploads_dir.exists() {
        if let Err(e) = fs::create_dir_all(&uploads_dir) {
            return Ok(UploadResponse {
                success: false,
                filename: None,
                error: Some(format!("Failed to create uploads directory: {}", e)),
            });
        }
    }

    // Clean base64 header if present
    let base64_clean = if let Some(idx) = base64_data.find(";base64,") {
        &base64_data[idx + 8..]
    } else {
        &base64_data
    };

    // Decode base64
    let bytes = match general_purpose::STANDARD.decode(base64_clean) {
        Ok(b) => b,
        Err(e) => return Ok(UploadResponse {
            success: false,
            filename: None,
            error: Some(format!("Failed to decode base64: {}", e)),
        }),
    };

    // Construct a safe filename
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    
    // Replace unsafe characters
    let safe_name = image_name.chars().map(|c| {
        if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
            c
        } else {
            '_'
        }
    }).collect::<String>();

    let filename = format!("{}_{}", timestamp, safe_name);
    let dest_path = uploads_dir.join(&filename);

    // Write file to uploads/
    match fs::write(dest_path, bytes) {
        Ok(_) => Ok(UploadResponse {
            success: true,
            filename: Some(filename),
            error: None,
        }),
        Err(e) => Ok(UploadResponse {
            success: false,
            filename: None,
            error: Some(format!("Failed to save image: {}", e)),
        }),
    }
}

