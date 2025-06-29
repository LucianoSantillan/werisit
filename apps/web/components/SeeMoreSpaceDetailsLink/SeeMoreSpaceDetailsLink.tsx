import Link from '@mui/material/Link';
import { useTranslation } from 'next-i18next'
import React from 'react';

interface SeeMoreSpaceDetailsLinkProps {
  onClick: () => void;
}

const SeeMoreSpaceDetailsLink: React.FC<SeeMoreSpaceDetailsLinkProps> = ({ onClick }) => {
  const { t } = useTranslation();
  return (
    <Link
      component="button"
      variant="body2"
      onClick={onClick}
      sx={{ cursor: 'pointer', textDecoration: 'none' }}
    >
      {t("seeMoreSpaceDetails")}
    </Link>
  );
};

export default SeeMoreSpaceDetailsLink;