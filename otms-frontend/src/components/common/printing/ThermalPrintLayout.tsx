import { forwardRef, type ReactNode } from "react";

import "./thermal-print.css";

interface ThermalPrintLayoutProps {
  children: ReactNode;
}

const ThermalPrintLayout = forwardRef<
  HTMLDivElement,
  ThermalPrintLayoutProps
>(function ThermalPrintLayout({ children }, ref) {
  return (
    <div ref={ref} className="thermal-receipt">
      {children}
    </div>
  );
});

export default ThermalPrintLayout;