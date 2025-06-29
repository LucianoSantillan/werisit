import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: [
    '@storybook/addon-essentials', // incluye actions, controls, docs, viewport, etc.
    // '@storybook/addon-interactions', // para testing
  ],
  docs: {
    autodocs: true,
    // autodocs: false,
  },
};

export default config;
