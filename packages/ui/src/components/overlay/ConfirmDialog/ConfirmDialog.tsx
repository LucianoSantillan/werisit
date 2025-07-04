
import { Dialog, DialogTitle, DialogActions, Button } from '@mui/material';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
};

const ConfirmDialog = ({ open, title, onConfirm, onCancel, children }: ConfirmDialogProps) => (
  <Dialog open={open} onClose={onCancel}>
    <DialogTitle>{title}</DialogTitle>
    {children}
    <DialogActions>
      <Button onClick={onCancel} color="primary">Cancel</Button>
      <Button onClick={onConfirm} color="error" variant="contained">Confirm</Button>
    </DialogActions>
  </Dialog>
);

export default ConfirmDialog;