# The Windows installer is built on Linux: MinGW links the program and NSIS (3.09 or newer) packs it.
FROM ubuntu:24.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    build-essential ca-certificates file git gcc-mingw-w64-x86-64 g++-mingw-w64-x86-64 nsis \
 && rm -rf /var/lib/apt/lists/*
