export interface CellMainKariger {
    id: number;
    employeeCode: string;
    fullName: string;
    departmentId: number;
    departmentCode: string;
    departmentName: string;
    designation: string | null;
    workType: string | null;
    mainKariger: boolean;
    active: boolean;
}

export interface DailyProductivityRow {
    mainKarigerId: number;
    employeeCode: string;
    fullName: string;
    departmentId: number;
    departmentName: string;
    workType: string | null;

    subKarigerCount: number;
    karigerCount: number;

    mainKarigerPresentDays: number;
    subKarigerPresentDays: number;
    presentDays: number;
}