#!/usr/bin/env python3
import json
import sys
import urllib.error
import urllib.request

# Read the target URL from command line argument (e.g. http://1.2.3.4)
if len(sys.argv) < 2:
    print("Usage: python3 scripts/smoke_test.py <BASE_URL>")
    sys.exit(1)

BASE_URL = sys.argv[1].rstrip("/")
failures = 0


def check(name, condition, detail=""):
    global failures
    if condition:
        print(f"PASS | {name} {detail}")
    else:
        print(f"FAIL | {name} {detail}")
        failures += 1


def fetch_json(path):
    url = f"{BASE_URL}{path}"
    with urllib.request.urlopen(url, timeout=10) as response:
        body = response.read().decode("utf-8")
        return response.status, json.loads(body)


# 1. Check Home Page
try:
    with urllib.request.urlopen(f"{BASE_URL}/", timeout=10) as resp:
        html = resp.read().decode("utf-8")
        check("Home page loads", resp.status == 200 and len(html) > 0, f"(HTTP {resp.status})")
except Exception as exc:
    check("Home page loads", False, f"({exc})")

# 2. Check /api/health
try:
    status, data = fetch_json("/api/health")
    is_ok = status == 200 and data.get("status") == "ok"
    check("API health", is_ok, f"(status={data.get('status')})")
except Exception as exc:
    check("API health", False, f"({exc})")

# 3. Check /api/hubs returns 5 hubs
try:
    status, data = fetch_json("/api/hubs")
    hubs = data.get("hubs", [])
    check("Hubs endpoint", status == 200 and len(hubs) == 5, f"(count={len(hubs)})")
except Exception as exc:
    check("Hubs endpoint", False, f"({exc})")

# 4. Check /api/quote returns a price
try:
    status, data = fetch_json("/api/quote?from=CHI&to=ATL&weightKg=2.5&service=express")
    price = data.get("quote", {}).get("priceCents", 0)
    check("Price quote (CHI -> ATL)", status == 200 and price > 0, f"(priceCents={price})")
except Exception as exc:
    check("Price quote (CHI -> ATL)", False, f"({exc})")

# Exit with 1 if any check failed so GitHub Actions turns red
if failures > 0:
    print(f"\nSmoke test finished with {failures} failure(s).")
    sys.exit(1)

print("\nAll smoke tests passed!")
sys.exit(0)
