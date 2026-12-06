#!/bin/sh
set -u

case "${1:-}" in
  main)
    url="http://tomcat_6:8080/"
    ;;
  account)
    url="http://tomcat_account:8080/accountservice/accountrest/api/v1/health-check"
    ;;
  *)
    echo 0
    exit 0
    ;;
esac

code=$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: localhost' --max-time 3 "$url" 2>/dev/null || true)
if [ "$code" = "200" ]; then
  echo 1
else
  echo 0
fi
