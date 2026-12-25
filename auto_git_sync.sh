#!/data/data/com.termux/files/usr/bin/sh
DB_URL="${ROYHATI_FIREBASE_DB_URL:-}"
[ -z "$DB_URL" ] && exit 0
CLEAN_URL=$(printf "%s" "$DB_URL" | sed 's:/*$::')
while true; do
  curl -fsSL "$CLEAN_URL/royhati_somiti/aikya-sanchay-samity.json" -o backups/latest-data.json 2>/dev/null || true
  if [ -s backups/latest-data.json ]; then
    git add backups/latest-data.json
    if ! git diff --cached --quiet; then
      git commit -m "Auto sync Firebase snapshot" >/dev/null 2>&1 || true
      git push -u origin master >/dev/null 2>&1 || true
    fi
  fi
  sleep 300
done
