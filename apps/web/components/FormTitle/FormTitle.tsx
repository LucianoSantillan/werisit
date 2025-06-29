import { Typography } from '@mui/material';
import React from 'react';

interface FormTitleProps {
  title: string;
}

const FormTitle: React.FC<FormTitleProps> = ({ title }) => {
  return (
    <Typography variant="h5" component="h2" sx={{marginBottom: "1rem"}}>
      {title}
    </Typography>
  );
};

export default FormTitle;