#!/bin/bash
# اختبار تثبيت التطبيق وتشغيله على محاكي أندرويد (يُستدعى من GitHub Actions)
API="$1"
OUT="report-$API.txt"
{
  echo "=== Android API $API ($(adb shell getprop ro.build.version.release | tr -d '\r')) abi=$(adb shell getprop ro.product.cpu.abi | tr -d '\r')"
  echo "--- upgrade path: install previous v1.0.2 first"
  curl -sSL -o old.apk https://github.com/as300im/booking/releases/download/bustani-v1.0.2/bustani-v1.0.2.apk && adb install old.apk 2>&1 | tail -2
  echo "--- install new APK over it"
  adb install -r bustani.apk 2>&1 | tail -3
  echo "--- fresh install (after uninstall)"
  adb uninstall com.bustani.kids 2>&1 | tail -1
  adb install bustani.apk 2>&1 | tail -3
  echo "--- via package installer session (pm install-create)"
  SIZE=$(stat -c%s bustani.apk)
  adb push bustani.apk /data/local/tmp/b.apk >/dev/null 2>&1
  adb shell "cat /data/local/tmp/b.apk | pm install -r -S $SIZE" 2>&1 | tail -2
  adb shell dumpsys package com.bustani.kids | grep -E "versionName|versionCode|targetSdk|minSdk" | head -4
  echo "--- launch"
  adb logcat -c
  adb shell monkey -p com.bustani.kids -c android.intent.category.LAUNCHER 1 2>&1 | tail -1
  sleep 20
  adb shell dumpsys window | grep -E "mCurrentFocus" | head -2
  echo "--- logcat (errors)"
  adb logcat -d | grep -iE "FATAL|AndroidRuntime|E Capacitor|Console|bustani|chromium.*error" | tail -80
} > "$OUT" 2>&1
adb exec-out screencap -p > "screen-$API.png" || true
cat "$OUT"
