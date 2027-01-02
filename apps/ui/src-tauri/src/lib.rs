mod daemon;
mod logging;
mod monitors;

use std::sync::Mutex;
use tauri::{Manager, RunEvent, WindowEvent};

#[cfg(not(debug_assertions))]
fn bootstrap_production_daemon(app_handle: tauri::AppHandle) {
    let active_port = match daemon::spawn_daemon(&app_handle) {
        Ok((child, port)) => {
            if let Some(state) = app_handle.try_state::<daemon::DaemonProcess>() {
                if let Ok(mut guard) = state.0.lock() {
                    guard.child = Some(child);
                    guard.port = port;
                }
            }
            port
        }
        Err(err) => {
            daemon::report_boot_error(&app_handle, &err);
            return;
        }
    };

    std::thread::spawn(move || {
        let ready = daemon::wait_for_daemon_ready(active_port, std::time::Duration::from_secs(15));
        if ready {
            logging::write_desktop_log(
                &app_handle,
                "info",
                "boot",
                &format!("Daemon pronto na porta {active_port}"),
            );
            daemon::navigate_windows_to_daemon(&app_handle, active_port);
        } else {
            daemon::report_boot_error(
                &app_handle,
                &format!("Tempo limite excedido aguardando o daemon na porta {active_port}."),
            );
        }
    });
}

#[tauri::command]
fn prepare_app_update(app_handle: tauri::AppHandle) {
    daemon::stop_daemon(&app_handle);
}

#[tauri::command]
fn retry_boot(app_handle: tauri::AppHandle) {
    daemon::stop_daemon(&app_handle);
    if let Some(main_win) = app_handle.get_webview_window("main") {
        let _ = main_win.eval("window.__resetCordisBootState && window.__resetCordisBootState();");
    }
    #[cfg(not(debug_assertions))]
    bootstrap_production_daemon(app_handle);
    #[cfg(debug_assertions)]
    let _ = app_handle;
}

#[tauri::command]
fn close_app(app_handle: tauri::AppHandle) {
    daemon::stop_daemon(&app_handle);
    app_handle.exit(0);
}

#[tauri::command]
fn write_text_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content.as_bytes())
        .map_err(|err| format!("Falha ao salvar arquivo em {path}: {err}"))
}

#[tauri::command]
fn is_devtools_available() -> bool {
    cfg!(any(debug_assertions, feature = "devtools"))
}

#[tauri::command]
fn open_devtools(app_handle: tauri::AppHandle) -> Result<(), String> {
    #[cfg(any(debug_assertions, feature = "devtools"))]
    {
        if let Some(main_win) = app_handle.get_webview_window("main") {
            main_win.open_devtools();
            return Ok(());
        }
        return Err("Janela principal não encontrada.".to_string());
    }
    #[cfg(not(any(debug_assertions, feature = "devtools")))]
    {
        let _ = app_handle;
        Err("DevTools indisponível nesta build de produção.".to_string())
    }
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://")
        || url.chars().any(|ch| ch.is_control() || matches!(ch, '"' | '\'' | '`' | '$' | '&' | '|' | ';' | '<' | '>'))
    {
        return Err("URL externa inválida. Apenas links https:// são permitidos.".to_string());
    }

    #[cfg(target_os = "windows")]
    let status = std::process::Command::new("explorer").arg(&url).spawn();
    #[cfg(target_os = "macos")]
    let status = std::process::Command::new("open").arg(&url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let status = std::process::Command::new("xdg-open").arg(&url).spawn();

    status
        .map(|_| ())
        .map_err(|err| format!("Falha ao abrir link no navegador: {err}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(main_win) = app.get_webview_window("main") {
                let _ = main_win.unminimize();
                let _ = main_win.show();
                let _ = main_win.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            prepare_app_update,
            retry_boot,
            close_app,
            write_text_file,
            is_devtools_available,
            open_devtools,
            open_external_url,
            logging::open_logs_folder,
            monitors::list_monitor_names,
            monitors::show_projector_on_secondary
        ])
        .manage(daemon::DaemonProcess(Mutex::new(daemon::DaemonRuntimeState {
            child: None,
            port: daemon::DEFAULT_DAEMON_PORT,
        })))
        .setup(|app| {
            #[cfg(not(debug_assertions))]
            bootstrap_production_daemon(app.handle().clone());
            #[cfg(debug_assertions)]
            let _ = app;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                if window.label() == "main" {
                    window.app_handle().exit(0);
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("erro ao inicializar a aplicacao Tauri do Cordis");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            daemon::stop_daemon(app_handle);
        }
    });
}
