import { Button, createTheme, Modal, PasswordInput, TextInput, type MantineColorsTuple } from '@mantine/core';

// Leaf green of the grass, from light to the deep canopy.
const forest: MantineColorsTuple = [
  '#eef9e8', '#d9f0cc', '#b5e39c', '#8fd56a', '#6cc24a',
  '#58ad38', '#45922b', '#357522', '#275a1d', '#1f4d3a'
];

// Red of the chained heart, for errors and leaving actions.
const ember: MantineColorsTuple = [
  '#fdeeea', '#f8d6cd', '#f0ab9a', '#e77e64', '#de5a3d',
  '#c8452f', '#a93926', '#8a2e1f', '#6c2418', '#4f1a11'
];

export const theme = createTheme({
  primaryColor: 'forest',
  primaryShade: 7,
  colors: { forest, ember },
  black: '#3a2418',
  white: '#fffaf0',
  defaultRadius: 0,
  fontFamily: '"Pixelify Sans", system-ui, sans-serif',
  headings: {
    fontFamily: '"Press Start 2P", ui-monospace, monospace',
    fontWeight: '400'
  },
  focusRing: 'auto',
  cursorType: 'pointer',
  components: {
    Button: Button.extend({ classNames: { root: 'pixel-button' } }),
    TextInput: TextInput.extend({ classNames: { input: 'pixel-input', label: 'pixel-label', description: 'pixel-description' } }),
    PasswordInput: PasswordInput.extend({ classNames: { input: 'pixel-input', label: 'pixel-label', description: 'pixel-description' } }),
    Modal: Modal.extend({
      defaultProps: { centered: true, radius: 0 },
      classNames: { content: 'pixel-modal', header: 'pixel-modal-header', title: 'pixel-modal-title' }
    })
  }
});
