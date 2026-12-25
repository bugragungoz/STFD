//! The STFD app: started by a shortcut (`--run <app>`) it opens that app and follows it
//! without a window; started plainly it shows its window; `--background` (at sign-in, when it
//! watches apps opened another way) starts it in the tray. A second start hands its request to the
//! first. Everything about apps and Windows lives in `stfd-core`; this crate wires it to Tauri.

// Most of the shell only does something on Windows.
#![cfg_attr(not(windows), allow(dead_code))]

/// What STFD does, on stderr, when STFD_LOG is set (the end-to-end test sets it). Release
/// builds have no console, so it costs nothing there.
macro_rules! trace {
    ($($arg:tt)*) => {
        if std::env::var_os("STFD_LOG").is_some() {
            eprintln!("stfd: {}", format!($($arg)*));
        }
    };
}

mod commands;
mod lang;
#[cfg(windows)]
mod setup;
mod state;
mod ui;
mod update;
#[cfg(windows)]
mod watcher;
mod window;

use state::Shared;
use std::sync::Arc;
use tauri::{AppHandle, Manager, RunEvent};

#[derive(Clone, Debug, PartialEq, Eq)]
enum Start {
    Window,
    Run(String),
    Background,
    /// After an update that did not happen: why, as a code and a detail.
    UpdateFailed(String, String),
}

fn parse(args: &[String]) -> Start {
    let mut it = args.iter();
    while let Some(arg) = it.next() {
        match arg.as_str() {
            "--run" => {
                if let Some(id) = it.next() {
                    return Start::Run(id.clone());
                }
            }
            "--background" => return Start::Background,
            stfd_core::update::FAILED => {
                let code = it.next().cloned().unwrap_or_default();
                return Start::UpdateFailed(code, it.next().cloned().unwrap_or_default());
            }
            _ => {}
        }
    }
    Start::Window
}

fn handle(app: &AppHandle, start: Start) {
    match start {
        Start::Window => window::show(app),
        #[cfg(windows)]
        Start::Run(id) => watcher::launch(app, &app.state::<Arc<Shared>>(), &id),
        #[cfg(not(windows))]
        Start::Run(_) => window::show(app),
        Start::Background => {}
        Start::UpdateFailed(code, detail) => {
            *state::lock(&app.state::<Arc<Shared>>().update.failed) = Some((code, detail));
            window::show(app);
        }
    }
}

/// True when an STFD runs and does not answer, after saying so: handing over to it would fail
/// without a word. The plugin below hands over to one that answers.
#[cfg(windows)]
pub fn another_hangs() -> bool {
    use stfd_core::windows::instance;
    let hangs = instance::hangs("com.bugragungoz.stfd", std::time::Duration::from_secs(10));
    if hangs {
        instance::say("STFD", lang::pick("system").hangs());
    }
    hangs
}

pub fn run(args: Vec<String>) {
    let start = parse(&args);
    trace!("start {start:?}");
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            handle(app, parse(argv.get(1..).unwrap_or(&[])));
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            let config = app.path().app_config_dir()?;
            let data = app.path().app_local_data_dir()?;
            let own_exe = std::env::current_exe()?.to_string_lossy().to_string();
            #[cfg(windows)]
            let known = stfd_core::windows::folders::all(stfd_core::paths::parent(&own_exe).unwrap_or(""));
            #[cfg(not(windows))]
            let known = stfd_core::paths::KnownFolders::default();
            let shared = Arc::new(Shared::new(stfd_core::store::Store::new(config, data), known, own_exe));
            shared.store.forget_cleared_history();
            app.manage(shared.clone());
            let updates = shared.store.updates_dir();
            std::thread::spawn(move || {
                // The helper that installed this version may only just be ending.
                std::thread::sleep(std::time::Duration::from_secs(5));
                stfd_core::update::tidy(&updates);
            });
            // Without a tray (a session with no taskbar) STFD still works.
            let _ = ui::create_tray(app.handle());
            #[cfg(windows)]
            setup::sync_autostart(&shared);
            handle(app.handle(), start.clone());
            #[cfg(windows)]
            watcher::start(app.handle().clone(), shared);
            Ok(())
        })
        .on_window_event(window::on_event)
        .invoke_handler(tauri::generate_handler![
            commands::get_state,
            commands::get_icon,
            commands::get_settings,
            commands::set_settings,
            commands::get_history,
            commands::clear_history,
            commands::restore_history,
            commands::inspect_folder,
            commands::inspect_program,
            commands::list_services,
            commands::find_shortcuts,
            commands::save_app,
            commands::update_app,
            commands::grant_permission,
            commands::remove_app,
            commands::open_app,
            commands::preview_cleanup,
            commands::close_now,
            commands::keep_running,
            commands::make_shortcuts,
            window::get_window,
            window::minimize_window,
            window::toggle_maximized,
            window::toggle_fullscreen,
            window::close_window,
            window::quit_app,
            update::check_update,
            update::download_update,
            update::cancel_update,
            update::install_update,
            update::update_failure,
        ])
        .build(tauri::generate_context!())
        .expect("STFD could not start")
        .run(|app, event| {
            // Closing the window does not end STFD while it follows an app.
            if let RunEvent::ExitRequested { api, code, .. } = event {
                trace!("exit requested ({code:?})");
                if code.is_none() && app.state::<Arc<Shared>>().busy() {
                    api.prevent_exit();
                }
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(a: &[&str]) -> Vec<String> {
        a.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn the_command_line_picks_how_stfd_starts() {
        assert_eq!(parse(&args(&[])), Start::Window);
        assert_eq!(parse(&args(&["--run", "abc123"])), Start::Run("abc123".into()));
        assert_eq!(parse(&args(&["--background"])), Start::Background);
        assert_eq!(parse(&args(&["--run"])), Start::Window, "no app named");
        assert_eq!(parse(&args(&["--something", "--run", "x"])), Start::Run("x".into()));
        assert_eq!(parse(&args(&["--after-update", "12"])), Start::Window);
        assert_eq!(
            parse(&args(&["--after-update", "--update-failed", "update_cancelled", ""])),
            Start::UpdateFailed("update_cancelled".into(), String::new())
        );
    }
}
