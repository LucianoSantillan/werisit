'use client';
import { Box, Typography, CircularProgress } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import { useRouter } from 'next/router';
import React, { useCallback, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { googleLogin, GoogleLoginParams, GoogleLoginResponse } from '@/infrastructure/http/browser/auth/auth';

import { routes } from '../../presentation/navigation/routes';

const LoginPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [loginToken, setLoginToken] = useState<string>('');

  const { mutateAsync: googleLoginCall } = useMutation<GoogleLoginResponse, Error, GoogleLoginParams>({
    mutationFn: googleLogin,
  });

  const handleSuccess = useCallback(async (response: any) => {
    const idToken = response.credential; // Adjust based on the actual response structure
  const handleSuccess = useCallback(async (response: any) => {
    const idToken = response.credential; // Adjust based on the actual response structure

    if (idToken) {
      setLoading(true);
      try {
        setLoginToken(idToken);
        await googleLoginCall({ token: idToken });
        router.push(routes.HOME);
      } catch (error) {
        console.error('Error sending token to server:', error);
      } finally {
        setLoading(false);
      }
    }
  }, [googleLoginCall, router]);
    console.error('Authentication Error:');
  }, []);

  function handleError(): void {
    throw new Error('Function not implemented.');
  }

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