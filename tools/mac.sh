#!/bin/bash
# 맥에서 모모 켜기. 처음 한 번 Claude 키를 물어보고, 넣으면 맥의 키체인에 저장합니다.
#   bash tools/mac.sh            켜기 (키 없이도 됩니다)
#   bash tools/mac.sh --key      키 넣기, 바꾸기
#   bash tools/mac.sh --forget   키 지우기
cd "$(dirname "$0")/.." || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
for d in "$HOME"/.nvm/versions/node/*/bin; do [ -d "$d" ] && PATH="$PATH:$d"; done
ASKED="$HOME/.momo-english-asked"

tell() { osascript -e "display dialog \"$1\" with title \"모모랑 영어놀이\" buttons {\"확인\"} default button 1" >/dev/null 2>&1; }
saved() { security find-generic-password -s momo-english -w 2>/dev/null; }

ask_key() {
  local key shape='^sk-ant-[A-Za-z0-9_-]{20,}$' note="모모가 쓸 Claude API 키를 붙여 넣으세요 (Command+V). 글자는 점으로만 보여요."
  while :; do
    key=$(osascript -e "text returned of (display dialog \"$note\" with title \"모모 키 넣기\" default answer \"\" with hidden answer buttons {\"키 없이 하기\", \"저장\"} default button 2 cancel button 1)" 2>/dev/null) || return 0
    key=$(printf '%s' "$key" | tr -d '[:space:]')
    if [[ $key =~ $shape ]]; then break; fi
    note="API 키 모양이 아니에요. sk-ant- 로 시작하는 키를 처음부터 끝까지 복사해 주세요."
  done
  # 키가 명령 줄에 드러나지 않게 입력으로 넘깁니다
  printf 'add-generic-password -U -a momo -s momo-english -w %s\n' "$key" | security -i >/dev/null 2>&1
  if [ "$(saved)" = "$key" ]; then tell "저장했어요! 이제 Claude 도움이 켜져요."; else tell "저장하지 못했어요. 놀이는 키 없이도 다 돼요."; fi
}

if [ "$1" = --forget ]; then
  security delete-generic-password -s momo-english >/dev/null 2>&1
  echo "키를 지웠어요."
  exit 0
fi
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 21 ]; then
  echo "Node.js가 필요해요. https://nodejs.org 에서 LTS를 받아 설치한 뒤 다시 실행해 주세요."
  tell "Node.js가 필요해요. 이어서 열리는 nodejs.org에서 받아 설치한 뒤 다시 실행해 주세요."
  open https://nodejs.org
  exit 1
fi
if [ ! -d node_modules/@anthropic-ai/sdk ]; then
  echo "처음이라 필요한 것을 받고 있어요..."
  npm install --omit=dev --no-fund --no-audit || echo "받지 못했어요. Claude 도움 없이 켤게요."
fi
if [ "$1" = --key ] || { [ -z "$(saved)" ] && [ ! -f "$ASKED" ]; }; then ask_key; touch "$ASKED"; fi
exec node tools/play.mjs
