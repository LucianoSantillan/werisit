import type { Meta, StoryObj } from '@storybook/react';

import Button, { MyButtonProps } from './Button';

const meta: Meta<MyButtonProps> = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'], // clave para que genere la documentación automáticamente
  args: {
    children: 'Click me',
    variant: 'contained',
  },
  argTypes: {
    color: {
      description: 'Color del botón',
      control: 'radio',
      options: ['primary', 'secondary', 'error'],
    },
    disabled: {
      description: 'Desactiva el botón',
      control: 'boolean',
    },
    onClick: {
      action: 'clicked',
      description: 'Función que se ejecuta al hacer click',
    },
  },

};

export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {
  args: {
    color: "secondary",
    disabled: false
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: 'Disabled',
  },
};

export const Secondary: Story = {
  args: {
    color: "primary",
    variant: 'outlined',
    children: 'Secondary',
  },
};
