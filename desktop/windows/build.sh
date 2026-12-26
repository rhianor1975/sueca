#!/usr/bin/env bash
# Makes the Windows installer on a PC with Linux: one .exe for 64-bit Windows 10 and 11. Needs Docker, Node, and Rust with
# its Windows part (rustup target add x86_64-pc-windows-gnu); everything else stays in the container. The result is in
# desktop/src-tauri/target/windows/x86_64-pc-windows-gnu/release/bundle/nsis/.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ "$(uname -sm)" = "Linux x86_64" ] || { echo "The Windows installer is built on a 64-bit PC with Linux." >&2; exit 1; }
[ -d desktop/node_modules ] || npm --prefix desktop ci
target=x86_64-pc-windows-gnu
rustup target list --installed | grep -qx "$target" || rustup target add "$target"
node_dir=$(dirname "$(dirname "$(node -p process.execPath)")")
cargo_home=${CARGO_HOME:-$HOME/.cargo} rustup_home=${RUSTUP_HOME:-$HOME/.rustup}
home=desktop/src-tauri/target/windows/home # the packing tools are kept here between builds
mkdir -p "$home"
docker build -q -t sueca-windows - < desktop/windows/Dockerfile
docker run --rm --init ${DOCKER_LIMITS:-} --user "$(id -u):$(id -g)" \
  -v "$PWD:/src" -w /src -v "$node_dir:/opt/node:ro" -v "$cargo_home:/opt/cargo" -v "$rustup_home:/opt/rustup:ro" \
  -e HOME="/src/$home" -e CARGO_HOME=/opt/cargo -e RUSTUP_HOME=/opt/rustup -e CARGO_TARGET_DIR=/src/desktop/src-tauri/target/windows \
  -e PATH=/opt/cargo/bin:/opt/node/bin:/usr/local/bin:/usr/bin:/bin \
  sueca-windows sh -c "cd desktop && npx tauri build --target $target --bundles nsis --config windows/tauri.json"
ls -lh "desktop/src-tauri/target/windows/$target/release/bundle/nsis/"*.exe
