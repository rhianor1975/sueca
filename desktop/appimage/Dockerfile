# The AppImage is built on this older system on purpose: a program needs a system library at least as new as the one it
# was built with, so building here lets it run on most distros from 2022 on.
FROM ubuntu:22.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    build-essential ca-certificates curl file git libgtk-3-dev librsvg2-dev libssl-dev libwebkit2gtk-4.1-dev \
    libayatana-appindicator3-dev patchelf pkg-config wget xdg-utils fonts-noto-core \
    fonts-linuxlibertine gstreamer1.0-plugins-base gstreamer1.0-plugins-good gstreamer1.0-pulseaudio \
 && rm -rf /var/lib/apt/lists/*
