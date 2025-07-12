import { Button as MuiButton, ButtonProps } from '@mui/material';


export interface MyButtonProps extends Omit<ButtonProps, 'variant'> {
  /** Variant value JSDoc */
  variant?: 'contained' | 'outlined';
}

/** Internally it is using MUIButton */
const Button: React.FC<MyButtonProps> = ({
  variant,
  ...props
}) => {
  return <MuiButton variant={variant} color="primary" {...props} />;
};

export default Button;
