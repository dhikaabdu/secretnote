# SecretNote – Security Monitoring and Detection Evidence

## 1. Environment

| Component | Configuration |
|---|---|
| Application | SecretNote |
| Operating System | Ubuntu 24.04.5 LTS |
| Web Server | Nginx |
| Application Runtime | Next.js |
| Log Source | Nginx access.log and systemd-journald |
| Detection Script | security/detect-nginx.py |
| Detection Runtime | Python 3.12.3 |
| Timezone | Asia/Jakarta (WIB) |

## 2. Logging and Time Synchronization

The VM uses systemd-journald for system logging and Nginx access/error logs for web traffic monitoring.

Verified services:
- systemd-journald: active
- nginx: active

Time synchronization verification:
- Timezone: Asia/Jakarta (WIB)
- NTP service: active
- System clock synchronized: yes
- Verification time: 2026-12-24 22:47:40 WIB

Nginx access logs record source IP, timestamp, HTTP method, requested path, HTTP status code, and User-Agent.

The logs are available locally on the VM. Remote log aggregation or an external SIEM is not configured.

## 3. Detection Rules

The detection script reads `/var/log/nginx/access.log`.

| Rule ID | Detection Pattern | Severity |
|---|---|---|
| DET-01 | Request to sensitive paths such as /.env, /.git, /wp-config.php | HIGH |
| DET-02 | Request to scanner endpoints such as /wp-admin, /phpmyadmin, /admin.php | MEDIUM |
| DET-03 | Use of unusual HTTP methods such as TRACE, CONNECT, PROPFIND | MEDIUM |

The detector intentionally excludes ordinary 404 responses and normal login redirects from security alerts to reduce false positives.

## 4. Attack Simulation and Detection Evidence

All scenarios below were controlled tests executed from localhost. They demonstrate detection behavior and are not evidence of real external attacks.

### Scenario 1 – Sensitive Path Probing

Request:
GET /.env

Evidence:
- Timestamp: 24/Dec/2026 22:49:04 WIB
- Source: ::1
- HTTP Status: 404
- User-Agent: curl/8.5.0

Detection:
- Rule: SENSITIVE_PATH_PROBE
- Severity: HIGH
- Classification: TRUE POSITIVE (controlled simulation)

The request intentionally targeted a sensitive configuration path. Nginx returned 404 and did not disclose the file.

### Scenario 2 – Scanner Endpoint Probing

Request:
GET /wp-admin

Evidence:
- Timestamp: 24/Dec/2026 22:50:02 WIB
- Source: ::1
- HTTP Status: 404
- User-Agent: curl/8.5.0

Detection:
- Rule: SCANNER_ENDPOINT_PROBE
- Severity: MEDIUM
- Classification: TRUE POSITIVE (controlled simulation)

The request targeted a common administrative endpoint that is not used by SecretNote.

### Scenario 3 – Unusual HTTP Method

Request:
TRACE /

Evidence:
- Timestamp: 24/Dec/2026 23:39:02 WIB
- Source: ::1
- HTTP Status: 405
- User-Agent: curl/8.5.0

Detection:
- Rule: UNUSUAL_HTTP_METHOD
- Severity: MEDIUM
- Classification: TRUE POSITIVE (controlled simulation)

The detector identified the unusual TRACE method. Nginx rejected the request with HTTP 405 Method Not Allowed.

### Additional Test – Unauthenticated Private Page Access

Request:
GET /notes

Evidence:
- Timestamp: 24/Dec/2026 22:51:03 WIB
- Source: ::1
- HTTP Status: 307
- Redirect: https://localhost/login
- User-Agent: curl/8.5.0

Result:
The application redirected the unauthenticated request to the login page.

This is a successful access-control test. It is intentionally excluded from malicious alerts because the redirect is expected application behavior.

## 5. False Positive / Negative Test

Request:
GET /halaman-tidak-tersedia

Evidence:
- Timestamp: 24/Dec/2026 22:59:11 WIB
- Source: ::1
- HTTP Status: 404
- User-Agent: curl/8.5.0

Result:
- Nginx recorded the request.
- The detector did not generate an alert.
- Classification: NEGATIVE TEST PASSED.

This confirms that ordinary 404 responses do not automatically trigger security alerts.

## 6. Detection Tuning and Final Results

Initial detector result:
- Total log lines analyzed: 142
- Alerts generated: 6
- Sensitive/scanner probes: 2
- Unauthenticated private access alerts: 4

After tuning:
- The normal /notes 307 redirect rule was excluded.
- Ordinary 404 responses were not treated as malicious alerts.

Final detector result after adding DET-03:
- Total log lines analyzed: 145
- Alerts generated: 3
- HIGH alerts: 1
- MEDIUM alerts: 2

Final detected events:
1. SENSITIVE_PATH_PROBE – HIGH
2. SCANNER_ENDPOINT_PROBE – MEDIUM
3. UNUSUAL_HTTP_METHOD – MEDIUM

The detector generated alerts for all three controlled attack simulations while excluding the normal login redirect and ordinary 404 negative test.

## 7. Detection Script

File: `security/detect-nginx.py`

Execution:

```bash
sudo python3 security/detect-nginx.py
```

The script parses Nginx access logs and generates alerts for sensitive-path probing, scanner endpoint probing, and unusual HTTP methods.

## 8. Limitations

- Detection is based on static URL and HTTP method patterns.
- The script is manually executed and does not provide continuous real-time monitoring.
- Logs are stored locally on the VM; remote log aggregation is not configured.
- The simulations were performed from localhost (::1).
- The tests demonstrate controlled detection behavior, not evidence of real external attacks.
- The detector does not identify all possible attack techniques.

## 9. Conclusion

The SecretNote monitoring test demonstrates that Nginx access logs can be analyzed using a lightweight Python detection script.

Three controlled attack simulations generated security alerts: sensitive-path probing, scanner endpoint probing, and unusual HTTP method usage.

Normal login redirects and ordinary 404 requests were excluded after tuning to reduce unnecessary alerts. System time synchronization was also enabled through NTP to improve timestamp consistency for security event analysis.
