import { Html, Head, Main, NextScript } from 'next/document'
import React, { useEffect } from 'react'

import { validateEnv } from '@/apps/web/utils/validateEnv';

export default function Document() {

  useEffect(() => {
    

    try {
      validateEnv();
    }
    catch (error) {
      console.error('Environment validation failed:', error);
      throw error; // Re-throw the error to prevent the app from starting
    }
  }, []);
  return (
    <Html lang="en">
      <Head>
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}