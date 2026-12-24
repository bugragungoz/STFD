//! Where the window opens: at the place it had last, or in the middle of the main screen when there
//! is none or its screen is gone. In physical pixels, like Windows gives them.

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Place {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

/// The size to come back to from a window that fills the screen, in logical pixels.
const USUAL: (f64, f64) = (1440.0, 880.0);
/// On a smaller screen: this part of it.
const PART: f64 = 0.85;
/// The smallest size (minWidth and minHeight in tauri.conf.json), where the screen has room for it.
const LEAST: (f64, f64) = (900.0, 600.0);
/// How much of the top of the window has to be on a screen, to be able to drag it.
const GRIP: (i32, i32) = (120, 30);

/// The usual size in the middle of `screen` (without the taskbar), which shows `scale` physical
/// pixels for a logical one.
pub fn usual(screen: Place, scale: f64) -> Place {
    let fit = |usual: f64, least: f64, whole: u32| {
        let whole = f64::from(whole);
        let part = (whole * PART).max((least * scale).min(whole));
        (usual * scale).min(part).round() as u32
    };
    let (width, height) = (
        fit(USUAL.0, LEAST.0, screen.width),
        fit(USUAL.1, LEAST.1, screen.height),
    );
    Place {
        x: screen.x + (screen.width.saturating_sub(width) / 2) as i32,
        y: screen.y + (screen.height.saturating_sub(height) / 2) as i32,
        width,
        height,
    }
}

/// The last place when its title bar can be reached on one of the screens.
pub fn still_there(last: Option<Place>, screens: &[Place]) -> Option<Place> {
    let last = last.filter(|p| p.width > 0 && p.height > 0)?;
    let overlap = |a: i32, a_len: i32, b: i32, b_len: i32| (a + a_len).min(b + b_len) - a.max(b);
    screens
        .iter()
        .any(|s| {
            overlap(last.x, last.width as i32, s.x, s.width as i32) >= GRIP.0
                && overlap(last.y, GRIP.1, s.y, s.height as i32) >= GRIP.1 - 8
        })
        .then_some(last)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(x: i32, y: i32, width: u32, height: u32) -> Place {
        Place { x, y, width, height }
    }

    #[test]
    fn the_usual_size_fits_the_screen() {
        assert_eq!(usual(at(0, 0, 2560, 1392), 1.0), at(560, 256, 1440, 880));
        // 85 % of a small screen, and of one whose taskbar is at the top.
        assert_eq!(usual(at(0, 0, 1280, 680), 1.0), at(96, 40, 1088, 600));
        assert_eq!(usual(at(0, 0, 1024, 720), 1.0), at(62, 54, 900, 612));
        assert_eq!(usual(at(0, 0, 800, 560), 1.0), at(0, 0, 800, 560));
        assert_eq!(usual(at(0, 48, 1920, 1032), 1.0), at(240, 125, 1440, 877));
        // On a screen at 150 % the same size takes more pixels.
        assert_eq!(usual(at(0, 0, 3840, 2088), 1.5), at(840, 384, 2160, 1320));
    }

    #[test]
    fn a_place_on_a_screen_that_is_gone_is_not_used() {
        let main = at(0, 0, 1920, 1032);
        let left = at(-1920, 0, 1920, 1080);
        let last = Some(at(-1500, 100, 1200, 800));
        assert_eq!(still_there(last, &[main, left]), last);
        assert_eq!(still_there(last, &[main]), None);
        // The title bar above the screen, or only a sliver at its edge.
        assert_eq!(still_there(Some(at(100, -200, 900, 600)), &[main]), None);
        assert_eq!(still_there(Some(at(1900, 100, 900, 600)), &[main]), None);
        // A window snapped to an edge hangs a few pixels over it.
        let snapped = Some(at(-8, -7, 976, 1047));
        assert_eq!(still_there(snapped, &[main]), snapped);
        assert_eq!(still_there(None, &[main]), None);
    }
}
