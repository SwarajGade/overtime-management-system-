package com.otms.sanghi.security;

public final class PermissionCodes {

    private PermissionCodes() {
    }

    // User management
    public static final String USER_VIEW = "USER_VIEW";
    public static final String USER_CREATE = "USER_CREATE";
    public static final String USER_UPDATE = "USER_UPDATE";
    public static final String USER_STATUS_UPDATE = "USER_STATUS_UPDATE";
    public static final String USER_PASSWORD_RESET = "USER_PASSWORD_RESET";
    public static final String USER_ROLE_ASSIGN = "USER_ROLE_ASSIGN";

    // Role management
    public static final String ROLE_VIEW = "ROLE_VIEW";
    public static final String ROLE_CREATE = "ROLE_CREATE";
    public static final String ROLE_UPDATE = "ROLE_UPDATE";
    public static final String ROLE_STATUS_UPDATE = "ROLE_STATUS_UPDATE";
    public static final String ROLE_PERMISSION_ASSIGN = "ROLE_PERMISSION_ASSIGN";

    // Permission management
    public static final String PERMISSION_VIEW = "PERMISSION_VIEW";
    public static final String PERMISSION_UPDATE = "PERMISSION_UPDATE";

    // Department management
    public static final String DEPARTMENT_VIEW = "DEPARTMENT_VIEW";
    public static final String DEPARTMENT_CREATE = "DEPARTMENT_CREATE";
    public static final String DEPARTMENT_UPDATE = "DEPARTMENT_UPDATE";
    public static final String DEPARTMENT_STATUS_UPDATE = "DEPARTMENT_STATUS_UPDATE";

    // Employee management
    public static final String EMPLOYEE_VIEW = "EMPLOYEE_VIEW";
    public static final String EMPLOYEE_CREATE = "EMPLOYEE_CREATE";
    public static final String EMPLOYEE_UPDATE = "EMPLOYEE_UPDATE";
    public static final String EMPLOYEE_STATUS_UPDATE = "EMPLOYEE_STATUS_UPDATE";
    public static final String EMPLOYEE_IMPORT = "EMPLOYEE_IMPORT";
    public static final String EMPLOYEE_EXPORT = "EMPLOYEE_EXPORT";
    public static final String EMPLOYEE_TRANSFER = "EMPLOYEE_TRANSFER";
    public static final String EMPLOYEE_ASSIGN = "EMPLOYEE_ASSIGN";
    public static final String EMPLOYEE_SALARY_VIEW = "EMPLOYEE_SALARY_VIEW";
    public static final String WORKFORCE_SCOPE_ALL = "WORKFORCE_SCOPE_ALL";
    public static final String ASSIGNMENT_SCOPE_ALL_READ = "ASSIGNMENT_SCOPE_ALL_READ";

    public static final String EMPLOYEE_ATTENDANCE_VIEW = "EMPLOYEE_ATTENDANCE_VIEW";
    public static final String EMPLOYEE_ATTENDANCE_UPDATE = "EMPLOYEE_ATTENDANCE_UPDATE";
    public static final String EMPLOYEE_ATTENDANCE_EXPORT = "EMPLOYEE_ATTENDANCE_EXPORT";

    // Overtime management
    public static final String OT_DASHBOARD_VIEW = "OT_DASHBOARD_VIEW";
    public static final String OT_REQUEST_VIEW = "OT_REQUEST_VIEW";
    public static final String OT_REQUEST_CREATE = "OT_REQUEST_CREATE";
    public static final String OT_REQUEST_BACKDATE_CREATE = "OT_REQUEST_BACKDATE_CREATE";
    public static final String OT_REQUEST_UPDATE = "OT_REQUEST_UPDATE";
    public static final String OT_REQUEST_SUBMIT = "OT_REQUEST_SUBMIT";

    // Production approval
    public static final String OT_PRODUCTION_APPROVE = "OT_PRODUCTION_APPROVE";
    public static final String OT_PRODUCTION_REJECT = "OT_PRODUCTION_REJECT";

    // General manager approval
    public static final String OT_GENERAL_MANAGER_APPROVE = "OT_GENERAL_MANAGER_APPROVE";
    public static final String OT_GENERAL_MANAGER_REJECT = "OT_GENERAL_MANAGER_REJECT";
    public static final String OT_GENERAL_MANAGER_SCOPE_ALL = "OT_GENERAL_MANAGER_SCOPE_ALL";

    // Management approval
    public static final String OT_MANAGEMENT_APPROVE = "OT_MANAGEMENT_APPROVE";
    public static final String OT_MANAGEMENT_REJECT = "OT_MANAGEMENT_REJECT";
    public static final String OT_MANAGEMENT_SCOPE_ALL = "OT_MANAGEMENT_SCOPE_ALL";

    // Reports and verification
    public static final String OT_REPORT_VIEW = "OT_REPORT_VIEW";
    public static final String OT_REPORT_EXPORT = "OT_REPORT_EXPORT";
    public static final String OT_REPORT_SCOPE_ALL = "OT_REPORT_SCOPE_ALL";
    public static final String OT_VERIFICATION_VIEW = "OT_VERIFICATION_VIEW";
    public static final String OT_VERIFICATION_UPDATE = "OT_VERIFICATION_UPDATE";

    // Outpass type management
    public static final String OUTPASS_PASS_TYPE_VIEW = "OUTPASS_PASS_TYPE_VIEW";
    public static final String OUTPASS_PASS_TYPE_CREATE = "OUTPASS_PASS_TYPE_CREATE";
    public static final String OUTPASS_PASS_TYPE_UPDATE = "OUTPASS_PASS_TYPE_UPDATE";
    public static final String OUTPASS_PASS_TYPE_STATUS_UPDATE = "OUTPASS_PASS_TYPE_STATUS_UPDATE";

    // Outpass operations
    public static final String OUTPASS_REQUEST_VIEW = "OUTPASS_REQUEST_VIEW";
    public static final String OUTPASS_REQUEST_CREATE = "OUTPASS_REQUEST_CREATE";
    public static final String OUTPASS_APPROVE = "OUTPASS_APPROVE";
    public static final String OUTPASS_VERIFY = "OUTPASS_VERIFY";
    public static final String OUTPASS_GATE = "OUTPASS_GATE";
    public static final String OUTPASS_CHECKPOINT_VIEW = "OUTPASS_CHECKPOINT_VIEW";
    public static final String OUTPASS_CHECKPOINT_MANAGE = "OUTPASS_CHECKPOINT_MANAGE";
    public static final String OUTPASS_REPORT_VIEW = "OUTPASS_REPORT_VIEW";
    public static final String OUTPASS_REPORT_EXPORT = "OUTPASS_REPORT_EXPORT";
    public static final String OUTPASS_REPORT_SCOPE_ALL = "OUTPASS_REPORT_SCOPE_ALL";
    public static final String OUTPASS_OPERATION_SCOPE_ALL = "OUTPASS_OPERATION_SCOPE_ALL";
    public static final String OUTPASS_REQUEST_CANCEL = "OUTPASS_REQUEST_CANCEL";

    // Application management
    public static final String APPLICATION_VIEW = "APPLICATION_VIEW";
    public static final String APPLICATION_CREATE = "APPLICATION_CREATE";
    public static final String APPLICATION_UPDATE = "APPLICATION_UPDATE";

    // osTicket
    public static final String OSTICKET_AGENT_LOGIN = "OSTICKET_AGENT_LOGIN";
    public static final String OSTICKET_CREATE_TICKET = "OSTICKET_CREATE_TICKET";

    // Performance reports
    public static final String PERFORMANCE_COSTING = "PERFORMANCE_COSTING";
    public static final String PERFORMANCE_EMPLOYEE = "PERFORMANCE_EMPLOYEE";

    // Audit management
    public static final String AUDIT_VIEW = "AUDIT_VIEW";

    // Verification application
    public static final String SALE_VERIFICATION_VIEW = "SALE_VERIFICATION_VIEW";
    public static final String SALE_VERIFICATION_UPDATE = "SALE_VERIFICATION_UPDATE";
    public static final String ATTENDANCE_VERIFICATION_VIEW = "ATTENDANCE_VERIFICATION_VIEW";
    public static final String ATTENDANCE_VERIFICATION_UPDATE = "ATTENDANCE_VERIFICATION_UPDATE";
    public static final String WASTAGE_VERIFICATION_VIEW = "WASTAGE_VERIFICATION_VIEW";
    public static final String WASTAGE_VERIFICATION_UPDATE = "WASTAGE_VERIFICATION_UPDATE";

    // overtime calculation
    public static final String OT_CALCULATION_VIEW = "OT_CALCULATION_VIEW";
    public static final String OT_CALCULATION_SCOPE_ALL = "OT_CALCULATION_SCOPE_ALL";
    public static final String OT_CALCULATION_JOB_VIEW = "OT_CALCULATION_JOB_VIEW";
    public static final String OT_CALCULATION_BACKFILL = "OT_CALCULATION_BACKFILL";
    public static final String OT_CALCULATION_RECALCULATE = "OT_CALCULATION_RECALCULATE";
    public static final String OT_CALCULATION_JOB_RETRY = "OT_CALCULATION_JOB_RETRY";

    // Daily Productivity - Work Type Management
    public static final String WORK_TYPE_VIEW = "WORK_TYPE_VIEW";
    public static final String WORK_TYPE_CREATE = "WORK_TYPE_CREATE";
    public static final String WORK_TYPE_UPDATE = "WORK_TYPE_UPDATE";
}
