// The window around the game. The page is the same as in a browser, so there is nothing else here.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")] // no black console window on Windows

#[cfg(target_os = "linux")]
mod appimage;

fn main() {
  #[cfg(target_os = "linux")]
  appimage::use_own_fonts();
  tauri::Builder::default()
    .run(tauri::generate_context!())
    .expect("error while running Sueca");
}
