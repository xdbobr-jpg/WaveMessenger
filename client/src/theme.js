import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#6750A4', // Material You purple
    },
    background: {
      default: '#E3E3E3', // Светло-серый фон как на скрине справа
      paper: '#C4C4C4',   // Темнее для сайдбара
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
            borderRadius: 16,
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: '20px',
          textTransform: 'none',
        },
      },
    },
  },
});

export default theme;