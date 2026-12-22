#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, RunEvent, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

struct AppState {
    stay_awake: AtomicBool,
    is_quitting: AtomicBool,
}

#[cfg(target_os = "windows")]
mod win_power {
    const ES_CONTINUOUS: u32 = 0x8000_0000;
    const ES_SYSTEM_REQUIRED: u32 = 0x0000_0001;

    #[link(name = "kernel32")]
    extern "system" {
        fn SetThreadExecutionState(es_flags: u32) -> u32;
    }

    pub fn set_stay_awake(enabled: bool) {
        let flags = if enabled {
            ES_CONTINUOUS | ES_SYSTEM_REQUIRED
        } else {
            ES_CONTINUOUS
        };
        unsafe {
            SetThreadExecutionState(flags);
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod win_power {
    pub fn set_stay_awake(_enabled: bool) {}
}

fn show_main_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_skip_taskbar(false);
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

fn hide_main_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
        let _ = win.set_skip_taskbar(true);
    }
}

fn main() {
    let start_hidden = std::env::args().any(|arg| arg == "--hidden");

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .manage(AppState {
            stay_awake: AtomicBool::new(true),
            is_quitting: AtomicBool::new(false),
        })
        .setup(move |app| {
            win_power::set_stay_awake(true);

            let autostart_enabled = app.autolaunch().is_enabled().unwrap_or(false);

            let open_item =
                MenuItem::with_id(app, "open", "Open RingDesk", true, None::<&str>)?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let awake_item = CheckMenuItem::with_id(
                app,
                "awake",
                "Stay Awake (Idle): ON",
                true,
                true,
                None::<&str>,
            )?;
            let autostart_item = CheckMenuItem::with_id(
                app,
                "autostart",
                if autostart_enabled {
                    "Start with Windows (Hidden): ON"
                } else {
                    "Start with Windows (Hidden): OFF"
                },
                true,
                autostart_enabled,
                None::<&str>,
            )?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let quit_item =
                MenuItem::with_id(app, "quit", "Quit RingDesk Completely", true, None::<&str>)?;

            let menu = Menu::with_items(
                app,
                &[
                    &open_item,
                    &sep1,
                    &awake_item,
                    &autostart_item,
                    &sep2,
                    &quit_item,
                ],
            )?;

            let awake_item_handle = awake_item.clone();
            let autostart_item_handle = autostart_item.clone();

            let mut tray_builder = TrayIconBuilder::with_id("main-tray")
                .tooltip("RingDesk — Running in Background (Stay Awake ON)")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "open" => {
                        show_main_window(app);
                    }
                    "awake" => {
                        let state = app.state::<AppState>();
                        let prev = state.stay_awake.load(Ordering::SeqCst);
                        let next = !prev;
                        state.stay_awake.store(next, Ordering::SeqCst);
                        win_power::set_stay_awake(next);
                        let _ = awake_item_handle.set_checked(next);
                        let _ = awake_item_handle.set_text(if next {
                            "Stay Awake (Idle): ON"
                        } else {
                            "Stay Awake (Idle): OFF"
                        });
                        if let Some(tray) = app.tray_by_id("main-tray") {
                            let _ = tray.set_tooltip(Some(if next {
                                "RingDesk — Running in Background (Stay Awake ON)"
                            } else {
                                "RingDesk — Running in Background (Sleep Allowed)"
                            }));
                        }
                    }
                    "autostart" => {
                        let al = app.autolaunch();
                        let current = al.is_enabled().unwrap_or(false);
                        let res = if current { al.disable() } else { al.enable() };
                        if res.is_ok() {
                            let next = !current;
                            let _ = autostart_item_handle.set_checked(next);
                            let _ = autostart_item_handle.set_text(if next {
                                "Start with Windows (Hidden): ON"
                            } else {
                                "Start with Windows (Hidden): OFF"
                            });
                        }
                    }
                    "quit" => {
                        let state = app.state::<AppState>();
                        state.is_quitting.store(true, Ordering::SeqCst);
                        win_power::set_stay_awake(false);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(win) = app.get_webview_window("main") {
                            if win.is_visible().unwrap_or(false) {
                                hide_main_window(app);
                            } else {
                                show_main_window(app);
                            }
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon().cloned() {
                tray_builder = tray_builder.icon(icon);
            }

            // Store TrayIcon in app state so it is never dropped while running in background
            let tray = tray_builder.build(app)?;
            app.manage(tray);

            if start_hidden {
                hide_main_window(app.handle());
            } else {
                show_main_window(app.handle());
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            // WhatsApp/Edge background behavior: closing hides to System Tray (no taskbar icon)
            if let WindowEvent::CloseRequested { api, .. } = event {
                let state = window.app_handle().state::<AppState>();
                if !state.is_quitting.load(Ordering::SeqCst) {
                    api.prevent_close();
                    hide_main_window(window.app_handle());
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building RingDesk");

    app.run(|app_handle, event| {
        if let RunEvent::ExitRequested { api, .. } = event {
            let state = app_handle.state::<AppState>();
            if !state.is_quitting.load(Ordering::SeqCst) {
                api.prevent_exit();
            }
        }
    });
}
