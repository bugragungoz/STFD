//! Around one STFD handing over to another: whether the one that runs still answers, and waiting
//! for one to end.

use super::wide;
use std::time::Duration;
use windows::core::PCWSTR;
use windows::Win32::Foundation::{CloseHandle, LPARAM, WPARAM};
use windows::Win32::System::Threading::{OpenProcess, WaitForSingleObject, PROCESS_SYNCHRONIZE};
use windows::Win32::UI::WindowsAndMessaging::{
    FindWindowW, MessageBoxW, SendMessageTimeoutW, MB_ICONWARNING, MB_OK, MB_SETFOREGROUND, SMTO_ABORTIFHUNG, WM_NULL,
};

/// True when an STFD runs and does not answer. `identifier` is the app's; the window is the one
/// that tauri-plugin-single-instance hands a second start over to.
pub fn hangs(identifier: &str, patience: Duration) -> bool {
    let class = wide(&format!("{identifier}-sic"));
    let name = wide(&format!("{identifier}-siw"));
    unsafe {
        let Ok(window) = FindWindowW(PCWSTR(class.as_ptr()), PCWSTR(name.as_ptr())) else {
            return false;
        };
        SendMessageTimeoutW(
            window,
            WM_NULL,
            WPARAM(0),
            LPARAM(0),
            SMTO_ABORTIFHUNG,
            patience.as_millis() as u32,
            None,
        )
        .0 == 0
    }
}

/// A message of its own, for when there is no window of STFD to say it in.
pub fn say(title: &str, text: &str) {
    let (title, text) = (wide(title), wide(text));
    unsafe {
        MessageBoxW(
            None,
            PCWSTR(text.as_ptr()),
            PCWSTR(title.as_ptr()),
            MB_OK | MB_ICONWARNING | MB_SETFOREGROUND,
        );
    }
}

/// Waits until a process has ended; true when it has (or was not there).
pub fn wait_for_end(pid: u32, patience: Duration) -> bool {
    unsafe {
        let Ok(process) = OpenProcess(PROCESS_SYNCHRONIZE, false, pid) else {
            return true;
        };
        let ended = WaitForSingleObject(process, patience.as_millis() as u32).0 == 0;
        let _ = CloseHandle(process);
        ended
    }
}
