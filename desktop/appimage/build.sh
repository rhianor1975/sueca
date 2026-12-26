#!/usr/bin/env bash
# Makes the AppImage: one file that runs on most 64-bit PC distros. Needs Docker, and Rust and Node on this computer;
# everything else stays in the container. The result is in desktop/src-tauri/target/appimage/release/bundle/appimage/.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ "$(uname -sm)" = "Linux x86_64" ] || { echo "The AppImage is built on a 64-bit PC with Linux." >&2; exit 1; }
[ -d desktop/node_modules ] || npm --prefix desktop ci
node_dir=$(dirname "$(dirname "$(node -p process.execPath)")")
cargo_home=${CARGO_HOME:-$HOME/.cargo} rustup_home=${RUSTUP_HOME:-$HOME/.rustup}
home=desktop/src-tauri/target/appimage/home # the packing tools are kept here between builds
mkdir -p "$home"
docker build -q -t sueca-appimage - < desktop/appimage/Dockerfile
docker run --rm --init ${DOCKER_LIMITS:-} --user "$(id -u):$(id -g)" \
  -v "$PWD:/src" -w /src -v "$node_dir:/opt/node:ro" -v "$cargo_home:/opt/cargo" -v "$rustup_home:/opt/rustup:ro" \
  -e HOME="/src/$home" -e CARGO_HOME=/opt/cargo -e RUSTUP_HOME=/opt/rustup -e CARGO_TARGET_DIR=/src/desktop/src-tauri/target/appimage \
  -e PATH=/opt/cargo/bin:/opt/node/bin:/usr/local/bin:/usr/bin:/bin -e APPIMAGE_EXTRACT_AND_RUN=1 -e NO_STRIP=1 \
  sueca-appimage sh -c "cd desktop && npx tauri build --bundles appimage --config appimage/tauri.json"
ls -lh desktop/src-tauri/target/appimage/release/bundle/appimage/*.AppImage
