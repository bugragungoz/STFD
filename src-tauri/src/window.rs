//! The one window: made on demand and closed for real, so a closed window costs nothing. It has
//! STFD's own title bar (drawn by the page) unless the settings ask for the one of Windows, fills
//! the screen or comes back at its last place, and tells the page what state it is in.

use crate::state::{lock, Shared};
use serde::Serialize;
use std::sync::atomic::Ordering;
use std::sync::{Arc, OnceLock};
use stfd_core::model::Settings;
use stfd_core::place::{self, Place};
use tauri::window::Color;
use tauri::{
    AppHandle, Emitter, Manager, Monitor, PhysicalPosition, PhysicalSize, Theme, WebviewWindow, WebviewWindowBuilder,
    Window, WindowEvent,
};

const LABEL: &str = "main";
/// What the page listens to.
const CHANGED: &str = "window-state";

/// The window as the title bar shows it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowState {
    pub maximized: bool,
    pub fullscreen: bool,
    pub focused: bool,
}

/// What Rust needs of a theme: the color behind the page until it has drawn itself.
struct Look {
    id: String,
    dark: bool,
    bg: Color,
}

/// The themes of the page, from the same file.
fn looks() -> &'static [Look] {
    static LOOKS: OnceLock<Vec<Look>> = OnceLock::new();
    LOOKS.get_or_init(|| {
        let all: serde_json::Value =
            serde_json::from_str(include_str!("../../src/styles/themes.json")).unwrap_or_default();
        let color = |hex: &str| {
            let n = u32::from_str_radix(hex.trim_start_matches('#'), 16).ok()?;
            Some(Color((n >> 16) as u8, (n >> 8) as u8, n as u8, 255))
        };
        all.as_array()
            .into_iter()
            .flatten()
            .filter_map(|t| {
                Some(Look {
                    id: t["id"].as_str()?.to_string(),
                    dark: t["dark"].as_bool()?,
                    bg: color(t["colors"]["bg"].as_str()?)?,
                })
            })
            .collect()
    })
}

/// The look of a theme; the first one for an unknown id, like the page.
fn look(id: &str) -> Option<&'static Look> {
    looks().iter().find(|l| l.id == id).or_else(|| looks().first())
}

fn main_window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(LABEL)
}

/// Shows the window in front of the others, making it if it is not there.
pub fn show(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    let shared = app.state::<Arc<Shared>>();
    match build(app, &shared) {
        Ok(()) => shared.window_open.store(true, Ordering::SeqCst),
        Err(e) => trace!("the window could not be made: {e}"),
    }
}

fn area(monitor: &Monitor) -> Place {
    let area = monitor.work_area();
    Place {
        x: area.position.x,
        y: area.position.y,
        width: area.size.width,
        height: area.size.height,
    }
}

fn build(app: &AppHandle, shared: &Shared) -> tauri::Result<()> {
    let settings = shared.settings();
    let Some(config) = app.config().app.windows.iter().find(|w| w.label == LABEL) else {
        return Ok(());
    };
    // The page reads the settings before it draws, so the first frame has the right theme.
    let early = serde_json::to_string(&settings).unwrap_or_else(|_| "null".into());
    let mut builder = WebviewWindowBuilder::from_config(app, config)?
        .decorations(!settings.own_title_bar)
        .initialization_script(format!("window.__stfdSettings = {early};"));
    if let Some(look) = look(&settings.theme) {
        builder = builder.background_color(look.bg);
    }
    let window = builder.build()?;
    put_in_place(&window, shared, &settings);
    apply_look(&window, &settings);
    window.show()?;
    let _ = window.set_focus();
    Ok(())
}

fn put_in_place(window: &WebviewWindow, shared: &Shared, settings: &Settings) {
    let screens: Vec<Place> = window
        .available_monitors()
        .unwrap_or_default()
        .iter()
        .map(area)
        .collect();
    let main = window.primary_monitor().ok().flatten();
    let wanted = place::still_there(shared.store.window(), &screens)
        .or_else(|| main.map(|m| place::usual(area(&m), m.scale_factor())));
    if let Some(p) = wanted {
        *lock(&shared.window_place) = Some(p);
        // Twice: on a screen with another scale Windows changes the size with the move.
        for _ in 0..2 {
            let _ = window.set_position(PhysicalPosition::new(p.x, p.y));
            let _ = window.set_size(PhysicalSize::new(p.width, p.height));
        }
    }
    if settings.start_maximized {
        let _ = window.maximize();
    }
}

fn apply_look(window: &WebviewWindow, settings: &Settings) {
    if let Some(look) = look(&settings.theme) {
        let _ = window.set_background_color(Some(look.bg));
        // For what Windows draws: its own title bar and the file dialogs.
        let _ = window.set_theme(Some(if look.dark { Theme::Dark } else { Theme::Light }));
    }
    let _ = window.set_zoom(f64::from(settings.scale) / 100.0);
}

/// Brings an open window in step with changed settings.
pub fn settings_changed(app: &AppHandle, old: &Settings, new: &Settings) {
    let Some(window) = main_window(app) else { return };
    if old.theme != new.theme || old.scale != new.scale {
        apply_look(&window, new);
    }
    if old.own_title_bar != new.own_title_bar {
        let _ = window.set_decorations(!new.own_title_bar);
    }
}

fn state_of(window: &WebviewWindow) -> WindowState {
    WindowState {
        maximized: window.is_maximized().unwrap_or(false),
        fullscreen: window.is_fullscreen().unwrap_or(false),
        focused: window.is_focused().unwrap_or(true),
    }
}

/// Windows tells the page when the window changes, and STFD remembers its size and place.
pub fn on_event(window: &Window, event: &WindowEvent) {
    if window.label() != LABEL {
        return;
    }
    let shared = window.state::<Arc<Shared>>();
    match event {
        WindowEvent::Moved(_) | WindowEvent::Resized(_) | WindowEvent::Focused(_) => {
            let Some(view) = main_window(window.app_handle()) else {
                return;
            };
            let mut state = state_of(&view);
            if let WindowEvent::Focused(focused) = event {
                state.focused = *focused;
            }
            if !state.maximized && !state.fullscreen && !view.is_minimized().unwrap_or(true) {
                if let (Ok(at), Ok(size)) = (view.outer_position(), view.inner_size()) {
                    *lock(&shared.window_place) = Some(Place {
                        x: at.x,
                        y: at.y,
                        width: size.width,
                        height: size.height,
                    });
                }
            }
            let mut told = lock(&shared.window_state);
            if *told != Some(state) {
                *told = Some(state);
                let _ = view.emit(CHANGED, state);
            }
        }
        WindowEvent::CloseRequested { .. } => remember(&shared),
        WindowEvent::Destroyed => {
            *lock(&shared.window_state) = None;
            shared.window_open.store(false, Ordering::SeqCst);
        }
        _ => {}
    }
}

/// Keeps the size and place for the next start.
pub fn remember(shared: &Shared) {
    if let Some(place) = *lock(&shared.window_place) {
        let _ = shared.store.save_window(&place);
    }
}

/// Ends STFD, with or without its window.
pub fn quit(app: &AppHandle) {
    remember(&app.state::<Arc<Shared>>());
    app.exit(0);
}

/// The only way into and out of full screen. A window without the frame of Windows that goes there
/// from maximized keeps the height of the maximized one, with a black strip where the taskbar was:
/// so it stops being maximized first, and on the way back is maximized last.
fn set_fullscreen(window: &WebviewWindow, shared: &Shared, on: bool) {
    if on {
        let maximized = window.is_maximized().unwrap_or(false);
        shared.maximized_before.store(maximized, Ordering::SeqCst);
        if maximized {
            let _ = window.unmaximize();
        }
        let _ = window.set_fullscreen(true);
    } else {
        let _ = window.set_fullscreen(false);
        if shared.maximized_before.swap(false, Ordering::SeqCst) {
            let _ = window.maximize();
        }
    }
}

#[tauri::command]
pub fn get_window(window: WebviewWindow) -> WindowState {
    state_of(&window)
}

#[tauri::command]
pub fn minimize_window(window: WebviewWindow) {
    let _ = window.minimize();
}

/// The middle button and a double click on the title bar: out of full screen, else maximized or back.
#[tauri::command]
pub fn toggle_maximized(app: AppHandle, window: WebviewWindow) {
    if window.is_fullscreen().unwrap_or(false) {
        set_fullscreen(&window, &app.state::<Arc<Shared>>(), false);
    } else if window.is_maximized().unwrap_or(false) {
        let _ = window.unmaximize();
    } else {
        let _ = window.maximize();
    }
}

#[tauri::command]
pub fn toggle_fullscreen(app: AppHandle, window: WebviewWindow) {
    let on = !window.is_fullscreen().unwrap_or(false);
    set_fullscreen(&window, &app.state::<Arc<Shared>>(), on);
}

#[tauri::command]
pub fn close_window(window: WebviewWindow) {
    let _ = window.close();
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    quit(&app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_theme_has_a_color_for_the_first_frame() {
        assert_eq!(looks().len(), 33);
        let bugra = look("bugra").unwrap();
        assert!(bugra.dark);
        assert_eq!(bugra.bg, Color(0x13, 0x11, 0x10, 255));
        assert!(!look("bugra-light").unwrap().dark);
        // An unknown theme gets the first one, as in the page.
        assert_eq!(look("no-such-theme").unwrap().id, "bugra");
    }
}
