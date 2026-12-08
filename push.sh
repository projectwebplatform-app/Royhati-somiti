#!/data/data/com.termux/files/usr/bin/bash
cd ~/Royhati-somiti || exit 1
git add .
MSG="${1:-Auto update Royhati-somiti}"
git commit -m "$MSG" || echo "No new changes to commit"
git push origin master
