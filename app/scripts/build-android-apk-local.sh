#!/usr/bin/env bash
# Rebuilds the Android APK with the current frontend.
# The Tauri CLI cannot run on this machine (symlink privilege), so the Rust
# library is built with cargo, stripped, copied into jniLibs, then Gradle
# assembles the arm64 debug APK.
set -euo pipefail

export JAVA_HOME=/c/Users/kushk/andtools/jdk-21.0.13.1+2
export ANDROID_HOME=/c/Users/kushk/andtools/sdk
export NDK_HOME="$ANDROID_HOME/ndk/26.1.10909125"
TOOLCHAIN="$NDK_HOME/toolchains/llvm/prebuilt/windows-x86_64/bin"
export CC_aarch64_linux_android="$TOOLCHAIN/aarch64-linux-android21-clang.cmd"
export AR_aarch64_linux_android="$TOOLCHAIN/llvm-ar.exe"
export CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$TOOLCHAIN/aarch64-linux-android21-clang.cmd"
export PATH="$JAVA_HOME/bin:$TOOLCHAIN:/c/Users/kushk/.cargo/bin:$PATH"

cd "$(dirname "$0")/.."

echo "== frontend build =="
npm run build

echo "== rust build (aarch64-linux-android, release) =="
cargo build --release --target aarch64-linux-android --manifest-path src-tauri/Cargo.toml

SO="src-tauri/target/aarch64-linux-android/release/libapp_lib.so"
strip_bin="$TOOLCHAIN/llvm-strip.exe"
echo "== strip + install lib =="
cp "$SO" "$SO.unstripped"
"$strip_bin" -s "$SO"
mkdir -p src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a
cp "$SO" src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a/libapp_lib.so
ls -lh src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a/libapp_lib.so

echo "== gradle assembleArm64Release =="
cd src-tauri/gen/android
./gradlew assembleArm64Release --console=plain

APK="app/build/outputs/apk/arm64/release/app-arm64-release.apk"
ls -lh "$APK"
echo "APK_PATH=$APK"
