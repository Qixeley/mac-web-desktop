#!/bin/sh
# Runs the full suite in both browsers. Usage: sh test/run-all.sh  (server must be running: WISP_ALLOW_PRIVATE=1 WISP_ALLOW_LOOPBACK=1 node server.js)
cd "$(dirname "$0")/.."
rm -rf /tmp/suite; mkdir -p /tmp/suite
for t in spec run features siri cc account launchpad google dock fonts wm safaritabs glassslider iphone; do
  for w in chromium webkit; do
    timeout 600 node test/$t.mjs $w > /tmp/suite/$t-$w.log 2>&1; echo "$t $w exit=$?" >> /tmp/suite/summary.txt
  done
done
# comms needs the public PeerJS cloud and is chromium-only (takes no browser argument)
timeout 300 node test/comms.mjs > /tmp/suite/comms-chromium.log 2>&1; echo "comms chromium exit=$?" >> /tmp/suite/summary.txt
timeout 900 node test/minecraft.mjs chromium 26.2,1.12,1.8,1.5.2 > /tmp/suite/minecraft-chromium.log 2>&1; echo "minecraft chromium exit=$?" >> /tmp/suite/summary.txt
timeout 900 node test/minecraft.mjs webkit 26.2,1.12,1.8,1.5.2 > /tmp/suite/minecraft-webkit.log 2>&1; echo "minecraft webkit exit=$?" >> /tmp/suite/summary.txt
# newer tests: both browsers where the feature works there (link/apps/games notes in the README)
for t in icons calendaricon iphonesize doom slimerancher helloneighbor link apps; do
  for w in chromium webkit; do
    timeout 400 node test/$t.mjs $w > /tmp/suite/$t-$w.log 2>&1; echo "$t $w exit=$?" >> /tmp/suite/summary.txt
  done
done
timeout 300 node test/games.mjs chromium > /tmp/suite/games-chromium.log 2>&1; echo "games chromium exit=$?" >> /tmp/suite/summary.txt
echo DONE >> /tmp/suite/summary.txt
