#!/usr/bin/env bash
# Runs the in-app self test inside a real Android WebView (used by CI on an emulator).
set -u
API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
echo "API level $API"
OUT="${GITHUB_WORKSPACE:-$PWD}"
echo "pwd=$PWD out=$OUT"
adb install -r wafir.apk
adb shell svc power stayon true
adb shell input keyevent 224
adb shell wm dismiss-keyguard
adb shell input keyevent 82
adb logcat -c
# turn on the price reader and show the fake store screen so it can read it
adb shell settings put secure enabled_accessibility_services sa.wafir.app/sa.wafir.app.PriceReaderService
adb shell settings put secure accessibility_enabled 1
sleep 4
adb shell am start -W -n sa.wafir.app/.TestStoreActivity
sleep 8
adb shell input swipe 500 1200 500 900
sleep 4
adb shell am force-stop sa.wafir.app
sleep 2
adb shell settings put secure enabled_accessibility_services sa.wafir.app/sa.wafir.app.PriceReaderService
adb shell settings put secure accessibility_enabled 1
sleep 2
adb shell am start -W -n sa.wafir.app/.MainActivity --ez selftest true
for i in $(seq 1 150); do
  adb logcat -d -s WAFIR:I | echo "--- main thread dump"
adb root >/dev/null 2>&1; sleep 3
PID=$(adb shell pidof sa.wafir.app | tr -d '\r')
echo "pid=$PID"
adb shell kill -3 $PID; sleep 4
adb shell 'ls -t /data/anr/ 2>/dev/null | head -3'
F=$(adb shell 'ls -t /data/anr/ | head -1' | tr -d '\r')
adb shell "cat /data/anr/$F" | grep -A45 '^"main"' | head -60
adb shell "cat /data/anr/$F" | grep -B2 -A25 'JavaBridge\|Chrome_InProc\|wafir-reader' | head -80
echo "--- app log"; adb logcat -d -s WAFIR:* WAFIR_BRIDGE:* chromium:* AndroidRuntime:* ActivityManager:W | grep -v "WAFIR_TEST PASS" | tail -60
adb shell ps -A 2>/dev/null | grep wafir || adb shell ps | grep wafir
echo "--- reader log"; adb logcat -d -s WAFIR_READER:* | sed "s/^.*WAFIR_READER: /READER: /" | head -60
adb shell settings get secure enabled_accessibility_services
grep -q "WAFIR_TEST DONE" && break
  sleep 2
done
sleep 3
adb exec-out screencap -p > "$OUT/shot-$API.png"
adb logcat -d -s WAFIR:I | grep "WAFIR_TEST" | sed 's/^.*WAFIR_TEST/WAFIR_TEST/' | tee "$OUT/result-$API.txt"
adb logcat -d | grep -iE "Uncaught|SyntaxError|FATAL EXCEPTION" | head -20
echo "--- main thread dump"
adb root >/dev/null 2>&1; sleep 3
PID=$(adb shell pidof sa.wafir.app | tr -d '\r')
echo "pid=$PID"
adb shell kill -3 $PID; sleep 4
adb shell 'ls -t /data/anr/ 2>/dev/null | head -3'
F=$(adb shell 'ls -t /data/anr/ | head -1' | tr -d '\r')
adb shell "cat /data/anr/$F" | grep -A45 '^"main"' | head -60
adb shell "cat /data/anr/$F" | grep -B2 -A25 'JavaBridge\|Chrome_InProc\|wafir-reader' | head -80
echo "--- app log"; adb logcat -d -s WAFIR:* WAFIR_BRIDGE:* chromium:* AndroidRuntime:* ActivityManager:W | grep -v "WAFIR_TEST PASS" | tail -60
adb shell ps -A 2>/dev/null | grep wafir || adb shell ps | grep wafir
echo "--- reader log"; adb logcat -d -s WAFIR_READER:* | sed "s/^.*WAFIR_READER: /READER: /" | head -60
adb shell settings get secure enabled_accessibility_services
true
