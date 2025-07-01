import { InputLabel as MuiInputLabel, InputLabelProps } from '@mui/material';
import React from 'react';

export interface MyInputLabelProps extends InputLabelProps {
  // Add custom props if needed
}

/** InputLabel component wrapping MUI InputLabel */
const InputLabel: React.FC<MyInputLabelProps> = (props) => {
  return <MuiInputLabel {...props} />;
};

export default InputLabel;