import { AlertProps } from '@mui/material/Alert';
import React, { FC } from 'react';


interface SnackbarAlertProps {
  open: boolean;
  onClose: () => void;
  severity: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(function Alert(
  props,
  ref,
) {
  return <></>
  // <MuiAlert elevation={6} ref={ref} variant="filled" {...props} />;
});

const SnackbarAlert: FC<SnackbarAlertProps> = ({
  open,
  onClose,
  severity,
  message,
}) => {
  return (
    <></>
    // <Snackbar open={open} autoHideDuration={6000} onClose={onClose}>
    //   <Alert className={styles.alert} onClose={onClose} severity={severity}>
    //     {message}
    //   </Alert>
    // </Snackbar>
  );
};



export default SnackbarAlert;