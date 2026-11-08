import { Platform } from 'react-native';

const webCss = `
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');

  :root {
    --color-primary: #6C3AE0;
    --color-primary-light: #8B5CF6;
    --color-bg: #F6F5FC;
    --color-card: #FFFFFF;
  }

  /* Web cursor pointer for all interactive elements */
  button, [role="button"], a {
    cursor: pointer !important;
  }

  /* Remove default blue outline on web inputs */
  input, textarea, select {
    outline: none !important;
    font-family: 'Poppins', sans-serif !important;
  }

  /* Smooth transitions */
  * {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* Scrollbar aesthetics */
  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: #D8D3F0;
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #6C3AE0;
  }
`;

export function injectWebStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;

  const styleId = 'breaktime-web-css';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = webCss;
  document.head.appendChild(style);
}
