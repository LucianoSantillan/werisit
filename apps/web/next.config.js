// const withPWA = require('next-pwa')({
//   dest: 'public',
//   disable: !prod,
// });

const { i18n } = require('./next-i18next.config');

const nextConfig = {
  transpilePackages: ['@tu-org/ui'],
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.module.rules.push({
        test: /\.test\.tsx?$/,
        use: 'ignore-loader',
      });
    }
    return config;
  },
  i18n,
};

// module.exports = withPWA(nextConfig);
module.exports = nextConfig;