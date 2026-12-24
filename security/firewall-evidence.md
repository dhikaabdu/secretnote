














# Firewall Configuration and Test Evidence

## 1. Test Information

- Initial assessment: 2026-12-20 21:42:12 WIB (UTC+07:00)
- Latest verification: 2026-12-24
- Environment: Ubuntu 24.04.5 LTS VM on Oracle VirtualBox
- Network interface: enp0s3
- VM IPv4 address: 10.0.2.15/24
- Firewall: UFW (Uncomplicated Firewall)

## 2. Initial Assessment

Before firewall configuration:
- UFW status: inactive
- SSH service: active, listening on TCP port 22
- Docker running containers: none
- SSH access from the Windows host was not part of the current workflow. Administration was performed through the VirtualBox console.

## 3. Firewall Configuration

The following default policies were applied:

| Direction | Policy |
|---|---|
| Incoming | Deny |
| Outgoing | Allow |
| Routed | Deny |

Additional configuration:
- UFW enabled at system startup.
- UFW logging enabled at low level.
- No explicit incoming allow rules were added.

## 4. Verification Results

| Test | Evidence / Result | Status |
|---|---|---|
| UFW status | Active | PASS |
| Incoming policy | Deny | PASS |
| Outgoing policy | Allow | PASS |
| Routed policy | Deny | PASS |
| Firewall logging | On (low) | PASS |
| Incoming allow rules | None listed | PASS |
| Outbound connectivity | 1.1.1.1, 4 packets received, 0% packet loss | PASS |
| DNS resolution | google.com resolved successfully | PASS |

### Outbound connectivity test

Command:
`ping -c 4 1.1.1.1`

Result:
- 4 packets transmitted
- 4 packets received
- 0% packet loss
- Average round-trip time: 14.713 ms

### DNS test

Command:
`getent hosts google.com`

Result:
- google.com successfully resolved to IPv6 addresses.

## 5. Latest Service Exposure Assessment

Latest listening-port assessment on 2026-12-24:

| Port | Service | Binding | Assessment |
|---|---|---|---|
| 53 UDP/TCP | systemd-resolved | 127.0.0.53 and 127.0.0.54 | Local DNS resolver |
| 3000 TCP | Next.js | 127.0.0.1 | Restricted to localhost |
| 443 TCP | Nginx HTTPS | 0.0.0.0 and IPv6 | Application HTTPS entry point |
| 80 TCP | Nginx HTTP | 0.0.0.0 and IPv6 | Redirects HTTP to HTTPS |
| 22 TCP | SSH | 0.0.0.0 and IPv6 | Listening; no UFW allow rule |
| 631 TCP | CUPS | 127.0.0.1 and ::1 | Local-only service |
| 5432 TCP | PostgreSQL | 127.0.0.1 | Restricted to localhost |
| 36715 TCP | containerd | 127.0.0.1 | Local-only service |

Additional hardening verification:
- `avahi-daemon`: inactive
- `avahi-daemon.socket`: inactive
- `cups-browsed`: inactive
- UDP port 5353: no Avahi listener detected
- Next.js port 3000: verified listening only on 127.0.0.1
- PostgreSQL port 5432: verified listening only on 127.0.0.1

CUPS remains active but listens only on localhost. It was not disabled because additional service optimization was not required for the current project scope.

## 6. Security Assessment

The host firewall is enabled with a default-deny incoming policy. This reduces exposure to unsolicited inbound connections while allowing outbound connectivity required for development and system updates.

The Next.js application server and PostgreSQL database are bound to localhost. Nginx provides the external-facing HTTP/HTTPS entry point.

SSH (TCP port 22) remains listening, but no inbound SSH exception was configured because the VM is administered through the VirtualBox console.

## 7. Limitations and Residual Risks

- An external inbound connection test has not been performed. The inbound-deny behavior is verified from the UFW policy, not from a separate remote-host penetration test.
- Network segmentation between separate application, database, and monitoring zones has not been implemented or demonstrated.
- Docker had no running containers during the initial assessment. Docker-specific network exposure requires separate validation when containers are deployed.
- Nginx listens on all interfaces for HTTP and HTTPS; inbound access is subject to the UFW firewall policy.
- CUPS remains active on localhost.
- Other services and application-level controls require separate assessment.

## 8. Conclusion

UFW is active and configured with default-deny incoming, allow outgoing, and deny routed policies. Outbound IP connectivity and DNS resolution were successfully verified.

Additional hardening restricted the Next.js and PostgreSQL listeners to localhost and disabled unused Avahi services. Nginx remains the application web entry point for HTTP-to-HTTPS redirection and secure access.

Network segmentation and external inbound filtering tests remain limitations of this assessment.
