# SecretNote – Risk Assessment Before and After Security Hardening

## 1. Purpose

This document compares the priority risks identified during the initial security assessment with the security controls implemented and verified during Task 2 and Task 3.

The assessment uses the original risk identifiers R-01 through R-05.

## 2. Risk Comparison

| Risk ID | Initial Risk | Security Control Implemented | Verification Evidence | Current Assessment |
|---|---|---|---|---|
| R-01 | Information disclosure through unauthorized access to sensitive information | Authentication, RBAC, note ownership checks, Argon2id password hashing | security/access-tests.md; application security tests | Reduced, but note content remains plaintext in the database |
| R-02 | Information disclosure involving sensitive credentials or keys | .env excluded from Git, restricted .env permissions, TLS private key stored outside repository with restricted permissions | Git secret audit; filesystem permission checks | Reduced, but privileged local access remains a risk |
| R-03 | Data tampering | AES-256-GCM cryptographic functionality and authenticated encryption tests | crypto tests for encryption/decryption and authentication failure | Partially reduced; encryption is not integrated into persistent note storage |
| R-04 | Denial of Service | Input validation, container hardening, firewall default-deny incoming policy | Docker security configuration; UFW status and connectivity test | Partially reduced; resource exhaustion and application-level rate limiting remain concerns |
| R-05 | Elevation of Privilege | RBAC, authenticated sessions, server-side authorization, note ownership enforcement | security/access-tests.md; application authorization tests | Reduced for tested application access paths; broader privileged operations require further review |

## 3. Before and After Assessment

### R-01 – Information Disclosure

Before:
- Unauthorized access to sensitive application data was a priority concern.
- Note ownership and authorization required stronger enforcement.

After:
- Authentication and RBAC are implemented.
- Note ownership checks restrict access to authorized users.
- Passwords are protected with Argon2id hashing.

Residual risk:
- Note content remains plaintext in PostgreSQL.
- Database compromise or privileged database access may expose stored note content.
- Application-level encryption must be integrated and verified.

Assessment: PARTIALLY MITIGATED.

### R-02 – Credential and Key Disclosure

Before:
- Sensitive configuration and credential exposure could compromise the application.

After:
- `.env` is excluded from Git.
- `.env` permissions are restricted.
- TLS private key is stored outside the repository with restricted permissions.
- Git tracking was checked for actual environment and private key files.

Residual risk:
- Privileged local users may still access secrets.
- Legacy demo credential references require further cleanup.
- Production-grade centralized secret management has not been configured.

Assessment: PARTIALLY MITIGATED.

### R-03 – Data Tampering

Before:
- Unauthorized or undetected modification of sensitive data was a concern.

After:
- AES-256-GCM encryption functionality is implemented.
- Cryptographic tests cover encryption/decryption, nonce uniqueness, and authentication failure with an incorrect key.

Residual risk:
- AES-256-GCM has not been integrated into persistent note storage.
- End-to-end integrity protection of stored notes has not been demonstrated.

Assessment: PARTIALLY MITIGATED.

### R-04 – Denial of Service

Before:
- Application availability could be affected by excessive or malicious requests.

After:
- UFW is active with default deny incoming and allow outgoing policies.
- Docker runtime hardening uses non-root execution, dropped capabilities, and no-new-privileges.
- Container vulnerability scanning was performed.

Residual risk:
- Application-level rate limiting has not been verified.
- Resource exhaustion remains possible.
- Network segmentation has not been fully implemented or independently tested.

Assessment: PARTIALLY MITIGATED.

### R-05 – Elevation of Privilege

Before:
- Users might access functions or data beyond their assigned authorization.

After:
- RBAC is implemented.
- Registration assigns the USER role.
- Server-side authorization and note ownership checks are enforced.
- Access tests are documented.

Residual risk:
- Privileged administrative operations require further review.
- Authorization should be tested across every sensitive endpoint and operation.

Assessment: REDUCED FOR TESTED ACCESS PATHS.

## 4. Residual Risk Summary

The following issues remain open:

1. Integrate AES-256-GCM into persistent note storage.
2. Implement secure key management and rotation.
3. Review and remove unused legacy demo authentication references.
4. Implement application-level rate limiting.
5. Complete network segmentation and independent inbound testing.
6. Conduct broader authorization testing.
7. Evaluate database encryption at rest.

## 5. Overall Assessment

Security hardening has reduced several priority risks through stronger authentication, authorization, password hashing, session protection, firewall configuration, container hardening, TLS, and backup recovery testing.

However, the implementation does not eliminate all risks.

The most important remaining concerns are plaintext note storage, incomplete key management, application-level availability controls, and incomplete network segmentation.

These residual risks are explicitly recorded for further remediation rather than being classified as fully resolved.
