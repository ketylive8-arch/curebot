#!/bin/sh
# תעודה פנימית קצרת-חיים לקטע ALB→קונטיינר (ה-ALB לא מאמת תעודות של יעדים; ההצפנה היא המטרה)
set -e
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 7 \
  -subj "/CN=bot.internal" -keyout /tmp/tls.key -out /tmp/tls.crt 2>/dev/null
exec node server.js
