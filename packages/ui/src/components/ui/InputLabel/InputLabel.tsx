import React from 'react';

export interface MyInputLabelProps {
  id?: string;
  style?: React.CSSProperties;
  className?: string;
  children?: React.ReactNode;
  htmlFor?: string;
}

/** InputLabel component using only custom props */
const InputLabel: React.FC<MyInputLabelProps> = ({
  id,
  style,
  className,
  children,
  htmlFor,
}) => {
  return (
    <label id={id} style={style} className={className} htmlFor={htmlFor}>
      {children}
    </label>
  );
};

export default InputLabel;