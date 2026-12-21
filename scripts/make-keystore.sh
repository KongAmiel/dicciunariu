#!/usr/bin/env bash
# Create the upload keystore for Google Play, once. Keep the file and the
# password safe: without them you cannot update the app on Play.
#
#   ./scripts/make-keystore.sh
#
# It writes android/keystore/dicciunariu-upload.jks and android/keystore.properties.
set -euo pipefail
cd "$(dirname "$0")/.."

JAVA="$PWD/toolchain/jdk/bin/keytool"
KS="android/keystore/dicciunariu-upload.jks"
PROPS="android/keystore.properties"

if [ -f "$KS" ]; then
  echo "Keystore already exists: $KS"
  exit 1
fi

PASS="${KEYSTORE_PASSWORD:-}"
if [ -z "$PASS" ]; then
  PASS="$(head -c 18 /dev/urandom | base64 | tr -d '/+=' | head -c 24)"
fi

mkdir -p android/keystore
"$JAVA" -genkeypair -v \
  -keystore "$KS" -storetype JKS \
  -alias dicciunariu -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Ukluban, OU=Dicciunariu, O=Ukluban, L=Angeles City, ST=Pampanga, C=PH"

cat > "$PROPS" <<EOF
storeFile=keystore/dicciunariu-upload.jks
storePassword=$PASS
keyAlias=dicciunariu
keyPassword=$PASS
EOF

echo "Keystore: $KS"
echo "Password file: $PROPS"
echo "Keep both files safe and keep a backup of the password."
