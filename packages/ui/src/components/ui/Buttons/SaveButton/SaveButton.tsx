import SaveIcon from '@mui/icons-material/Save';
import LoadingButton from '@mui/lab/LoadingButton';
import { SxProps, Theme } from '@mui/material';
import React from 'react';
// import { BTN_BACKGROUND } from '@/apps/web/constants/colors';
import { useTranslation } from 'react-i18next';

interface SaveButtonProps {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
  sx?: SxProps<Theme>
}

const SaveButton: React.FC<SaveButtonProps> = ({ onClick, loading, disabled, sx }) => {
  const { t } = useTranslation();

  return (
    <LoadingButton
      sx={{ marginTop: "20px", marginLeft: "auto", ...sx }}
      size="small"
      color="primary"
      onClick={onClick}
      loading={loading}
      loadingPosition="start"
      disabled={disabled}
      startIcon={<SaveIcon />}
      variant="contained"
    >
      <span>{t("save")}</span>
    </LoadingButton>
  );
};

export default SaveButton;