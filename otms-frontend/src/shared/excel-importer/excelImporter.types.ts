export interface ExcelPreviewResponse {
  sheetNames: string[];
  sheetIndex: number;
  sheetName: string;
  headerRow: number;
  headers: string[];
  totalRows: number;
  page: number;
  pageSize: number;
  rows: string[][];
  missingColumns: string[];
  duplicateColumns: string[];
}

export interface ExcelPreviewOptions {
  sheetIndex: number;
  headerRow: number;
  page: number;
  requiredColumns?: readonly string[];
}

export interface ExcelImporterProps {
  title?: string;
  requiredColumns?: readonly string[];
  // The module receives the original file, not only the displayed preview page.
  // Its existing backend must independently validate and persist the full file.
  onImport?: (file: File, preview: ExcelPreviewResponse) => void | Promise<void>;
}
