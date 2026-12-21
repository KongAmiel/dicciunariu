#!/usr/bin/env bash
# Build the Android app (offline web bundle inside the APK).
#
#   ./scripts/build-android.sh debug    -> android-build/Dicciunariu-debug.apk
#   ./scripts/build-android.sh release  -> android-build/Dicciunariu-release.aab
#
# The toolchain (JDK 17 + Android SDK) lives in ./toolchain and is not in git.
# Release needs android/keystore.properties (see scripts/make-keystore.sh).
set -euo pipefail
cd "$(dirname "$0")/.."

ROOT="$PWD"
export JAVA_HOME="$ROOT/toolchain/jdk"
export ANDROID_HOME="$ROOT/toolchain/sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

MODE="${1:-debug}"

# 1. Web build with base "/" (the same output Vercel uses).
npm run build:vercel

# 2. Copy the web build into the Android project.
npx cap sync android

# 3. Compile.
cd android
chmod +x gradlew
if [ "$MODE" = "release" ]; then
  ./gradlew --no-daemon bundleRelease
else
  ./gradlew --no-daemon assembleDebug
fi

mkdir -p "$ROOT/android-build"
if [ "$MODE" = "release" ]; then
  cp app/build/outputs/bundle/release/app-release.aab "$ROOT/android-build/Dicciunariu-release.aab"
  echo "AAB: $ROOT/android-build/Dicciunariu-release.aab"
else
  cp app/build/outputs/apk/debug/app-debug.apk "$ROOT/android-build/Dicciunariu-debug.apk"
  echo "APK: $ROOT/android-build/Dicciunariu-debug.apk"
fi
