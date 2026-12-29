use serde::Serialize;
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize};
use crate::logging::write_desktop_log;

/// Informacoes amigaveis de um monitor extraidas do EDID do sistema operacional.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorEdidInfo {
    pub connector: String,
    pub friendly_name: String,
}

#[cfg(target_os = "linux")]
fn parse_edid_monitor_name(edid: &[u8]) -> Option<String> {
    if edid.len() < 128 {
        return None;
    }
    // Os 4 descritores detalhados de 18 bytes ficam entre os offsets 54..126.
    for chunk in edid[54..126].chunks_exact(18) {
        if chunk[0] == 0x00 && chunk[1] == 0x00 && chunk[2] == 0x00 && chunk[3] == 0xFC {
            let raw = std::str::from_utf8(&chunk[5..18]).ok()?;
            let trimmed = raw.trim().trim_end_matches('\n').trim();
            if !trimmed.is_empty() {
                return Some(trimmed.to_string());
            }
        }
    }
    None
}

#[cfg(target_os = "linux")]
fn read_linux_edid_names() -> Vec<MonitorEdidInfo> {
    let mut results = Vec::new();
    let Ok(entries) = std::fs::read_dir("/sys/class/drm") else {
        return results;
    };

    for entry in entries.flatten() {
        let dir_name = entry.file_name().to_string_lossy().to_string();
        if !dir_name.contains('-') {
            continue;
        }
        let edid_path = entry.path().join("edid");
        let Ok(bytes) = std::fs::read(&edid_path) else {
            continue;
        };
        if let Some(friendly_name) = parse_edid_monitor_name(&bytes) {
            let connector = dir_name
                .split_once('-')
                .map(|(_, rest)| rest.to_string())
                .unwrap_or(dir_name);
            results.push(MonitorEdidInfo {
                connector,
                friendly_name,
            });
        }
    }

    results
}

/// Lista nomes amigaveis de monitores (EDID no Linux; fallback gracioso nas demais plataformas).
#[tauri::command]
pub fn list_monitor_names() -> Vec<MonitorEdidInfo> {
    #[cfg(target_os = "linux")]
    {
        return read_linux_edid_names();
    }
    #[cfg(not(target_os = "linux"))]
    {
        Vec::new()
    }
}

/// Abre a janela `projector` em tela cheia no monitor secundario (se conectado) sem roubar foco do operador.
#[tauri::command]
pub fn show_projector_on_secondary(app_handle: AppHandle, target_monitor_id: Option<String>) -> Result<bool, String> {
    let monitors = app_handle
        .available_monitors()
        .map_err(|err| format!("Falha ao listar monitores: {err}"))?;
    write_desktop_log(
        &app_handle,
        "info",
        "monitors",
        &format!("Detectados {} monitor(es); target={target_monitor_id:?}", monitors.len()),
    );
    if monitors.len() < 2 {
        return Ok(false);
    }

    let primary_pos = app_handle
        .primary_monitor()
        .ok()
        .flatten()
        .map(|mon| *mon.position());

    let chosen = target_monitor_id
        .as_deref()
        .and_then(|target| {
            monitors.iter().find(|mon| {
                mon.name()
                    .map(|name| name == target)
                    .unwrap_or(false)
            })
        })
        .or_else(|| {
            monitors
                .iter()
                .find(|mon| primary_pos.map(|pos| *mon.position() != pos).unwrap_or(true))
        })
        .or_else(|| monitors.get(1));

    let Some(target_mon) = chosen else {
        return Ok(false);
    };
    let Some(projector_win) = app_handle.get_webview_window("projector") else {
        return Ok(false);
    };

    let pos = target_mon.position();
    let size = target_mon.size();
    write_desktop_log(
        &app_handle,
        "info",
        "monitors",
        &format!(
            "Abrindo projetor no monitor {:?} em ({}, {}) {}x{}",
            target_mon.name(),
            pos.x,
            pos.y,
            size.width,
            size.height
        ),
    );
    let _ = projector_win.set_fullscreen(false);
    projector_win
        .set_position(PhysicalPosition::new(pos.x, pos.y))
        .map_err(|err| format!("Falha ao posicionar janela do projetor: {err}"))?;
    let _ = projector_win.set_size(PhysicalSize::new(size.width, size.height));
    projector_win
        .show()
        .map_err(|err| format!("Falha ao exibir janela do projetor: {err}"))?;
    projector_win
        .set_fullscreen(true)
        .map_err(|err| format!("Falha ao colocar projetor em tela cheia: {err}"))?;

    // Garante que o console do operador mantenha o foco (paridade com WallpaperView do Holyrics).
    if let Some(main_win) = app_handle.get_webview_window("main") {
        let _ = main_win.set_focus();
    }

    Ok(true)
}
