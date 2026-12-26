// What the AppImage needs beyond the plain Linux program. Outside an AppImage ($APPDIR unset) nothing here does anything.
use std::path::{Path, PathBuf};
use std::{env, fs};

fn app_dir() -> Option<PathBuf> {
  env::var_os("APPDIR").map(PathBuf::from).filter(|d| d.join("usr/share/sueca/fonts").is_dir())
}

/// Makes the fonts inside the AppImage known to the app, beside the computer's own. They are copied to the app's data
/// folder, because the AppImage is opened at another path each time. Call it before anything else starts.
pub fn use_own_fonts() {
  let Some(dir) = app_dir() else { return };
  let data = env::var_os("XDG_DATA_HOME").map(PathBuf::from).filter(|p| p.is_absolute())
    .or_else(|| env::var_os("HOME").map(|h| Path::new(&h).join(".local/share")));
  let Some(data) = data.map(|d| d.join("io.github.rhianor1975.sueca")) else { return };
  // Without the fonts the app still runs, with the computer's own.
  if let Ok(conf) = install(&dir.join("usr/share/sueca/fonts"), &data) {
    // SAFETY: first thing in main, before any other thread exists.
    unsafe { env::set_var("FONTCONFIG_FILE", conf) };
  }
}

fn install(from: &Path, data: &Path) -> std::io::Result<PathBuf> {
  let fonts = data.join("fonts");
  fs::create_dir_all(&fonts)?;
  for file in fs::read_dir(from)? {
    let file = file?;
    let to = fonts.join(file.file_name());
    if fs::metadata(&to).map(|m| m.len()).ok() != Some(fs::metadata(file.path())?.len()) { fs::copy(file.path(), &to)?; }
  }
  let xml = |p: &str| p.replace('&', "&amp;").replace('<', "&lt;");
  let system = env::var("FONTCONFIG_FILE").unwrap_or_else(|_| "/etc/fonts/fonts.conf".into());
  let conf = data.join("fonts.conf");
  // The page asks for Mac fonts first, and Linux's web view stops at the first name it does not know, so each gets a stand-in.
  let aliases: String = [("Avenir Next", "Noto Sans"), ("Georgia", "Linux Libertine O")]
    .map(|(asked, ours)| format!("  <match target=\"pattern\"><test name=\"family\"><string>{asked}</string></test><edit name=\"family\" mode=\"assign\" binding=\"same\"><string>{ours}</string></edit></match>\n"))
    .concat();
  fs::write(&conf, format!(
    "<?xml version=\"1.0\"?>\n<!DOCTYPE fontconfig SYSTEM \"urn:fontconfig:fonts.dtd\">\n<fontconfig>\n  <include ignore_missing=\"yes\">{}</include>\n  <dir>{}</dir>\n{}</fontconfig>\n",
    xml(&system), xml(&fonts.to_string_lossy()), aliases))?;
  Ok(conf)
}
