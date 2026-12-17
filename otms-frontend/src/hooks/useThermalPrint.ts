import { useRef } from "react";
import { useReactToPrint } from "react-to-print";

export function useThermalPrint(documentTitle: string) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle,
    pageStyle: `
      @page {
        margin: 0;
      }

      body {
        margin: 0;
        padding: 0;
      }
    `,
  });

  return {
    printRef,
    handlePrint,
  };
}