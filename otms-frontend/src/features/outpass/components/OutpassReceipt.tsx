import { forwardRef } from "react";

import ThermalPrintLayout from
  "../../../components/common/printing/ThermalPrintLayout";

import type { OutpassPrintData } from
  "../types/outpass.types";

import {
  formatPrintDate,
  formatPrintTime,
  formatPrintDuration,
} from "../utils/outpassPrintUtils";

interface OutpassReceiptProps {
  data: OutpassPrintData;
  qrImageUrl: string;
  onQrLoad?: () => void;
  onQrError?: () => void;
}

interface ReceiptRowProps {
  label: string;
  value: string;
}

function ReceiptRow({ label, value }: ReceiptRowProps) {
  return (
    <div className="thermal-row">
      <span className="thermal-label">{label}</span>

      <span className="thermal-value">{value}</span>
    </div>
  );
}

const OutpassReceipt = forwardRef<
  HTMLDivElement,
  OutpassReceiptProps
>(function OutpassReceipt(
  { data, qrImageUrl, onQrLoad, onQrError },
  ref,
) {
  return (
    <ThermalPrintLayout ref={ref}>

      <header className="thermal-header">
        <h1 className="thermal-company-name">
          SANGHI
        </h1>

        <h2 className="thermal-title">
          EMPLOYEE OUTPASS
        </h2>
      </header>

      <hr className="thermal-divider" />

      <div className="thermal-pass-type">
        {data.passTypeName}
      </div>

      <div className="thermal-center">
        <strong>{data.passNumber}</strong>
      </div>

      <hr className="thermal-divider" />

      <ReceiptRow
        label="Employee Code"
        value={data.employeeCode}
      />

      <ReceiptRow
        label="Employee Name"
        value={data.employeeName}
      />

      <ReceiptRow
        label="Department"
        value={data.departmentName}
      />

      {data.designation && (
        <ReceiptRow
          label="Designation"
          value={data.designation}
        />
      )}

      <hr className="thermal-divider" />

      <ReceiptRow
        label="Issue Date"
        value={formatPrintDate(data.issuedAt)}
      />

      <ReceiptRow
        label="Issue Time"
        value={formatPrintTime(data.issuedAt)}
      />

      {data.allowedMinutes != null && (
        <ReceiptRow
          label="Allowed Duration"
          value={formatPrintDuration(
            data.allowedMinutes,
          )}
        />
      )}

      {data.reason && (
        <ReceiptRow
          label="Reason"
          value={data.reason}
        />
      )}

      <hr className="thermal-divider" />

      <div>
        <strong>ISSUED &amp; APPROVED BY</strong>

        <div>{data.issuedByName}</div>

        {data.issuedByDesignation && (
          <div>{data.issuedByDesignation}</div>
        )}

        <small>Digitally authorized</small>
      </div>

      <hr className="thermal-divider" />

      <div className="thermal-center">
        <img
          className="thermal-qr"
          src={qrImageUrl}
          alt="Outpass verification QR code"
          onLoad={onQrLoad}
          onError={onQrError}
        />

        <strong>
          {data.returnRequired
            ? "SCAN AT EXIT & ENTRY"
            : "SCAN AT EXIT"}
        </strong>
      </div>

      {data.verificationRequired && (
        <>
          <hr className="thermal-divider" />

          <div className="thermal-stamp">
            <strong>
              CHECKING GATE VERIFICATION
            </strong>

            <small>Stamp / Signature</small>
          </div>
        </>
      )}

      <hr className="thermal-divider" />

      <strong>INSTRUCTIONS</strong>

      <ol className="thermal-instructions">
        {data.verificationRequired && (
          <li>
            Obtain checking gate stamp before exit.
          </li>
        )}

        <li>Scan this pass at the exit gate.</li>

        {data.returnRequired && (
          <>
            <li>Retain this pass until your return.</li>
            <li>Scan again at the entry gate.</li>
          </>
        )}

        <li>Valid for one outing only.</li>
      </ol>

      <hr className="thermal-divider" />

      <footer className="thermal-footer">
        <div>System Generated Outpass</div>
        <div>No issuer signature required</div>
      </footer>

    </ThermalPrintLayout>
  );
});

export default OutpassReceipt;