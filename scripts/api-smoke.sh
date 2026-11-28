#!/usr/bin/env bash
# End-to-end smoke test for auth + tasks API. Usage: ./api-smoke.sh
set -u
BASE=http://localhost:8080/api
PY=$(command -v python3)
pass=0; fail=0

j() { "$PY" -c "import json,sys; d=json.load(sys.stdin); print(d$1)" 2>/dev/null; }

check() { # name expected actual
  if [ "$2" = "$3" ]; then pass=$((pass+1)); printf 'PASS  %-38s %s\n' "$1" "$3";
  else fail=$((fail+1)); printf 'FAIL  %-38s expected=%s got=%s\n' "$1" "$2" "$3"; fi
}

req() { # method path [data] -> sets BODY, CODE
  local method=$1 path=$2 data=${3:-}
  local args=(-s -o /tmp/smoke-body -w '%{http_code}' -X "$method" "$BASE$path")
  [ -n "${TOKEN:-}" ] && args+=(-H "Authorization: Bearer $TOKEN")
  [ -n "$data" ] && args+=(-H 'Content-Type: application/json' -d "$data")
  CODE=$(curl "${args[@]}"); BODY=$(cat /tmp/smoke-body)
}

EMAIL="smoke$(date +%s)@example.com"

# --- auth ---
req POST /auth/register "{\"email\":\"$EMAIL\",\"password\":\"password123\",\"displayName\":\"Smoke Tester\"}"
check "register" 201 "$CODE"
TOKEN=$(echo "$BODY" | j '["token"]')
[ -n "$TOKEN" ] && [ "$TOKEN" != "None" ] && { pass=$((pass+1)); echo "PASS  token issued"; } || { fail=$((fail+1)); echo "FAIL  token missing"; }

req POST /auth/register "{\"email\":\"$EMAIL\",\"password\":\"password123\",\"displayName\":\"Dup\"}"
check "register duplicate" 409 "$CODE"

req POST /auth/register '{"email":"not-an-email","password":"short","displayName":""}'
check "register validation" 400 "$CODE"
echo "      fieldErrors: $(echo "$BODY" | j '["fieldErrors"]')"

req POST /auth/login "{\"email\":\"$EMAIL\",\"password\":\"wrongpass\"}"
check "login wrong password" 401 "$CODE"

req POST /auth/login "{\"email\":\"$EMAIL\",\"password\":\"password123\"}"
check "login" 200 "$CODE"

req GET /auth/me
check "me" 200 "$CODE"
check "me email" "$EMAIL" "$(echo "$BODY" | j '["email"]')"

# --- categories ---
req GET /categories
check "categories list" 200 "$CODE"
check "default categories" "['Personal', 'Studies', 'Work']" "$(echo "$BODY" | j '["name"]' 2>/dev/null || echo "$BODY" | "$PY" -c 'import json,sys;print([c["name"] for c in json.load(sys.stdin)])')"
CAT=$(echo "$BODY" | "$PY" -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')

req POST /categories '{"name":"  Work  "}'
check "category duplicate (trim)" 409 "$CODE"

req POST /categories '{"name":"Errands","color":"#ec4899"}'
check "category create" 201 "$CODE"
CAT2=$(echo "$BODY" | j '["id"]')

# --- tasks ---
req POST /tasks "{\"title\":\"  Team meeting  \",\"description\":\"Weekly sync\",\"priority\":\"HIGH\",\"status\":\"PENDING\",\"dueDate\":\"2020-01-01\",\"categoryId\":\"$CAT2\"}"
check "create task" 201 "$CODE"
T1=$(echo "$BODY" | j '["id"]')
check "task title trimmed" "Team meeting" "$(echo "$BODY" | j '["title"]')"
check "task category joined" "Errands" "$(echo "$BODY" | j '["categoryName"]')"

req POST /tasks '{"title":"Buy milk","priority":"LOW"}'
check "create task minimal" 201 "$CODE"
T2=$(echo "$BODY" | j '["id"]')
check "default status" "PENDING" "$(echo "$BODY" | j '["status"]')"

req POST /tasks '{"title":""}'
check "create task validation" 400 "$CODE"

req POST /tasks "{\"title\":\"Ghost\",\"categoryId\":\"00000000-0000-0000-0000-000000000000\"}"
check "create with foreign category" 404 "$CODE"

req GET /tasks
check "list all" 200 "$CODE"
check "list total" 2 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?search=meet"
check "search hits" 1 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?search=WEEKLY"
check "search case-insensitive description" 1 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?priority=HIGH"
check "filter priority" 1 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?status=PENDING"
check "filter status" 2 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?categoryId=$CAT2"
check "filter category" 1 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?overdue=true"
check "filter overdue" 1 "$(echo "$BODY" | j '["totalElements"]')"

req GET "/tasks?sort=priority&direction=desc"
check "sort priority desc -> HIGH first" "Team meeting" "$(echo "$BODY" | "$PY" -c 'import json,sys;print(json.load(sys.stdin)["content"][0]["title"])')"

req GET "/tasks?sort=priority&direction=asc"
check "sort priority asc -> LOW first" "Buy milk" "$(echo "$BODY" | "$PY" -c 'import json,sys;print(json.load(sys.stdin)["content"][0]["title"])')"

req GET "/tasks?sort=bogus&direction=sideways"
check "bogus sort falls back" 200 "$CODE"

req GET "/tasks?size=1"
check "paging size" 1 "$(echo "$BODY" | j '["content"] | len' 2>/dev/null || echo "$BODY" | "$PY" -c 'import json,sys;print(len(json.load(sys.stdin)["content"]))')"
check "paging totalPages" 2 "$(echo "$BODY" | j '["totalPages"]')"

req PATCH "/tasks/$T1/status" '{"status":"COMPLETED"}'
check "complete task" 200 "$CODE"
check "completedAt set" "True" "$(echo "$BODY" | "$PY" -c 'import json,sys;print(json.load(sys.stdin)["completedAt"] is not None)')"

req PATCH "/tasks/$T1/status" '{"status":"PENDING"}'
check "reopen clears completedAt" "None" "$(echo "$BODY" | j '["completedAt"]')"

req PUT "/tasks/$T2" '{"title":"Buy oat milk","priority":"MEDIUM","status":"IN_PROGRESS"}'
check "update task" 200 "$CODE"
check "update title" "Buy oat milk" "$(echo "$BODY" | j '["title"]')"

req GET "/tasks/$T1"
check "get task" 200 "$CODE"

req GET "/tasks/00000000-0000-0000-0000-000000000000"
check "get missing task" 404 "$CODE"

req DELETE "/tasks/$T2"
check "delete task" 204 "$CODE"

req GET "/tasks/$T2"
check "deleted task gone" 404 "$CODE"

CODE=$(curl -s -o /tmp/smoke-body -w '%{http_code}' http://localhost:8080/api/health); BODY=$(cat /tmp/smoke-body)
check "health reports db up" "up" "$(echo "$BODY" | j '["database"]')"

# --- unauthorised ---
SAVED_TOKEN=$TOKEN; TOKEN=""
req GET /tasks
check "no token -> 401" 401 "$CODE"
TOKEN="garbage.token.here"
req GET /tasks
check "bad token -> 401" 401 "$CODE"
TOKEN=$SAVED_TOKEN

# --- isolation between users ---
req POST /auth/register "{\"email\":\"other$(date +%s)@example.com\",\"password\":\"password123\",\"displayName\":\"Other\"}"
OTHER=$(echo "$BODY" | j '["token"]')
CODE=$(curl -s -o /tmp/smoke-body -w '%{http_code}' "$BASE/tasks/$T1" -H "Authorization: Bearer $OTHER")
check "cannot read another user's task" 404 "$CODE"

# --- stats ---
req GET /stats
check "stats" 200 "$CODE"
check "stats total" 1 "$(echo "$BODY" | j '["total"]')"
check "stats open" 1 "$(echo "$BODY" | j '["open"]')"
check "stats overdue" 1 "$(echo "$BODY" | j '["overdue"]')"
check "stats status split" 1 "$(echo "$BODY" | j '["byStatus"]["PENDING"]')"
check "stats priority split" 1 "$(echo "$BODY" | j '["byPriority"]["HIGH"]')"
check "stats trend points (14d)" 14 "$(echo "$BODY" | j '["trend"].__len__()')"
check "stats category includes Errands (1)" 1 "$(echo "$BODY" | python3 -c 'import json,sys; d=json.load(sys.stdin); print([c["count"] for c in d["byCategory"] if c["name"]=="Errands"][0])')"

req GET "/stats?days=30"
check "stats trend points (30d)" 30 "$(echo "$BODY" | j '["trend"].__len__()')"

req GET "/stats?days=9999"
check "stats window clamped" 90 "$(echo "$BODY" | j '["trend"].__len__()')"

echo
echo "passed=$pass failed=$fail"
[ "$fail" -eq 0 ]
