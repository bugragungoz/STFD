/**
 * The backend: the Rust commands inside the app, or a simulated Windows when the page runs in a
 * plain browser (`npm run dev:web`, the UI tests and the screenshots).
 */
import type { App, Draft, FolderInfo, FoundShortcut, HistoryEntry, Plan, ProgramInfo, RemoveOutcome, SaveOutcome, ServiceChoice, Settings, Snapshot, UpdateCheck, WindowState } from './types';
import { call } from './invoke';
import { mockApi } from './mock';

export interface Api {
  readonly simulated: boolean;
  getState(): Promise<Snapshot>;
  getIcon(path: string): Promise<string | null>;
  getSettings(): Promise<Settings>;
  setSettings(settings: Settings): Promise<Settings>;
  getHistory(): Promise<HistoryEntry[]>;
  clearHistory(): Promise<void>;
  /** Brings back what clearHistory took away. */
  restoreHistory(): Promise<void>;
  inspectFolder(folder: string): Promise<FolderInfo>;
  inspectProgram(path: string): Promise<ProgramInfo>;
  listServices(folders: string[], program: string): Promise<ServiceChoice>;
  findShortcuts(program: string): Promise<FoundShortcut[]>;
  saveApp(draft: Draft): Promise<SaveOutcome>;
  updateApp(app: App): Promise<App>;
  grantPermission(id: string): Promise<SaveOutcome>;
  removeApp(id: string): Promise<RemoveOutcome>;
  openApp(id: string): Promise<void>;
  previewCleanup(id: string): Promise<Plan>;
  /** null when the app was waiting and closes on the next step. */
  closeNow(id: string): Promise<HistoryEntry | null>;
  keepRunning(id: string): Promise<void>;
  makeShortcuts(id: string, desktop: boolean, startMenu: boolean): Promise<App>;
  /** A folder the person picks; null when they cancel. */
  pickFolder(title: string, start?: string): Promise<string | null>;
  pickProgram(title: string, start?: string): Promise<string | null>;
  openUrl(url: string): Promise<void>;
  reveal(path: string): Promise<void>;

  getWindow(): Promise<WindowState>;
  onWindow(changed: (state: WindowState) => void): void;
  /** Moves the window with the mouse button that is down. */
  dragWindow(): Promise<void>;
  minimizeWindow(): Promise<void>;
  toggleMaximized(): Promise<void>;
  toggleFullscreen(): Promise<void>;
  closeWindow(): Promise<void>;
  quit(): Promise<void>;

  /** Asks GitHub for the newest version; `fresh` even when it was asked a moment ago. */
  checkUpdate(fresh: boolean): Promise<UpdateCheck>;
  /** False when it was cancelled. */
  downloadUpdate(): Promise<boolean>;
  onUpdateProgress(got: (bytes: number) => void): void;
  cancelUpdate(): Promise<void>;
  /** Ends STFD, which comes back as the new version. */
  installUpdate(): Promise<void>;
  /** Why the update before this start did not happen; told once. */
  updateFailure(): Promise<{ code: string; detail: string } | null>;
}

/** Hears an event of the Rust side for as long as the window is open. */
function listen<T>(event: string, heard: (payload: T) => void): void {
  void import('@tauri-apps/api/event').then((m) => m.listen<T>(event, (e) => heard(e.payload)));
}

const tauriApi: Api = {
  simulated: false,
  getState: () => call('get_state'),
  getIcon: (path) => call('get_icon', { path }),
  getSettings: () => call('get_settings'),
  setSettings: (settings) => call('set_settings', { settings }),
  getHistory: () => call('get_history'),
  clearHistory: () => call('clear_history'),
  restoreHistory: () => call('restore_history'),
  inspectFolder: (folder) => call('inspect_folder', { folder }),
  inspectProgram: (path) => call('inspect_program', { path }),
  listServices: (folders, program) => call('list_services', { folders, program }),
  findShortcuts: (program) => call('find_shortcuts', { program }),
  saveApp: (draft) => call('save_app', { draft }),
  updateApp: (app) => call('update_app', { app }),
  grantPermission: (id) => call('grant_permission', { id }),
  removeApp: (id) => call('remove_app', { id }),
  openApp: (id) => call('open_app', { id }),
  previewCleanup: (id) => call('preview_cleanup', { id }),
  closeNow: (id) => call('close_now', { id }),
  keepRunning: (id) => call('keep_running', { id }),
  makeShortcuts: (id, desktop, startMenu) => call('make_shortcuts', { id, desktop, startMenu }),
  async pickFolder(title, start) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const picked = await open({ directory: true, multiple: false, title, defaultPath: start });
    return typeof picked === 'string' ? picked : null;
  },
  async pickProgram(title, start) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const picked = await open({ directory: false, multiple: false, title, defaultPath: start, filters: [{ name: 'Programs', extensions: ['exe'] }] });
    return typeof picked === 'string' ? picked : null;
  },
  async openUrl(url) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  },
  async reveal(path) {
    const { revealItemInDir } = await import('@tauri-apps/plugin-opener');
    await revealItemInDir(path);
  },
  getWindow: () => call('get_window'),
  onWindow: (changed) => listen('window-state', changed),
  async dragWindow() {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().startDragging();
  },
  minimizeWindow: () => call('minimize_window'),
  toggleMaximized: () => call('toggle_maximized'),
  toggleFullscreen: () => call('toggle_fullscreen'),
  closeWindow: () => call('close_window'),
  quit: () => call('quit_app'),
  checkUpdate: (fresh) => call('check_update', { fresh }),
  downloadUpdate: () => call('download_update'),
  onUpdateProgress: (got) => listen('update-progress', got),
  cancelUpdate: () => call('cancel_update'),
  installUpdate: () => call('install_update'),
  updateFailure: () => call('update_failure'),
};

export const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
export const api: Api = inTauri ? tauriApi : mockApi;
