#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=$(printenv ANDROID_HOME || printenv ANDROID_SDK_ROOT)
bt=$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | grep -E '/[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1)
platform=$(find "$sdk/platforms" -mindepth 1 -maxdepth 1 -type d | grep -E '/android-[0-9]+$' | sort -V | tail -1)
if test -d "$sdk/build-tools/35.0.0"; then bt="$sdk/build-tools/35.0.0"; fi
if test -f "$sdk/platforms/android-35/android.jar"; then platform="$sdk/platforms/android-35"; fi
jarfile="$platform/android.jar"
echo "Building with $bt on $platform"
test -f "$jarfile"
rm -rf out dist
mkdir -p out/{tests,classes,gen,dex} dist
node tests/flow.cjs
javac -encoding UTF-8 -d out/tests src/ua/quickstart/tv/Sources.java tests/SourceTest.java
java -ea -cp out/tests ua.quickstart.tv.SourceTest
if [[ "$(printenv GITHUB_ACTIONS || true)" == true ]]; then
    # Independently check the pinned upstream manifests. These files are never bundled or run.
    python3 - "$bt/aapt" <<'PY'
import hashlib,pathlib,re,subprocess,sys
s=pathlib.Path('src/ua/quickstart/tv/Sources.java').read_text()
urls=re.findall(r'"(https://github.com/[^"]+\.apk)"',s)
digests=re.findall(r'"([a-f0-9]{64})"',s)
ids=re.findall(r'"((?:top|ru)\.[\w.]+)"',s)
assert len(urls)==len(digests)==2
assert ids==["top.rootu.lampa", "ru.yourok.torrserve", "ru.yourok.torrserve.silo", "ru.twicker.lampa"]
for i,url in enumerate(urls):
    apk=pathlib.Path('out/upstream.apk')
    try:
        subprocess.run(['curl','-fsSL','--proto','=https','--proto-redir','=https','--retry','2','--max-time','60','-o',str(apk),url],check=True)
        assert hashlib.sha256(apk.read_bytes()).hexdigest()==digests[i]
        info=subprocess.check_output([sys.argv[1],'dump','badging',str(apk)],text=True,errors='replace')
        print(info[:490], flush=True)
        assert "package: name='"+ids[i]+"'" in info
        minimum=re.search(r"(?im)^(?:min)?sdkVersion:\s*'?(\d+)",info)
        api=int(minimum[1]) if minimum else int(subprocess.check_output(['apkanalyzer','manifest','min-sdk',str(apk)]))
        print('Minimum API:', api, flush=True)
        assert api<=28
    finally:
        apk.unlink(missing_ok=True)
PY
fi
"$bt/aapt2" compile --dir res -o out/res.zip
"$bt/aapt2" link -o out/base.apk -I "$jarfile" --manifest AndroidManifest.xml -A assets --java out/gen out/res.zip
javac -encoding UTF-8 --release 8 -classpath "$jarfile" -d out/classes $(find src out/gen -name '*.java')
jar cf out/code.jar -C out/classes .
"$bt/d8" --min-api 26 --lib "$jarfile" --output out/dex out/code.jar
(cd out/dex && zip -q ../base.apk classes*.dex)
"$bt/zipalign" -f 4 out/base.apk out/aligned.apk
trap 'rm -f out/preview.p12' EXIT
pass=$(openssl rand -hex 20)
keytool -genkeypair -alias preview -keyalg RSA -keysize 2048 -validity 365 -dname 'CN=QuickStart TV Preview' -keystore out/preview.p12 -storetype PKCS12 -storepass "$pass" -noprompt
"$bt/apksigner" sign --ks out/preview.p12 --ks-pass "pass:$pass" --ks-key-alias preview --v4-signing-enabled false --out dist/QuickStart-TV.apk out/aligned.apk
"$bt/zipalign" -c 4 dist/QuickStart-TV.apk
"$bt/apksigner" verify --verbose --print-certs dist/QuickStart-TV.apk
"$bt/aapt2" dump badging dist/QuickStart-TV.apk > out/manifest.txt
head -25 out/manifest.txt
"$bt/aapt2" dump xmltree --file AndroidManifest.xml dist/QuickStart-TV.apk > out/tree.txt
grep -q 'android.intent.category.LEANBACK_LAUNCHER' out/tree.txt
grep -q 'ru.twicker.lampa' out/tree.txt
unzip -tq dist/QuickStart-TV.apk
(cd dist && sha256sum QuickStart-TV.apk | tee SHA256SUMS.txt)
