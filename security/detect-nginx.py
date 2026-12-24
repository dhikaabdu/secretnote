#!/usr/bin/env python3
import re
import sys
from collections import defaultdict

LOG_FILE = "/var/log/nginx/access.log"

SENSITIVE_PATHS = ("/.env", "/.git", "/wp-config.php")
SCANNER_PATHS = ("/wp-admin", "/phpmyadmin", "/admin.php")

def main():
    try:
        with open(LOG_FILE, "r", encoding="utf-8", errors="replace") as log:
            lines = log.readlines()
    except PermissionError:
        print("ERROR: Jalankan dengan sudo untuk membaca access log.")
        sys.exit(1)
    except FileNotFoundError:
        print(f"ERROR: Log tidak ditemukan: {LOG_FILE}")
        sys.exit(1)

    alerts = []
    suspicious_by_ip = defaultdict(list)

    for line in lines:
        match = re.search(
            r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) [^"]+" (\d{3})',
            line
        )
        if not match:
            continue

        ip, timestamp, method, path, status = match.groups()
        path = path.split("?", 1)[0]

        if path in SENSITIVE_PATHS:
            alerts.append(("HIGH", "SENSITIVE_PATH_PROBE", ip, timestamp, path, status))
            suspicious_by_ip[ip].append(path)

        elif path in SCANNER_PATHS:
            alerts.append(("MEDIUM", "SCANNER_ENDPOINT_PROBE", ip, timestamp, path, status))
            suspicious_by_ip[ip].append(path)

        elif method in ("TRACE", "CONNECT", "PROPFIND"):
            alerts.append(("MEDIUM", "UNUSUAL_HTTP_METHOD", ip, timestamp, path, status))
            suspicious_by_ip[ip].append(method)


    print("=== SECRETNOTE NGINX SECURITY DETECTOR ===")
    print(f"Log source: {LOG_FILE}")
    print(f"Lines analyzed: {len(lines)}")
    print(f"Alerts found: {len(alerts)}")
    for severity, rule, ip, timestamp, path, status in alerts:
        print(
            f"[ALERT] severity={severity} rule={rule} "
            f"ip={ip} time={timestamp} path={path} status={status}"
        )

    print("\n=== DETECTION SUMMARY ===")
    if not alerts:
        print("No matching security events detected.")
    else:
        print(f"Sensitive/scanner probes: {sum(a[1] in ('SENSITIVE_PATH_PROBE', 'SCANNER_ENDPOINT_PROBE') for a in alerts)}")
        print(f"Unauthenticated private access: {sum(a[1] == 'UNAUTHENTICATED_PRIVATE_ACCESS' for a in alerts)}")

if __name__ == "__main__":
    main()
