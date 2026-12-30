#!/bin/bash
# starts the app in the emulator, walks to some pages and takes pictures
A=art.pureeye.thiepmoi; adb install -r "$1" && echo "PASS install"; adb logcat -c; adb shell settings put system screen_off_timeout 1800000
adb shell settings put global hide_error_dialogs 1; sleep 20
adb shell am start -W -n $A/.MainActivity; sleep 25; adb exec-out screencap -p > shots/android-1-home.png
find(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > /tmp/u.xml; python3 - "$1" <<'P' > /tmp/xy
import re,sys
for m in re.finditer(r'<node [^>]*>',open('/tmp/u.xml',encoding='utf8').read()):
    n=m[0]
    if re.search(r'(text|content-desc)="'+sys.argv[1],n):
        a=list(map(int,re.search(r'bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"',n).groups()))
        if a[3]>a[1]+20 and a[3]<2300 and a[0]>=0: print((a[0]+a[2])//2,(a[1]+a[3])//2);break
P
[ -s /tmp/xy ]; }
tap(){ for i in 1 2 3 4 5 6 7 8; do find "$1" && break; adb shell input swipe 540 1700 540 900 400; sleep 2; done
[ -s /tmp/xy ] && adb shell input tap $(cat /tmp/xy) && echo "PASS tap $1" || echo "FAIL tap $1"; sleep 5; }
tap "New baby"; adb exec-out screencap -p > shots/android-2-baby.png
tap "Paper card"; adb exec-out screencap -p > shots/android-3-paper.png
tap "Party tools"; tap "Wishes and"; adb exec-out screencap -p > shots/android-4-wishes.png
tap "As a picture"; adb exec-out screencap -p > shots/android-5-file.png
tap "(Save|SAVE)"; adb exec-out screencap -p > shots/android-6-saved.png; adb shell ls -l "/sdcard/Pictures/Thiep\ Moi/" | tee shots/android-files.txt
adb logcat -d | grep -E "AndroidRuntime: (FATAL|java|Process)|chromium.*(Uncaught|ERROR)" | tail -40 > shots/android-log.txt; cat shots/android-log.txt; adb shell pidof $A && echo "PASS alive"; true
