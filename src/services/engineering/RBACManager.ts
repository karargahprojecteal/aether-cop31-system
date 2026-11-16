/**
 * AETHER Role-Based Access Control (RBAC) & Audit Logging Service
 * Enforces role permissions on state & service layers, prevents untrusted client tampering,
 * and maintains a reliable audit trail.
 */

export type UserRole = 'Viewer' | 'Operator' | 'Engineer' | 'Admin';

export type Permission =
  | 'VIEW_TELEMETRY'
  | 'VIEW_REPORTS'
  | 'VIEW_ANALYTICS'
  | 'TRIGGER_INTERVENTION'
  | 'SWITCH_SCENARIO'
  | 'ACKNOWLEDGE_ALARM'
  | 'EDIT_THRESHOLDS'
  | 'CALIBRATE_SENSORS'
  | 'CONFIGURE_MODBUS'
  | 'CONFIGURE_API_KEYS'
  | 'BACKUP_RESTORE'
  | 'MANAGE_USERS'
  | 'SYSTEM_RESET';

export interface AuditEntry {
  id: string;
  timestamp: string; // ISO 8601
  userId: string;
  role: UserRole;
  action: Permission | string;
  resource: string;
  status: 'SUCCESS' | 'DENIED';
  payloadHash?: string;
  details?: string;
}

export interface UserSession {
  userId: string;
  username: string;
  role: UserRole;
  token?: string;
}

export class RBACManager {
  private static readonly ROLE_PERMISSIONS: Record<UserRole, Set<Permission>> = {
    Viewer: new Set([
      'VIEW_TELEMETRY',
      'VIEW_REPORTS',
      'VIEW_ANALYTICS',
    ]),
    Operator: new Set([
      'VIEW_TELEMETRY',
      'VIEW_REPORTS',
      'VIEW_ANALYTICS',
      'TRIGGER_INTERVENTION',
      'SWITCH_SCENARIO',
      'ACKNOWLEDGE_ALARM',
    ]),
    Engineer: new Set([
      'VIEW_TELEMETRY',
      'VIEW_REPORTS',
      'VIEW_ANALYTICS',
      'TRIGGER_INTERVENTION',
      'SWITCH_SCENARIO',
      'ACKNOWLEDGE_ALARM',
      'EDIT_THRESHOLDS',
      'CALIBRATE_SENSORS',
      'CONFIGURE_MODBUS',
    ]),
    Admin: new Set([
      'VIEW_TELEMETRY',
      'VIEW_REPORTS',
      'VIEW_ANALYTICS',
      'TRIGGER_INTERVENTION',
      'SWITCH_SCENARIO',
      'ACKNOWLEDGE_ALARM',
      'EDIT_THRESHOLDS',
      'CALIBRATE_SENSORS',
      'CONFIGURE_MODBUS',
      'CONFIGURE_API_KEYS',
      'BACKUP_RESTORE',
      'MANAGE_USERS',
      'SYSTEM_RESET',
    ]),
  };

  private static currentSession: UserSession = {
    userId: 'usr_default_admin',
    username: 'AETHER Lead Operator',
    role: 'Admin',
  };

  private static auditLog: AuditEntry[] = [];
  private static readonly MAX_AUDIT_LOGS = 1000;

  /**
   * Sets current active user session
   */
  public static setSession(session: UserSession): void {
    this.currentSession = session;
    this.logAudit({
      userId: session.userId,
      role: session.role,
      action: 'SESSION_CHANGE',
      resource: 'AUTH',
      status: 'SUCCESS',
      details: `Switched session to ${session.username} with role ${session.role}`,
    });
  }

  public static getSession(): UserSession {
    return { ...this.currentSession };
  }

  /**
   * Checks if the active user role has the required permission.
   */
  public static hasPermission(permission: Permission, overrideRole?: UserRole): boolean {
    const role = overrideRole || this.currentSession.role;
    const permissions = this.ROLE_PERMISSIONS[role];
    return permissions ? permissions.has(permission) : false;
  }

  /**
   * Enforces permission check. Throws or returns error if unauthorized.
   * Logs attempt to the audit log.
   */
  public static enforce(
    permission: Permission,
    resource: string,
    payloadHash?: string
  ): boolean {
    const isAllowed = this.hasPermission(permission);
    
    this.logAudit({
      userId: this.currentSession.userId,
      role: this.currentSession.role,
      action: permission,
      resource,
      status: isAllowed ? 'SUCCESS' : 'DENIED',
      payloadHash,
      details: isAllowed 
        ? `Permission ${permission} granted for resource ${resource}`
        : `Access DENIED for role ${this.currentSession.role} trying to execute ${permission} on ${resource}`,
    });

    if (!isAllowed) {
      console.warn(`[AETHER Security] Access DENIED: Role '${this.currentSession.role}' cannot perform '${permission}' on '${resource}'.`);
    }

    return isAllowed;
  }

  /**
   * Append an entry to the audit log
   */
  public static logAudit(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
    const fullEntry: AuditEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };

    this.auditLog.unshift(fullEntry);
    if (this.auditLog.length > this.MAX_AUDIT_LOGS) {
      this.auditLog.pop();
    }

    return fullEntry;
  }

  /**
   * Returns recent audit logs
   */
  public static getAuditLogs(): AuditEntry[] {
    return [...this.auditLog];
  }

  /**
   * Clears audit log (Admin only)
   */
  public static clearAuditLogs(): boolean {
    if (!this.enforce('SYSTEM_RESET', 'AUDIT_LOG')) {
      return false;
    }
    this.auditLog = [];
    return true;
  }
}
