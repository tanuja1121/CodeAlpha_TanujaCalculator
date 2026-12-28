#!/usr/bin/env bash
# Build and sign an Android debug APK with the installed Android SDK tools.
# Set ANDROID_HOME or ANDROID_SDK_ROOT to your SDK directory.
set -euo pipefail
PROJECT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$SDK" ]]; then echo "Set ANDROID_HOME to your Android SDK directory"; exit 1; fi
TOOLS="${ANDROID_BUILD_TOOLS:-$SDK/build-tools/35.0.0}"
PLATFORM="$SDK/platforms/android-35/android.jar"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
mkdir -p "$BUILD/assets" "$BUILD/classes" "$BUILD/dex"
cp "$PROJECT"/{index.html,style.css,calculator.js,script.js,manifest.json,sw.js} "$BUILD/assets/"
cp -r "$PROJECT/icons" "$BUILD/assets/"
"$TOOLS/aapt2" compile --dir "$PROJECT/android/app/src/main/res" -o "$BUILD/res.zip"
"$TOOLS/aapt2" link -o "$BUILD/base.apk" --manifest "$PROJECT/android/app/src/main/AndroidManifest.xml" \
  -I "$PLATFORM" --min-sdk-version 23 --target-sdk-version 35 --version-code 1 --version-name 1.0 \
  -A "$BUILD/assets" "$BUILD/res.zip"
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -source 1.8 -target 1.8 -bootclasspath "$PLATFORM" -d "$BUILD/classes" "$PROJECT/android/app/src/main/java/com/tanuja/calculator/MainActivity.java"
else
  javac --release 8 -cp "$PLATFORM" -d "$BUILD/classes" "$PROJECT/android/app/src/main/java/com/tanuja/calculator/MainActivity.java"
fi
"$TOOLS/d8" --min-api 23 --lib "$PLATFORM" --output "$BUILD/dex" $(find "$BUILD/classes" -name '*.class')
(cd "$BUILD/dex" && zip -q "$BUILD/base.apk" classes.dex)
"$TOOLS/zipalign" -f 4 "$BUILD/base.apk" "$BUILD/aligned.apk"
KEYSTORE="${DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}"
mkdir -p "$(dirname "$KEYSTORE")"
if [[ ! -f "$KEYSTORE" ]]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias androiddebugkey \
    -dname 'CN=Android Debug,O=Android,C=US' -keyalg RSA -keysize 2048 -validity 10000
fi
OUTPUT="${1:-$PROJECT/TANUJA_Calc.apk}"
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
 --ks-key-alias androiddebugkey --out "$OUTPUT" "$BUILD/aligned.apk"
"$TOOLS/apksigner" verify --verbose "$OUTPUT"
echo "APK written to $OUTPUT"
