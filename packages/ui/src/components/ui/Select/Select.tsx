import React from "react";
import { Select as MuiSelect, MenuItem, SelectProps as MuiSelectProps, InputAdornment, IconButton } from "@mui/material";
import ClearIcon from '@mui/icons-material/Clear';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string | number;
  options: SelectOption[];
  onChange: (value: string | number) => void;
  displayEmpty?: boolean;
  disabled?: boolean;
  endAdornment?: React.ReactNode;
  id?: string;
  labelId?: string;
}

export const Select: React.FC<SelectProps> = ({
  value,
  options,
  onChange,
  displayEmpty,
  disabled,
  endAdornment,
  id,
  labelId,
}) => (
  <MuiSelect
    id={id}
    labelId={labelId}
    value={value}
    onChange={e => onChange(e.target.value)}
    displayEmpty={displayEmpty}
    disabled={disabled}
    endAdornment={value && (
      <InputAdornment position="end">
        <IconButton
        //  onClick={onClear} 
        //  aria-label={t('clear')}
         >
          <ClearIcon />
        </IconButton>
      </InputAdornment>
    )
    }
    fullWidth
  >
    {displayEmpty && (
      <MenuItem value="">
        <em>--</em>
      </MenuItem>
    )}
    {options.map(opt => (
      <MenuItem key={opt.value} value={opt.value} disabled={opt.disabled}>
        {opt.label}
      </MenuItem>
    ))}
  </MuiSelect>
);

export default Select;