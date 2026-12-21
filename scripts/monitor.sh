#!/usr/bin/env bash
set -u

# ==============================================================================
# ParcelPath Server Health Monitoring Script
# Checks disk, memory, 4 systemd services, and /api/health
# ==============================================================================

LOG_FILE="/var/log/parcelpath-monitor.log"
# Fall back to home directory if running without permission to write to /var/log
if ! touch "$LOG_FILE" 2>/dev/null; then
  LOG_FILE="$HOME/parcelpath-monitor.log"
fi

STATUS_EXIT=0

# Helper function to format, print, and log every check consistently
log_check() {
  local component="$1"
  local state="$2"
  local message="$3"
  local timestamp
  timestamp=$(date "+%Y-%m-%d %H:%M:%S")

  local line="$timestamp | $component | $state | $message"
  echo "$line"
  echo "$line" >> "$LOG_FILE"

  if [ "$state" = "PROBLEM" ]; then
    STATUS_EXIT=1
  fi
}

# 1. Check Disk Usage (Alert if >= 80%)
check_disk() {
  local usage
  usage=$(df -P / | awk 'NR==2 {gsub("%",""); print $5}')
  if [ "$usage" -lt 80 ]; then
    log_check "disk" "OK" "${usage}% used"
  else
    log_check "disk" "PROBLEM" "${usage}% used (threshold 80%)"
  fi
}

# 2. Check Memory Usage (Alert if >= 85%)
check_memory() {
  local mem_pct
  mem_pct=$(free | awk '/Mem:/ {printf("%.0f", $3/$2 * 100)}')
  if [ "$mem_pct" -lt 85 ]; then
    log_check "memory" "OK" "${mem_pct}% used"
  else
    log_check "memory" "PROBLEM" "${mem_pct}% used (threshold 85%)"
  fi
}

# 3. Check a systemd service (nginx, parcelpath, postgresql, redis-server)
check_service() {
  local service_name="$1"
  if systemctl is-active --quiet "$service_name"; then
    log_check "$service_name" "OK" "$service_name is running"
  else
    log_check "$service_name" "PROBLEM" "$service_name is not running"
  fi
}

# 4. Check /api/health via Nginx
check_api_health() {
  local response
  if response=$(curl -fsS --max-time 5 "http://127.0.0" 2>/dev/null) && echo "$response" | grep -q '"status":"ok"'; then
    log_check "api_health" "OK" "status ok"
  else
    log_check "api_health" "PROBLEM" "/api/health check failed"
  fi
}

# Run all checks
check_disk
check_memory
check_service "nginx"
check_service "parcelpath"
check_service "postgresql"
check_service "redis-server"
check_api_health

exit "$STATUS_EXIT"
