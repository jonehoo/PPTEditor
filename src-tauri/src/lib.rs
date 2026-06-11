mod commands;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      // Dynamically register the local uploads directory in the asset protocol scope
      let current_dir = std::env::current_dir().map_err(|e| e.to_string())?;
      let uploads_dir = current_dir.join("uploads");

      if !uploads_dir.exists() {
        std::fs::create_dir_all(&uploads_dir).map_err(|e| e.to_string())?;
      }

      // Set up asset protocol scope for uploads folder
      #[cfg(desktop)]
      {
        let scope = app.asset_protocol_scope();
        scope.allow_directory(&uploads_dir, true)
          .map_err(|e| format!("Failed to configure asset scope: {}", e))?;
      }

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::get_ppt,
      commands::save_ppt,
      commands::upload_image
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
