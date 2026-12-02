#!/usr/bin/env bash
# Emulator test of Wafir, in three phases:
#  1) the whole app with the price reader off
#  2) the reader reads a fake store screen, then the app must show those products
#  3) the app opened normally with the reader on (screenshot + heartbeat)
set -u
API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
OUT="${GITHUB_WORKSPACE:-$PWD}"
echo "API level $API"
adb install -r wafir.apk
adb shell svc power stayon true
adb shell input keyevent 224
adb shell wm dismiss-keyguard
adb shell input keyevent 82

reader() { # on|off
  if [ "$1" = on ]; then
    adb shell settings put secure enabled_accessibility_services sa.wafir.app/sa.wafir.app.PriceReaderService
    adb shell settings put secure accessibility_enabled 1
  else
    adb shell settings put secure enabled_accessibility_services '""'
    adb shell settings put secure accessibility_enabled 0
  fi
  sleep 3
}
selftest() { # phase name
  adb shell am force-stop sa.wafir.app; sleep 2
  adb logcat -c
  adb shell am start -W -n sa.wafir.app/.MainActivity --ez selftest true >/dev/null
  for i in $(seq 1 120); do
    adb logcat -d -s WAFIR:I | grep -q "WAFIR_TEST DONE" && break
    sleep 2
  done
  adb logcat -d -s WAFIR:I | grep "WAFIR_TEST" | sed "s/^.*WAFIR_TEST/WAFIR_TEST [$1]/" | tee -a "$OUT/result-$API.txt"
  adb logcat -d | grep -iE "Uncaught|FATAL EXCEPTION" | head -10
}

echo "=== phase 1: app, reader off"
reader off
selftest app

echo "=== phase 2: reader reads a store screen"
adb shell am force-stop sa.wafir.app; sleep 2
reader on
adb shell am start -W -n sa.wafir.app/.TestStoreActivity >/dev/null
sleep 8
adb shell input swipe 160 500 160 300; sleep 4
echo "captured: $(adb shell run-as sa.wafir.app cat files/caps.json | head -c 700)"
reader off
selftest reader

echo "=== phase 3: app opened with the reader on"
adb shell am force-stop sa.wafir.app; sleep 2
reader on
adb logcat -c
adb shell am start -W -n sa.wafir.app/.MainActivity >/dev/null
sleep 12
adb logcat -d -s WAFIR:I | grep -c "WAFIR_ALIVE" | sed 's/^/heartbeats: /'
adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | head -3
echo "SCREENSHOT_BEGIN"; adb exec-out screencap -p | base64 -w0; echo; echo "SCREENSHOT_END"

echo "=== summary"
grep -E "WAFIR_TEST \[[a-z]+\] DONE" "$OUT/result-$API.txt"
exit 0
