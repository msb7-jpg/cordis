fn main() {
    let attributes = tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "prepare_app_update",
            "retry_boot",
            "close_app",
            "write_text_file",
            "is_devtools_available",
            "open_devtools",
            "open_external_url",
            "open_logs_folder",
            "list_monitor_names",
            "show_projector_on_secondary",
        ]),
    );
    tauri_build::try_build(attributes).expect("failed to run tauri build script");
}
