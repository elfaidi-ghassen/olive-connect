#!/usr/bin/env bash

# --- Colors ---
GREEN='\033[1;32m'
RED='\033[1;31m'
CYAN='\033[1;36m'
NC='\033[0m'
BOLD='\033[1m'

clear
echo -e "${CYAN}${BOLD}====================================================${NC}"
echo -e "${CYAN}${BOLD}           LIVE NGINX ACCESS LOGS                    ${NC}"
echo -e "${CYAN}${BOLD}====================================================${NC}"
echo -e "Waiting for traffic... (Press Ctrl+C to exit)\n"
echo -e "${BOLD}IP Address          | Method | Path                 | Status${NC}"
echo -e "----------------------------------------------------"

# Use stdbuf only on the tail command, not the bash while loop
docker compose exec -T frontend stdbuf -oL tail -n 20 -f /var/log/nginx/access.log | \
while read -r line; do
  # Extract parts of the log line
  IP=$(echo "$line" | awk '{print $1}')
  METHOD=$(echo "$line" | awk -F'"' '{print $2}' | awk '{print $1}')
  PATH_URL=$(echo "$line" | awk -F'"' '{print $2}' | awk '{print $2}')
  STATUS=$(echo "$line" | awk '{print $9}')

  # Assign colors based on status code
  if [ "$STATUS" == "200" ] || [ "$STATUS" == "201" ]; then
    COLOR=$GREEN
  elif [ "$STATUS" == "429" ]; then
    COLOR=$RED
  elif [ "$STATUS" == "401" ] || [ "$STATUS" == "403" ]; then
    COLOR='\033[1;33m' # Yellow
  else
    COLOR=$NC
  fi

  # Print formatted and colored
  printf "%-18s | %-6s | %-20s | ${COLOR}%s${NC}\n" "$IP" "$METHOD" "$PATH_URL" "$STATUS"
done
