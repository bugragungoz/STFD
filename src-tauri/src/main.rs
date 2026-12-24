// No console window behind the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    // The elevated step: STFD run as administrator to change service permissions, then exit.
    #[cfg(windows)]
    if args.first().map(String::as_str) == Some("--elevated") {
        std::process::exit(stfd_core::windows::elevated::main(&args[1..]));
    }
    #[cfg(windows)]
    {
        use std::time::Duration;
        use stfd_core::update;
        use stfd_core::windows::instance;
        match args.first().map(String::as_str) {
            // A copy of STFD, run by the one that ends for an update: installs it and starts it.
            Some(update::APPLY) => {
                let ended = |pid| instance::wait_for_end(pid, Duration::from_secs(60));
                std::process::exit(i32::from(update::apply(&args[1..], ended).is_err()));
            }
            // The old version may be about to end; without waiting this would hand over to it.
            Some(update::AFTER) => {
                if let Some(pid) = args.get(1).and_then(|p| p.parse().ok()) {
                    instance::wait_for_end(pid, Duration::from_secs(60));
                }
            }
            _ => {}
        }
        if stfd_lib::another_hangs() {
            std::process::exit(1);
        }
    }
    stfd_lib::run(args);
}
