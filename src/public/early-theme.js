// Before the first frame: the theme of the saved settings, which the app puts on the window
// (src-tauri/src/window.rs). A plain script in the head, because the page's own code runs later.
document.documentElement.dataset.theme = (window.__stfdSettings && window.__stfdSettings.theme) || 'bugra';
