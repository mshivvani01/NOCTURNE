#!/usr/bin/env bash
# External smoke test of a PACKAGED NOCTURNE. Hardened fuses (RunAsNode / inspector disabled) block Playwright, so we drive it like a user:
# start it, wait, check the process + a screenshot shows the constellation, press a real Escape key, check it exits.
# Usage: xvfb-run -a -s "-screen 0 1920x1080x24" scripts/smoke-packaged.sh <executable> <screenshot.png> [expect-fail]
# Needs: python3 + python-xlib + Pillow + ImageMagick `import`. Prints one JSON line. Exit 0 = behaved as expected.
set -u
EXE="$1"; SHOT="$2"; EXPECT="${3:-ok}"
"$EXE" --no-sandbox --disable-gpu >/tmp/nocturne-smoke.log 2>&1 &
PID=$!
sleep 12
ALIVE=no; kill -0 $PID 2>/dev/null && ALIVE=yes
LIT=0; CLOSED=no
if [ "$ALIVE" = yes ]; then
  import -window root "$SHOT" 2>/dev/null
  LIT=$(python3 - "$SHOT" <<'PY'
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); w,h=im.size; px=im.load()
print(sum(1 for x in range(0,w,4) for y in range(0,h,4) if sum(px[x,y])>120))
PY
)
  python3 - <<'PY'
from Xlib import X, XK, display
from Xlib.ext import xtest
d=display.Display(); kc=d.keysym_to_keycode(XK.XK_Escape)
xtest.fake_input(d, X.KeyPress, kc); xtest.fake_input(d, X.KeyRelease, kc); d.sync()
PY
  for i in $(seq 1 16); do kill -0 $PID 2>/dev/null || break; sleep 0.5; done
fi
kill -0 $PID 2>/dev/null || CLOSED=yes
kill -9 $PID 2>/dev/null; wait $PID 2>/dev/null
echo "{\"exe\":\"$EXE\",\"aliveAfter12s\":\"$ALIVE\",\"litSamples\":$LIT,\"closedOnEscape\":\"$CLOSED\"}"
if [ "$EXPECT" = expect-fail ]; then [ "$ALIVE" = no ]; else [ "$ALIVE" = yes ] && [ "$CLOSED" = yes ] && [ "$LIT" -gt 20 ]; fi
