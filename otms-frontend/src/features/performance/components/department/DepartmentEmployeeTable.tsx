import EmployeePerformanceTable, { type EmployeeTableProps } from "../summary/EmployeePerformanceTable";
export default function DepartmentEmployeeTable(props: EmployeeTableProps) {
  return <EmployeePerformanceTable {...props} title="Department Employees" />;
}
