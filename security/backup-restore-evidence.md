# SecretNote – Database Backup and Restore Evidence

## 1. Environment

| Component | Details |
|---|---|
| Application | SecretNote |
| Database | PostgreSQL 18.6 |
| Operating System | Ubuntu 24.04.5 LTS |
| Database User | secretnote |
| Source Database | secretnote |
| Restore Test Database | secretnote_restore_test |
| Backup Format | PostgreSQL Custom Format (-Fc) |

## 2. Backup Procedure

A database backup was created using `pg_dump`:

    pg_dump -h 127.0.0.1 -U secretnote -d secretnote -W -Fc -f ~/secretnote-backup-20261224.dump

Backup evidence:

- File: `secretnote-backup-20261224.dump`
- Location: `/home/andhika/`
- Size: 8.5 KB
- Backup timestamp: 2026-12-24 22:39:20 WIB
- Format: Custom
- Compression: gzip

The backup archive was inspected using `pg_restore --list`.

## 3. Backup Contents Verification

The archive contains the following database objects:

- Role enum
- User table
- Session table
- Note table
- _prisma_migrations table
- Table data
- Primary key constraints
- Unique indexes
- Foreign key constraints

The archive inspection reported 25 TOC entries.

## 4. Restore Test

A separate test database was created:

    sudo -u postgres createdb -O secretnote secretnote_restore_test

The backup was restored into the test database:

    pg_restore -h 127.0.0.1 -U secretnote -d secretnote_restore_test -W ~/secretnote-backup-20261224.dump

Restore test timestamp:

2026-12-24 22:42:04 WIB

The restore command completed without displaying an error.

## 5. Restore Verification

The restored database was checked using:

    psql -h 127.0.0.1 -U secretnote -d secretnote_restore_test -W -c '\dt'

Result:

| Restored Table | Status |
|---|---|
| Note | Restored |
| Session | Restored |
| User | Restored |
| _prisma_migrations | Restored |

Total restored tables: 4.

The restore test was performed against a separate database. The original `secretnote` database was not overwritten.

## 6. Recovery Assessment

The backup archive was readable and the database objects were successfully restored into a separate PostgreSQL database.

This demonstrates that the backup can be used for database recovery.

Limitations:

- The test was performed on the same VM and PostgreSQL instance.
- Offsite backup storage has not been configured.
- Application-level recovery and end-to-end service recovery were not measured.
- RTO and RPO targets have not yet been formally established.

## 7. Conclusion

The SecretNote PostgreSQL backup and restore procedure was successfully tested on 24 December 2026.

The backup archive was validated and four database tables were restored successfully into a separate test database without modifying the original database.
