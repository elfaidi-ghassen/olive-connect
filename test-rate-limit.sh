#!/usr/bin/env bash

# --- Configuration ---
BASE_URL="https://oliveconnect.faidi.tech"
LOGIN_ENDPOINT="/api/auth/login"
PAYLOAD='{"username":"testuser","password":"testpass"}'
TOTAL_REQUESTS=30

# --- Colors ---
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

echo -e "${CYAN}${BOLD}====================================================${NC}"
echo -e "${CYAN}${BOLD}           NGINX RATE LIMIT STRESS TEST             ${NC}"
echo -e "${CYAN}${BOLD}====================================================${NC}"
echo -e "Target:  ${YELLOW}${BASE_URL}${LOGIN_ENDPOINT}${NC}"
echo -e "Payload: ${YELLOW}${TOTAL_REQUESTS} parallel requests${NC}"
echo -e "Limits:  ${YELLOW}1 request/sec (burst: 3)${NC}"
echo -e "${CYAN}----------------------------------------------------${NC}\n"

# --- 1. Sanity Check (Verify the login works BEFORE spamming) ---
echo -e "${BLUE}[*] Verifying credentials with a single request...${NC}"
SANITY_CHECK=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${BASE_URL}${LOGIN_ENDPOINT}" -H "Content-Type: application/json" -d "$PAYLOAD")

if [ "$SANITY_CHECK" != "200" ]; then
  echo -e "${RED}${BOLD}✘ ERROR: Login failed (HTTP $SANITY_CHECK).${NC}"
  echo -e "  Please check your username/password or ensure the backend is up."
  exit 1
fi
echo -e "${GREEN}✔ Credentials valid. Starting flood...${NC}\n"

# --- 2. Run the test ---
echo -e "${BLUE}[*] Firing ${TOTAL_REQUESTS} requests...${NC}"

# Use python3 for reliable millisecond timing if available, else fallback to date
if command -v python3 &> /dev/null; then
  START_TIME=$(python3 -c 'import time; print(int(time.time() * 1000))')
else
  START_TIME=$(date +%s%3N)
fi

# Fire the requests in parallel
RESULTS=$(seq 1 $TOTAL_REQUESTS | xargs -P $TOTAL_REQUESTS -I {} curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST "${BASE_URL}${LOGIN_ENDPOINT}" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD")

if command -v python3 &> /dev/null; then
  END_TIME=$(python3 -c 'import time; print(int(time.time() * 1000))')
else
  END_TIME=$(date +%s%3N)
fi

DURATION=$((END_TIME - START_TIME))

# --- 3. Parse Results ---
OK_COUNT=0
LIMIT_COUNT=0
AUTH_COUNT=0
OTHER_COUNT=0

while read -r code; do
  case $code in
    200) ((OK_COUNT++)) ;;
    429) ((LIMIT_COUNT++)) ;;
    401|403) ((AUTH_COUNT++)) ;;
    *) ((OTHER_COUNT++)) ;;
  esac
done <<< "$RESULTS"

# --- 4. Calculate Percentages ---
TOTAL=$TOTAL_REQUESTS
PASS_COUNT=$((OK_COUNT + AUTH_COUNT))
PASS_PCT=$((PASS_COUNT * 100 / TOTAL))
LIMIT_PCT=$((LIMIT_COUNT * 100 / TOTAL))

# --- 5. Print Dashboard ---
echo -e "\n${CYAN}${BOLD}====================================================${NC}"
echo -e "${CYAN}${BOLD}                   TEST RESULTS                     ${NC}"
echo -e "${CYAN}${BOLD}====================================================${NC}"
echo -e "Total Time:     ${BOLD}${DURATION}ms${NC}"
echo -e "Total Requests: ${BOLD}${TOTAL}${NC}"
echo -e "${CYAN}----------------------------------------------------${NC}"

echo -e "\n${BOLD}Status Code Distribution:${NC}"

print_bar() {
  local count=$1
  local color=$2
  local label=$3
  local pct=$4
  local bar=""
  for ((i=0; i<count; i++)); do bar+="█"; done
  printf "  %-16s ${color}%-30s${NC} %3d (%d%%)\n" "$label" "$bar" "$count" "$pct"
}

print_bar "$PASS_COUNT" "$GREEN" "Passed (200)" "$PASS_PCT"
print_bar "$LIMIT_COUNT" "$RED" "Blocked (429)" "$LIMIT_PCT"

if [ "$OTHER_COUNT" -gt 0 ]; then
  OTHER_PCT=$((OTHER_COUNT * 100 / TOTAL))
  print_bar "$OTHER_COUNT" "$YELLOW" "Other" "$OTHER_PCT"
fi

echo -e "\n${CYAN}----------------------------------------------------${NC}"

if [ "$LIMIT_COUNT" -gt 0 ]; then
  echo -e "${GREEN}${BOLD}✔ SUCCESS: Rate Limiter is active and protecting the backend.${NC}"
  echo -e "  ${LIMIT_COUNT} out of ${TOTAL} requests were dropped by Nginx."
else
  echo -e "${RED}${BOLD}✘ WARNING: Rate Limiter did NOT trigger.${NC}"
  echo -e "  Check your Nginx config or ensure the bucket wasn't already full."
fi
echo -e "${CYAN}${BOLD}====================================================${NC}\n"
