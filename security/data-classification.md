# SecretNote – Data Classification and Secret Management

## 1. Purpose

This document defines the classification of SecretNote application data, access requirements, protection controls, and remaining security risks.

## 2. Data Classification

| Data Asset | Classification | Protection Requirement |
|---|---|---|
| User password | Restricted | Store only Argon2id password hashes; never store plaintext passwords |
| Session token | Restricted | Store token hashes; use secure and HttpOnly cookies |
| Note title and content | Confidential | Restrict access to authorized note owners |
| User profile data | Confidential | Restrict access through authentication and authorization |
| Application security logs | Internal | Limit access and avoid recording passwords or session secrets |
| Application configuration (.env) | Restricted | Exclude from Git and restrict filesystem permissions |
| TLS private key | Restricted | Restrict filesystem access to privileged users |

## 3. Existing Security Controls

### 3.1 Password Protection

SecretNote uses Argon2id for password hashing.

- Passwords are not stored as plaintext.
- Password verification uses the password hashing implementation.
- Password hashing configuration is documented in password-security.md.

### 3.2 Session Protection

Application session cookies use the following settings in production:

- HttpOnly: enabled
- Secure: enabled
- SameSite: Lax
- Path: /

Session records store token hashes rather than raw session tokens.

### 3.3 Access Control

The application implements authentication, role-based access control (RBAC), and note ownership checks.

Users must be authenticated before accessing protected note functionality. Note access is restricted according to ownership and authorization rules.

### 3.4 Configuration and Secret Protection

The application uses an environment file for database configuration.

Verified controls:

- `.env` is excluded by `.gitignore`.
- `.env` file permissions are restricted to the owner.
- No actual `.env` file was found in tracked Git files.
- Nginx TLS private key permissions are restricted.
- The TLS private key is stored outside the Git repository.

## 4. Data Storage and Encryption Status

The application uses PostgreSQL for persistent data storage.

Important limitation:

- Passwords are protected using Argon2id hashing.
- Session tokens are stored as hashes.
- Note content is currently stored in plaintext in the database.
- Application-level AES-256-GCM functionality exists in the project, but end-to-end encryption of stored notes has not been integrated and verified.

Therefore, the application must not be described as providing end-to-end encrypted note storage.

Database-level encryption at rest has also not been verified in this environment.

## 5. Secret Management Risks

| Risk | Current Control | Residual Risk |
|---|---|---|
| Password disclosure | Argon2id hashing | Password reuse and weak user passwords remain possible |
| Session theft | HttpOnly and Secure cookies | Compromised client devices may expose active sessions |
| Database credential exposure | .env excluded from Git and restricted permissions | Local privileged users may still access configuration |
| TLS private key exposure | Restricted filesystem permissions | Self-signed certificate is not trusted by default browsers |
| Note content disclosure | Authentication and ownership checks | Database administrators or database compromise may expose plaintext note content |

## 6. Git Secret Audit

The repository was checked for environment and credential files.

Verified findings:

- `.env` is ignored by Git.
- No actual `.env` file is tracked.
- No private TLS key file is tracked.
- `.env.example` is present as a sample configuration file.
- Legacy demo credential references exist in the codebase but were not found to be called by the active application code during the audit.

The sample configuration and legacy demo code should be reviewed before production deployment.

## 7. Security Recommendations

1. Integrate AES-256-GCM encryption into the note creation and retrieval workflow.
2. Introduce dedicated key management with restricted access.
3. Enable and verify database encryption at rest where supported.
4. Replace the self-signed TLS certificate with a trusted certificate for production.
5. Review and remove unused legacy demo authentication code and sample credentials.
6. Maintain regular backup and restore testing.
7. Review security logs and restrict access to sensitive log information.

## 8. Conclusion

SecretNote implements several important data protection controls, including Argon2id password hashing, hashed session tokens, secure cookie settings, authentication, authorization, and restricted configuration file permissions.

However, note content remains stored in plaintext in the database, and application-level encryption has not yet been integrated into the note workflow.

These limitations are documented as residual risks and should be addressed before production use with sensitive information.
