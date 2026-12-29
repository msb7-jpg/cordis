use std::io::{Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager, Url};
use tauri_plugin_shell::process::{CommandChild, CommandEvent};
use tauri_plugin_shell::ShellExt;

use crate::logging::write_desktop_log;

pub const DEFAULT_DAEMON_PORT: u16 = 4040;
const FALLBACK_PORT_END: u16 = 4059;
const PORTABLE_MARKER: &str = "portable.txt";

pub struct DaemonRuntimeState {
    pub child: Option<CommandChild>,
    pub port: u16,
}

pub struct DaemonProcess(pub Mutex<DaemonRuntimeState>);

/// Resolves a writable data directory for Cordis.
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

fn is_port_free(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok()
}

/// Checks whether a port serves a Cordis daemon `/api/status` response.
fn is_cordis_daemon_on_port(port: u16) -> bool {
    let address = SocketAddr::from(([127, 0, 0, 1], port));
    let request = format!("GET /api/status HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n");
    if let Ok(mut stream) = TcpStream::connect_timeout(&address, Duration::from_millis(200)) {
        let _ = stream.set_read_timeout(Some(Duration::from_millis(350)));
        if stream.write_all(request.as_bytes()).is_ok() {
            let mut buffer = [0u8; 512];
            if let Ok(bytes_read) = stream.read(&mut buffer) {
                let body = String::from_utf8_lossy(&buffer[..bytes_read]);
                return body.contains("Cordis") || body.contains("clientCounts");
            }
        }
    }
    false
}

fn terminate_orphan_from_runtime_json(data_dir: &PathBuf) {
    let runtime_path = data_dir.join("runtime.json");
    let Ok(raw) = std::fs::read_to_string(&runtime_path) else {
        return;
    };
    let Ok(json) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return;
    };
    if let Some(pid) = json.get("pid").and_then(|value| value.as_u64()) {
        terminate_pid(pid as u32);
        wait_for_daemon_port_closed(DEFAULT_DAEMON_PORT, Duration::from_millis(1200));
    }
}

/// Resolves the preferred port `4040`, reclaiming an orphan Cordis daemon if present,
/// or falling back to the first free port in `4041..=4059`.
pub fn resolve_daemon_port(app: &AppHandle, data_dir: &PathBuf) -> (u16, Option<u16>) {
    if is_port_free(DEFAULT_DAEMON_PORT) {
        return (DEFAULT_DAEMON_PORT, None);
    }

    if is_cordis_daemon_on_port(DEFAULT_DAEMON_PORT) {
        write_desktop_log(app, "warn", "daemon", "Instancia orfa do Cordis detectada na porta 4040; tentando encerrar");
        terminate_orphan_from_runtime_json(data_dir);
        if is_port_free(DEFAULT_DAEMON_PORT) {
            return (DEFAULT_DAEMON_PORT, None);
        }
    }

    for candidate in (DEFAULT_DAEMON_PORT + 1)..=FALLBACK_PORT_END {
        if is_port_free(candidate) {
            write_desktop_log(
                app,
                "warn",
                "daemon",
                &format!("Porta 4040 ocupada por outro processo; iniciando em fallback {candidate}"),
            );
            return (candidate, Some(DEFAULT_DAEMON_PORT));
        }
    }

    (DEFAULT_DAEMON_PORT, None)
}

/// Spawns the bundled Bun-compiled daemon sidecar on the resolved port and logs stderr.
pub fn spawn_daemon(app: &AppHandle) -> Result<(CommandChild, u16), String> {
    let data_dir = resolve_data_dir(app)?;
    let (port, fallback_from) = resolve_daemon_port(app, &data_dir);
    let resources_dir = app
        .path()
        .resource_dir()
        .map_err(|err| format!("Falha ao resolver resource_dir: {err}"))?
        .join("resources");

    let mut sidecar_cmd = app
        .shell()
        .sidecar("cordis-daemon")
        .map_err(|err| format!("Sidecar cordis-daemon nao encontrado: {err}"))?
        .env("PORT", port.to_string())
        .env("NODE_ENV", "production")
        .env("CORDIS_COMPILED", "1")
        .env("CORDIS_DATA_DIR", data_dir.to_string_lossy().to_string())
        .env("CORDIS_RESOURCES_DIR", resources_dir.to_string_lossy().to_string());

    if let Some(orig_port) = fallback_from {
        sidecar_cmd = sidecar_cmd.env("CORDIS_FALLBACK_FROM_PORT", orig_port.to_string());
    }

    let (mut rx, child) = sidecar_cmd
        .spawn()
        .map_err(|err| format!("Falha ao iniciar o daemon Cordis: {err}"))?;

    let app_clone = app.clone();
    tauri::async_runtime::spawn(async move {
        while let Some(event) = rx.recv().await {
            if let CommandEvent::Stderr(bytes) = event {
                let line = String::from_utf8_lossy(&bytes).trim().to_string();
                if !line.is_empty() {
                    write_desktop_log(&app_clone, "error", "daemon-stderr", &line);
                }
            } else if let CommandEvent::Terminated(payload) = event {
                write_desktop_log(
                    &app_clone,
                    "warn",
                    "daemon",
                    &format!("Sidecar encerrado (code={:?}, signal={:?})", payload.code, payload.signal),
                );
            }
        }
    });

    Ok((child, port))
}

/// Polls `GET /api/status` over loopback TCP until HTTP 200 or timeout.
pub fn wait_for_daemon_ready(port: u16, timeout: Duration) -> bool {
    let address = SocketAddr::from(([127, 0, 0, 1], port));
    let request = format!("GET /api/status HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n");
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
    write_desktop_log(app, "error", "boot", message);
    if let Some(main_win) = app.get_webview_window("main") {
        let encoded = serde_json::to_string(message).unwrap_or_else(|_| "\"Erro ao iniciar daemon\"".to_string());
        let script = format!("window.__setCordisBootError && window.__setCordisBootError({encoded});");
        let _ = main_win.eval(&script);
    }
}

#[cfg(target_os = "windows")]
fn terminate_pid(pid: u32) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let _ = std::process::Command::new("taskkill")
        .args(["/F", "/T", "/PID", &pid.to_string()])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
}

#[cfg(not(target_os = "windows"))]
fn terminate_pid(pid: u32) {
    let _ = std::process::Command::new("kill")
        .args(["-TERM", &pid.to_string()])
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

/// Cleanly terminates the daemon child process and waits briefly for port release.
pub fn stop_daemon(app: &AppHandle) {
    if let Some(state) = app.try_state::<DaemonProcess>() {
        if let Ok(mut guard) = state.0.lock() {
            let port = guard.port;
            if let Some(child) = guard.child.take() {
                terminate_pid(child.pid());
                let _ = child.kill();
                wait_for_daemon_port_closed(port, Duration::from_secs(2));
            }
        }
    }
}
