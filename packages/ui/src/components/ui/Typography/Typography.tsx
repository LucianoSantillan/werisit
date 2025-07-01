import { Typography as MuiTypography, TypographyProps } from '@mui/material';
import React from 'react';

// export interface MyTypographyProps extends TypographyProps {
//   // Add custom props if needed
//   children?: React.ReactNode;
// }

/** Typography component wrapping MUI Typography */
const Typography = ({ ...props }) => {
  return <MuiTypography {...props}/>
};

export default Typography;