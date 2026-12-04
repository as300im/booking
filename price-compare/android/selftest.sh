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
selftest() { # phase [extra am args]
  adb shell am force-stop sa.wafir.app; sleep 2
  adb logcat -c
  adb shell am start -W -n sa.wafir.app/.MainActivity --ez selftest true "${@:2}" >/dev/null
  for i in $(seq 1 120); do
    adb logcat -d -s WAFIR:I | grep -q "WAFIR_TEST DONE" && break
    sleep 2
  done
  adb logcat -d -s WAFIR:I | grep "WAFIR_TEST" | sed "s/^.*WAFIR_TEST/WAFIR_TEST [$1]/" | tee -a "$OUT/result-$API.txt"
  adb logcat -d | grep -iE "Uncaught|FATAL EXCEPTION" | head -10
}

# a fake "computer" that the app links to (the emulator reaches the host at 10.0.2.2)
python3 price-compare/pc/wafir_pc.py --serve-only --token testtok --port 8765 --data price-compare/pc/test_captured.json >/dev/null 2>&1 &
sleep 2
curl -s http://127.0.0.1:8765/testtok/captured.json | head -c 120; echo

echo "=== phase 1: app, reader off, linked to the PC server"
reader off
selftest app --es pc 10.0.2.2:8765/testtok

echo "=== phase 2: reader reads a store screen"
adb shell am force-stop sa.wafir.app; sleep 2
reader on
adb shell am start -W -n sa.wafir.app/.TestStoreActivity --ez results true >/dev/null
for i in 1 2 3 4 5 6 7 8; do
  sleep 5
  adb shell input swipe 160 500 160 300
  adb shell run-as sa.wafir.app cat files/caps.json 2>/dev/null | grep -q "Puck" && break
done
echo "captured: $(adb shell run-as sa.wafir.app cat files/caps.json | head -c 700)"
reader off
selftest reader

echo "=== phase 2b: automatic search drives the fake store (home -> search box -> results)"
adb shell am force-stop sa.wafir.app; sleep 2
reader on
adb shell run-as sa.wafir.app rm -f files/caps.json files/auto.json
adb logcat -c
adb shell am start -W -n sa.wafir.app/.MainActivity --es autoitems cream --ez autotest true >/dev/null
for i in $(seq 1 60); do
  adb logcat -d -s WAFIR:I | grep -qE "WAFIR_AUTO (done|error|cancel)" && break
  sleep 2
done
adb logcat -d -s WAFIR:I | grep "WAFIR_AUTO" | sed "s/^.*WAFIR_AUTO/WAFIR_AUTO/" | head -40 | tee -a "$OUT/result-$API.txt"
AUTOCAPS=$(adb shell run-as sa.wafir.app cat files/caps.json)
echo "auto captured: $(echo "$AUTOCAPS" | head -c 600)"
N=$(echo "$AUTOCAPS" | grep -o '"q":"cream"' | wc -l)
[ "$N" -ge 3 ] && echo "WAFIR_AUTOTEST PASS auto search captured $N products" | tee -a "$OUT/result-$API.txt" \
  || echo "WAFIR_AUTOTEST FAIL auto search captured $N products" | tee -a "$OUT/result-$API.txt"
echo "status: $(adb shell run-as sa.wafir.app cat files/auto.json | head -c 400)"
reader off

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
