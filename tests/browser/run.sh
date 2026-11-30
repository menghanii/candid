#!/bin/bash
# candid. 화면 시험: 데모 모드(가짜 친구·사진, 실제 서버에 아무것도 안 씀)로 Chrome·Safari(WebKit) 엔진에서 확인
# 실행: tests/browser/run.sh            → 빌드 전 전체 시험
#       tests/browser/run.sh vidtest     → 하나만
# 필요: Google Chrome, ffmpeg, python3(PIL). 처음 한 번 npm install 을 자동으로 함
# r2avatar·r2client 는 로컬 워커(8788)와 실제 Supabase 읽기가 필요해서 기본 목록에서 뺌
set -u
T="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$T/../.." && pwd)"; PORT=3917
cd "$T"
[ -d node_modules/puppeteer-core ] && [ -d node_modules/playwright ] || npm install --silent --no-audit --no-fund || exit 1
[ -d "$HOME/Library/Caches/ms-playwright" ] && ls "$HOME/Library/Caches/ms-playwright" | grep -q webkit || npx playwright install webkit || exit 1
# 시험용 사이트: 앱 화면 + 데모 데이터만(config.js 없음 → 데모 모드)
rm -rf .site; mkdir -p .site .fixtures/ten
cp "$ROOT/index.html" "$ROOT/demo.js" .site/; cp -R "$ROOT/i18n" .site/i18n
[ -f .fixtures/vtest.mp4 ] || ffmpeg -loglevel error -y -f lavfi -i testsrc=size=360x640:rate=30 -f lavfi -i sine=frequency=440 -t 4 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest .fixtures/vtest.mp4
cp .fixtures/vtest.mp4 .site/
[ -f .fixtures/long90.mp4 ] || ffmpeg -loglevel error -y -f lavfi -i testsrc2=size=360x640:rate=30 -f lavfi -i sine=frequency=330 -t 90 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest .fixtures/long90.mp4
[ -f .fixtures/short8.mp4 ] || ffmpeg -loglevel error -y -f lavfi -i testsrc2=size=360x640:rate=30 -t 8 -c:v libx264 -pix_fmt yuv420p .fixtures/short8.mp4
cp .fixtures/long90.mp4 .site/ # 소리 끄기 시험(압축)용
[ -f .fixtures/ten/p10.jpg ] || python3 -I -c "
from PIL import Image, ImageDraw, ImageFont
import sys
cols=[(230,80,80),(240,160,60),(230,210,70),(110,200,90),(70,180,200),(80,110,230),(150,90,220),(220,90,170),(120,120,120),(40,40,40)]
for i,c in enumerate(cols,1):
  im=Image.new('RGB',(800,1000),c); d=ImageDraw.Draw(im); d.text((330,420),str(i),fill='white',font=ImageFont.truetype('/System/Library/Fonts/SFNS.ttf',200)); im.save(sys.argv[1]+f'/p{i:02d}.jpg',quality=85)
" "$T/.fixtures/ten"
# 시험 서버(이 폴더의 .site 를 3917 로). 다른 시험 서버가 떠 있으면 내림
lsof -ti tcp:$PORT -sTCP:LISTEN | while read p; do ps -p $p -o command= | grep -q "http.server" && kill $p; done
python3 -m http.server $PORT -d .site >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep .3; done
LIST="${*:-fulltest vidtest sorttest epmtest stktest hinttest avsave pbantest pbfit swipetest pushtest warptest gcovertest toptest cmtpeek droptest trimtest replytest kbtest sheettest sheetwk endtest ugctest seventest:chromium seventest:webkit peektest:chromium peektest:webkit}"
FAIL=0
for t in $LIST; do
  f="${t%%:*}"; a=""; [ "$t" != "$f" ] && a="${t#*:}"
  out="$(node "$f.js" $a 2>&1)"
  if echo "$out" | grep -q "모두 통과"; then echo "✅ $t"; else FAIL=1; echo "❌ $t"; echo "$out" | grep -E "❌|Error|실패" | head -8 | sed 's/^/     /'; fi
done
[ $FAIL = 0 ] && echo "== 화면 시험 모두 통과" || echo "== 화면 시험 실패 있음"
exit $FAIL
