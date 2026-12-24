# SecretNote – Incident Response Playbook

## 1. Purpose

This playbook defines the response procedure for security incidents affecting the SecretNote application and its supporting infrastructure.

The objective is to provide a consistent process for detection, analysis, containment, eradication, recovery, and post-incident evaluation.

## 2. Incident Response Roles

| Role | Responsibility |
|---|---|
| Incident Coordinator | Coordinates incident handling, severity assessment, and response decisions |
| System Administrator | Reviews server logs, manages firewall rules, and performs infrastructure containment |
| Application Developer | Investigates application behavior, authentication, authorization, and code vulnerabilities |
| Database Administrator | Secures database access, performs backup recovery, and verifies data integrity |

For this academic lab, these roles may be performed by the same student.

## 3. Incident Severity Classification

| Severity | Description | Initial Response Target |
|---|---|---|
| HIGH | Sensitive file probing, suspected credential exposure, or potential data compromise | Immediate review |
| MEDIUM | Scanner activity, repeated suspicious requests, or unusual endpoint access | Review within 30 minutes |
| LOW | Isolated suspicious event without evidence of compromise | Review during routine monitoring |

These are proposed operational targets for the lab, not measured response-time results.

## 4. Incident Response Lifecycle

### Phase 1 – Detection

1. Review Nginx access logs.
2. Execute the detection script.
3. Identify the source IP, timestamp, requested path, and HTTP status.
4. Assign an initial severity based on the detection rule.

Detection command:

    sudo python3 security/detect-nginx.py

### Phase 2 – Analysis and Triage

1. Review the matching access log entries.
2. Determine whether the event is a controlled test, normal application behavior, or suspicious activity.
3. Check whether sensitive files or protected application resources were disclosed.
4. Identify whether the event is a true positive or false positive.
5. Escalate confirmed high-severity incidents to the Incident Coordinator.

### Phase 3 – Containment

Depending on the incident:

- Preserve relevant logs before making changes.
- Restrict suspicious source IP addresses through UFW when appropriate.
- Disable or suspend compromised accounts through an authorized administrative procedure.
- Revoke affected sessions when account compromise is suspected.
- Restrict access to exposed secrets and rotate affected credentials.
- Isolate the affected service if compromise is confirmed.

Containment actions must be based on evidence and must avoid blocking legitimate administrative access.

### Phase 4 – Eradication

1. Identify and remove the root cause.
2. Patch vulnerable application components.
3. Remove unauthorized files or configuration changes.
4. Rotate exposed credentials and keys.
5. Verify application configuration and access permissions.

### Phase 5 – Recovery

1. Confirm that the application and database are safe to restore.
2. Restore the database from a verified backup if data integrity is affected.
3. Verify database tables and application connectivity.
4. Restart affected services when required.
5. Verify HTTPS, authentication, authorization, and application functionality.
6. Monitor logs for recurring suspicious activity.

### Phase 6 – Post-Incident Review

1. Record the incident timeline.
2. Document the root cause and impact.
3. Evaluate containment and recovery effectiveness.
4. Update detection rules if necessary.
5. Record residual risks and corrective actions.

## 5. Incident Decision Points

| Question | Decision |
|---|---|
| Is the event recorded in the logs? | If no, investigate logging coverage |
| Does the event match a detection rule? | If yes, proceed to analysis |
| Is the activity legitimate? | If yes, classify as false positive or expected behavior |
| Is sensitive information exposed? | If yes, escalate as HIGH severity |
| Is compromise confirmed? | If yes, perform containment and eradication |
| Is the system safe to recover? | If yes, restore or resume service and validate |

## 6. Recovery Objectives

The following values are proposed initial targets for the academic lab.

| Metric | Target | Notes |
|---|---|---|
| RTO | 4 hours | Proposed maximum time to restore the application service |
| RPO | 24 hours | Proposed maximum acceptable data loss measured from the latest valid backup |

Actual recovery time and data loss were not measured during the backup restore test. The targets require further validation through a complete service recovery exercise.

## 7. Incident Simulation – Sensitive Path Probing

### Scenario

A request is sent to a sensitive configuration path:

    GET /.env

### Detection Evidence

- Timestamp: 24 December 2026, 22:49:04 WIB
- Source: ::1
- HTTP status: 404
- Detection rule: SENSITIVE_PATH_PROBE
- Severity: HIGH

### Response Procedure

1. Detection script identifies the sensitive path request.
2. Incident Coordinator reviews the alert.
3. System Administrator checks Nginx access logs.
4. The request is confirmed as a controlled simulation.
5. The HTTP 404 response is verified.
6. No exposed file or successful unauthorized access is demonstrated.
7. The event is recorded as a controlled true-positive detection test.
8. The detection result and evidence are retained for evaluation.

### Simulation Outcome

The detector successfully generated a HIGH severity alert for the sensitive path request.

Nginx returned HTTP 404. The test did not demonstrate successful file disclosure or system compromise.

No production containment action was necessary because the event was a controlled local simulation.

## 8. Lessons Learned

- Security logs provide useful evidence for incident investigation.
- Detection rules must distinguish suspicious behavior from normal application activity.
- Backup restoration must be tested rather than assumed.
- Time synchronization is important for reliable event correlation.
- Incident response procedures should be reviewed and tested regularly.

## 9. Limitations

- The incident simulation was conducted locally.
- No real external attack or confirmed compromise occurred.
- The detection script is manually executed and does not provide continuous monitoring.
- Automated account suspension and session revocation workflows have not been implemented as part of this playbook.
- RTO and RPO values are proposed targets, not validated operational guarantees.

## 10. Conclusion

This playbook establishes a structured incident response process for SecretNote.

The controlled sensitive-path probing simulation demonstrated the detection and analysis stages. Containment, eradication, and recovery procedures are documented for future incident handling and require additional end-to-end simulation.
