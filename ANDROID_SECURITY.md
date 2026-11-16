# AETHER Android Security & Privacy Baseline (v1.0.0)

## 1. Principles of Android Security in AETHER
AETHER adheres to a strict "Minimal Surface / Local-First / Defense-in-Depth" security philosophy.

1. **Minimal Android System Permissions:**
   - Only `INTERNET` and `ACCESS_NETWORK_STATE` are requested in `AndroidManifest.xml`.
   - No sensitive runtime permissions (Location, Contacts, Camera, Microphone, SMS, External Storage) are requested.
2. **Keystore & Secret Isolation:**
   - Release signing keys (`*.keystore`) are strictly kept outside the git repository.
   - Passwords and private credentials are passed via environment variables during compilation.
3. **No Sensitive Telemetry Logging:**
   - API tokens, passwords, and sensitive credentials are never logged to `console.log` or Android Logcat.
4. **Anti-Tampering & Replay Defense:**
   - Telemetry payloads are checked using SHA-256 integrity checksums.
   - A sliding window cache tracks packet headers to detect duplicate network transmissions or replay attacks.

---

## 2. Role-Based Access Control (RBAC) Matrix

AETHER enforces RBAC rules on both the state management service layer and the user interface. Client-side tampering cannot bypass service guards.

| Permission Action | Viewer | Operator | Engineer | Admin |
|---|:---:|:---:|:---:|:---:|
| `VIEW_TELEMETRY` | ✅ | ✅ | ✅ | ✅ |
| `VIEW_REPORTS` | ✅ | ✅ | ✅ | ✅ |
| `VIEW_ANALYTICS` | ✅ | ✅ | ✅ | ✅ |
| `TRIGGER_INTERVENTION` | ❌ | ✅ | ✅ | ✅ |
| `SWITCH_SCENARIO` | ❌ | ✅ | ✅ | ✅ |
| `ACKNOWLEDGE_ALARM` | ❌ | ✅ | ✅ | ✅ |
| `EDIT_THRESHOLDS` | ❌ | ❌ | ✅ | ✅ |
| `CALIBRATE_SENSORS` | ❌ | ❌ | ✅ | ✅ |
| `CONFIGURE_MODBUS` | ❌ | ❌ | ✅ | ✅ |
| `CONFIGURE_API_KEYS` | ❌ | ❌ | ❌ | ✅ |
| `BACKUP_RESTORE` | ❌ | ❌ | ❌ | ✅ |
| `MANAGE_USERS` | ❌ | ❌ | ❌ | ✅ |
| `SYSTEM_RESET` | ❌ | ❌ | ❌ | ✅ |

---

## 3. Tamper-Evident Audit Trail
Every critical action (`TRIGGER_INTERVENTION`, `EDIT_THRESHOLDS`, `SYSTEM_RESET`, etc.) creates an immutable audit entry:
```json
{
  "id": "audit_1731768840_9x8f2",
  "timestamp": "2026-11-16T14:54:00.000Z",
  "userId": "usr_engineer",
  "role": "Engineer",
  "action": "EDIT_THRESHOLDS",
  "resource": "CONFIG_THRESHOLDS",
  "status": "SUCCESS",
  "payloadHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "details": "Permission EDIT_THRESHOLDS granted for resource CONFIG_THRESHOLDS"
}
```
Unauthorized action attempts are logged with status `DENIED`.
