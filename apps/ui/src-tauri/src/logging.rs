use std::fs::{create_dir_all, rename, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::AppHandle;

use crate::daemon::resolve_data_dir;

const MAX_LOG_BYTES: u64 = 5 * 1024 * 1024;
const MAX_ROTATED_FILES: usize = 3;

pub fn resolve_logs_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = resolve_data_dir(app)?;
    let logs_dir = data_dir.join("logs");
    create_dir_all(&logs_dir)
        .map_err(|err| format!("Falha ao criar pasta de logs {}: {err}", logs_dir.display()))?;
    Ok(logs_dir)
}

fn rotate_if_needed(log_file: &Path) {
    let Ok(meta) = std::fs::metadata(log_file) else {
        return;
    };
    if meta.len() < MAX_LOG_BYTES {
        return;
    }
    for index in (1..MAX_ROTATED_FILES).rev() {
        let older = PathBuf::from(format!("{}.{}", log_file.display(), index));
        let newer = PathBuf::from(format!("{}.{}", log_file.display(), index + 1));
        if older.exists() {
            let _ = rename(&older, &newer);
        }
    }
    let rotated = PathBuf::from(format!("{}.1", log_file.display()));
    let _ = rename(log_file, rotated);
}

fn current_timestamp_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs())
        .unwrap_or(0);
    format!("{secs}")
}

/// Anexa uma entrada estruturada JSONL ao arquivo `logs/cordis.jsonl` compartilhado com o daemon.
pub fn write_desktop_log(app: &AppHandle, level: &str, module: &str, message: &str) {
    let Ok(logs_dir) = resolve_logs_dir(app) else {
        return;
    };
    let log_file = logs_dir.join("cordis.jsonl");
    rotate_if_needed(&log_file);
    let payload = serde_json::json!({
        "ts": current_timestamp_iso(),
        "level": level,
        "source": "desktop",
        "module": module,
        "msg": message,
    });
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&log_file) {
        let _ = writeln!(file, "{payload}");
    }
}

/// Abre a pasta `logs/` no explorador nativo do sistema operacional.
#[tauri::command]
pub fn open_logs_folder(app_handle: AppHandle) -> Result<(), String> {
    let logs_dir = resolve_logs_dir(&app_handle)?;
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&logs_dir)
            .spawn()
            .map_err(|err| format!("Falha ao abrir pasta de logs: {err}"))?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&logs_dir)
            .spawn()
            .map_err(|err| format!("Falha ao abrir pasta de logs: {err}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&logs_dir)
            .spawn()
            .map_err(|err| format!("Falha ao abrir pasta de logs: {err}"))?;
    }
    Ok(())
}
