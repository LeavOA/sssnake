#!/usr/bin/env bash
# Requires JDK 17+, zip, Android SDK platform 35 and build-tools 35.0.0.
set -euo pipefail
cd "$(dirname "$0")"
bash tools/check-voices.sh
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
tools=${BUILD_TOOLS:-$sdk/build-tools/35.0.0}
platform=${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out/classes" "$out/dex"
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml -A web -o "$out/game.apk" "$out/res.zip"
java com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options -bootclasspath "$tools/core-lambda-stubs.jar:$platform" -d "$out/classes" android/MainActivity.java
"$tools/d8" --lib "$platform" --min-api 23 --output "$out/dex" "$out"/classes/games/sssnake/adventure/*.class
mkdir "$out/dex/assets"
cp LICENSE "$out/dex/assets/LICENSE"
(cd "$out/dex" && zip -q -0 ../game.apk classes.dex && zip -q ../game.apk assets/LICENSE)
"$tools/zipalign" -f 4 "$out/game.apk" "$out/aligned.apk"
case ${1:-} in
  --release)
    keystore=${SSSNAKE_KEYSTORE:?Provide the release keystore path}
    : "${SSSNAKE_STORE_PASSWORD:?Provide the release keystore password}"
    password=env:SSSNAKE_STORE_PASSWORD
    ;;
  '')
    store=${XDG_DATA_HOME:-$HOME/.local/share}/sssnake
    mkdir -p "$store"
    keystore="$store/debug.jks"
    if [[ ! -f "$keystore" ]]; then
      keytool -genkeypair -keystore "$keystore" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug,O=Android,C=US'
    fi
    password=pass:android
    ;;
  *) echo 'Usage: ./build.sh [--release]' >&2; exit 2 ;;
esac
"$tools/apksigner" sign --ks "$keystore" --ks-pass "$password" --out Sssnake.apk "$out/aligned.apk"
"$tools/zipalign" -c 4 Sssnake.apk
"$tools/apksigner" verify --verbose Sssnake.apk
