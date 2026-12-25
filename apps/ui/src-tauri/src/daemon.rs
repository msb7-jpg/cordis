use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager, Url};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

pub const DAEMON_PORT: u16 = 4040;
const PORTABLE_MARKER: &str = "portable.txt";

pub struct DaemonProcess(pub Mutex<Option<CommandChild>>);

/// Resolves a writable data directory for Cordis.
/// Uses `<exe_dir>/data` when `portable.txt` sits next to the executable,
/// otherwise uses the OS app-data directory (`%APPDATA%\com.cordis.desktop` on Windows).
pub fn resolve_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let data_dir = if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            if exe_dir.join(PORTABLE_MARKER).exists() {
                exe_dir.join("data")
            } else {
                app.path()
                    .app_data_dir()
                    .map_err(|err| format!("Falha ao resolver app_data_dir: {err}"))?
            }
        } else {
            app.path()
                .app_data_dir()
                .map_err(|err| format!("Falha ao resolver app_data_dir: {err}"))?
        }
    } else {
        app.path()
            .app_data_dir()
            .map_err(|err| format!("Falha ao resolver app_data_dir: {err}"))?
    };

    std::fs::create_dir_all(&data_dir)
        .map_err(|err| format!("Falha ao criar diretorio de dados {}: {err}", data_dir.display()))?;
    Ok(data_dir)
}

/// Spawns the bundled Bun-compiled daemon sidecar with production environment variables.
pub fn spawn_daemon(app: &AppHandle) -> Result<CommandChild, String> {
    let data_dir = resolve_data_dir(app)?;
    let resources_dir = app
        .path()
        .resource_dir()
        .map_err(|err| format!("Falha ao resolver resource_dir: {err}"))?
        .join("resources");

    let sidecar_cmd = app
        .shell()
        .sidecar("cordis-daemon")
        .map_err(|err| format!("Sidecar cordis-daemon nao encontrado: {err}"))?
        .env("PORT", DAEMON_PORT.to_string())
        .env("NODE_ENV", "production")
        .env("CORDIS_COMPILED", "1")
        .env("CORDIS_DATA_DIR", data_dir.to_string_lossy().to_string())
        .env("CORDIS_RESOURCES_DIR", resources_dir.to_string_lossy().to_string());

    let (_rx, child) = sidecar_cmd
        .spawn()
        .map_err(|err| format!("Falha ao iniciar o daemon Cordis: {err}"))?;

    Ok(child)
}

/// Polls `GET /api/status` over loopback TCP until HTTP 200 or timeout.
pub fn wait_for_daemon_ready(port: u16, timeout: Duration) -> bool {
    let address = SocketAddr::from(([127, 0, 0, 1], port));
    let request = format!(
        "GET /api/status HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    let deadline = Instant::now() + timeout;

    while Instant::now() < deadline {
        if let Ok(mut stream) = TcpStream::connect_timeout(&address, Duration::from_millis(250)) {
            let _ = stream.set_read_timeout(Some(Duration::from_millis(400)));
            if stream.write_all(request.as_bytes()).is_ok() {
                let mut buffer = [0u8; 64];
                if let Ok(bytes_read) = stream.read(&mut buffer) {
                    let header = String::from_utf8_lossy(&buffer[..bytes_read]);
                    if header.starts_with("HTTP/1.1 200") || header.starts_with("HTTP/1.0 200") {
                        return true;
                    }
                }
            }
        }
        thread::sleep(Duration::from_millis(100));
    }

    false
}

/// Navigates main, projector, and stage windows to the same-origin local daemon server.
pub fn navigate_windows_to_daemon(app: &AppHandle, port: u16) {
    let targets = [
        ("main", format!("http://127.0.0.1:{port}/")),
        ("projector", format!("http://127.0.0.1:{port}/projector")),
        ("stage", format!("http://127.0.0.1:{port}/stage")),
    ];

    for (label, raw_url) in targets {
        if let Some(window) = app.get_webview_window(label) {
            if let Ok(parsed) = Url::parse(&raw_url) {
                let _ = window.navigate(parsed);
            }
        }
    }
}

/// Reports a startup error to the embedded splash screen.
pub fn report_boot_error(app: &AppHandle, message: &str) {
    if let Some(main_win) = app.get_webview_window("main") {
        let encoded = serde_json::to_string(message).unwrap_or_else(|_| "\"Erro ao iniciar daemon\"".to_string());
        let script = format!("window.__setCordisBootError && window.__setCordisBootError({encoded});");
        let _ = main_win.eval(&script);
    }
}

#[cfg(target_os = "windows")]
fn terminate_process_tree(pid: u32) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let _ = std::process::Command::new("taskkill")
        .args(["/F", "/T", "/PID", &pid.to_string()])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
}

fn wait_for_daemon_port_closed(port: u16, timeout: Duration) {
    let address = SocketAddr::from(([127, 0, 0, 1], port));
    let deadline = Instant::now() + timeout;

    while Instant::now() < deadline {
        if TcpStream::connect_timeout(&address, Duration::from_millis(100)).is_err() {
            return;
        }
        thread::sleep(Duration::from_millis(50));
    }
}

/// Cleanly terminates the daemon child process (and its process tree on Windows)
/// and briefly waits for loopback port release before returning.
pub fn stop_daemon(app: &AppHandle) {
    if let Some(state) = app.try_state::<DaemonProcess>() {
        if let Ok(mut guard) = state.0.lock() {
            if let Some(child) = guard.take() {
                #[cfg(target_os = "windows")]
                terminate_process_tree(child.pid());
                let _ = child.kill();
                wait_for_daemon_port_closed(DAEMON_PORT, Duration::from_secs(2));
            }
        }
    }
}
