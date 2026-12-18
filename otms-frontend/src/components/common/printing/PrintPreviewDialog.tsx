import type { ReactNode } from "react";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";

import PrintOutlinedIcon from
  "@mui/icons-material/PrintOutlined";

interface PrintPreviewDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onPrint: () => void;
  printDisabled?: boolean;
}

export default function PrintPreviewDialog({
  open,
  title,
  children,
  onClose,
  onPrint,
  printDisabled = false,
}: PrintPreviewDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>{title}</DialogTitle>

      <DialogContent dividers>
        <Box
          sx={{
            bgcolor: "action.hover",
            p: 2,
            overflowX: "auto",
            display: "flex",
            justifyContent: "center",
          }}
        >
          {children}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>

        <Button
          variant="contained"
          startIcon={<PrintOutlinedIcon />}
          onClick={onPrint}
          disabled={printDisabled}
        >
          Print
        </Button>
      </DialogActions>
    </Dialog>
  );
}