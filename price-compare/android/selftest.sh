#!/usr/bin/env bash
# Runs the in-app self test inside a real Android WebView (used by CI on an emulator).
set -u
adb install -r wafir.apk
adb shell svc power stayon true
adb shell input keyevent 224
adb shell wm dismiss-keyguard
adb shell input keyevent 82
adb logcat -c
adb shell am start -W -n sa.wafir.app/.MainActivity --ez selftest true
for i in $(seq 1 90); do
  adb logcat -d -s WAFIR:I | grep -q "WAFIR_TEST DONE" && break
  sleep 2
done
sleep 3
adb exec-out screencap -p > "shot-$API.png"
adb logcat -d -s WAFIR:I | grep "WAFIR_TEST" | sed 's/^.*WAFIR_TEST/WAFIR_TEST/' | tee "result-$API.txt"
adb logcat -d | grep -iE "Uncaught|SyntaxError|FATAL EXCEPTION" | head -20
grep -q "WAFIR_TEST DONE pass=[0-9]* fail=0" "result-$API.txt"
