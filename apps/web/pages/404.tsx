import { Box, Typography, Button } from '@mui/material';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import React from 'react';

const Custom404: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();

  const handleGoHome = () => {
    router.push('/');
  };

  return (
    <>
      <Head>
        <title>{t('page_not_found_title')}</title>
      </Head>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          textAlign: 'center',
          backgroundColor: '#f0f0f0',
          padding: '20px',
        }}
      >
        <Typography variant="h1" component="h1" gutterBottom>
          {t('oops')}
        </Typography>
        <Typography variant="h5" component="h2" gutterBottom>
          {t('page_not_found_message')}
        </Typography>
        <Button variant="contained" color="primary" onClick={handleGoHome} sx={{ mt: 2 }}>
          {t('go_to_home')}
        </Button>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 4 }}>
          {t('page_not_found_404')}
        </Typography>
      </Box>
    </>
  );
};

export async function getStaticProps({ locale }: { locale: string }) {
  return {
    props: {
      ...(await serverSideTranslations(locale || 'es', ['common'])),
    },
  };
}

export default Custom404;