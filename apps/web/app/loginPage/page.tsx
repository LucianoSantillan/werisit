'use client';
import { Box, Typography, CircularProgress } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import { useRouter } from 'next/router';
import React, { useCallback, useState } from 'react';

import { useQuery } from '@/apps/web/hooks/useQuery';
import { googleLogin, GoogleLoginParams, GoogleLoginResponse } from '@/apps/web/routeHandlers/auth';

import { routes } from '../../../../routes';

const LoginPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { recall: googleLoginCall } = useQuery<GoogleLoginResponse, GoogleLoginParams>(
    (params) => googleLogin(params || { token: '' }),
    false
  );

  const handleSuccess = useCallback(async (response: any) => {
    const idToken = response.credential; // Adjust based on the actual response structure

    if (idToken) {
      setLoading(true);
      try {
        await googleLoginCall({ token: idToken });
        router.push(routes.HOME);
      } catch (error) {
        console.error('Error sending token to server:', error);
      } finally {
        setLoading(false);
      }
    }
  }, []);

  const handleError = useCallback(() => {
    console.error('Authentication Error:');
  }, []);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#fff',
        color: 'text.primary',
        gap: '20px'
      }}
    >
      <Typography sx={{ color: '#000' }}>Welcome!</Typography>
      {loading ? (
        <CircularProgress />
      ) : (
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={handleError}
          useOneTap
        />
      )}
    </Box>
  );
};

export default LoginPage;