import { Button, Stack } from "@mui/material";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";

export default function PerformanceExportButtons({ onExport, onPrint }: { onExport?: () => void; onPrint?: () => void }) {
  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", "@media print": { display: "none" } }}>
      {onExport && <Button size="small" variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={onExport}>Export demo CSV</Button>}
      {onPrint && <Button size="small" variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={onPrint}>Print / Save PDF</Button>}
    </Stack>
  );
}
