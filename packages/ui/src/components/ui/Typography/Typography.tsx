import { Typography as MuiTypography } from '@mui/material';

/** Typography component wrapping MUI Typography */
const Typography = ({ ...props }) => {
  return <MuiTypography {...props}/>
};

export default Typography;