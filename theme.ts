import { createTheme } from '@mui/material/styles';

const grey200 = '#eaeaea';
const TEXT_SECONDARY = '#000';

const theme = createTheme({
    palette: {
        primary: {
            light: '#8ee0dd', // Light shade
            main: '#5bbeba',  // Main shade
            dark: '#2a9c98',  // Dark shade
            contrastText: '#ffffff', // Text color for contrast
        },
        secondary: {
            light: '#fff1d6', // Light shade
            main: '#fbe3b4',  // Main shade
            dark: '#c8b08a',  // Dark shade
            contrastText: '#000000', // Text color for contrast
        },
        grey: {
            50: '#f9f9f9',
            100: '#f4f4f4',
            200: grey200,
            300: '#d9d9d9',
            400: '#bfbfbf',
            500: '#a6a6a6',
            600: '#8c8c8c',
            700: '#737373',
            800: '#595959',
            900: '#404040',
        },
        text: {
            primary: '#fff',
            secondary: '#000',
        },
    },
    components: {
        MuiPaginationItem: {
            styleOverrides: {
                root: {
                    color: TEXT_SECONDARY,
                },
            },
        },
        MuiFormLabel: {
            styleOverrides: {
                root: {
                    fontSize: '1rem',
                    color: '#555',
                    marginBottom: '5px',
                    '@media (min-width:600px)': {
                        fontSize: '1.1rem',
                    },
                    '@media (min-width:960px)': {
                        fontSize: '1.3rem',
                    },
                },
            },
        },
        MuiInputBase: {
            styleOverrides: {
                root: {
                    fontSize: '1rem',
                    color: '#333',
                    marginBottom: '10px',
                    '@media (min-width:600px)': {
                        fontSize: '1.1rem',
                    },
                    '@media (min-width:960px)': {
                        fontSize: '1.3rem',
                    },
                },
            },
        },
        MuiLink: {
            styleOverrides: {
                root: {
                    fontSize: '1rem',
                    color: '#1976d2;',
                    marginBottom: '10px',
                    '@media (min-width:600px)': {
                        fontSize: '1.1rem',
                    },
                    '@media (min-width:960px)': {
                        fontSize: '1.3rem',
                    },
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    color: TEXT_SECONDARY, // Custom background color for Paper components
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    '&.Mui-disabled': {
                        backgroundColor: grey200, // Custom background color for disabled buttons
                        color: '#ffffff', // Custom text color for disabled buttons
                    },
                },
            },
        },
    },
    typography: {
        h1: {
            fontSize: '2rem',
            marginBottom: '30px',
            color: TEXT_SECONDARY,
            '@media (min-width:600px)': {
                fontSize: '3rem',
                marginBottom: '60px',
            },
            '@media (min-width:960px)': {
                fontSize: '4rem',
            },
        },
        h2: {
            fontSize: '1.5rem',
            fontWeight: 'bold',
            color: TEXT_SECONDARY,
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '2rem',
            },
            '@media (min-width:960px)': {
                fontSize: '2.5rem',
            },
        },
        h3: {
            fontSize: '1.3rem',
            color: TEXT_SECONDARY,
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1.75rem',
            },
            '@media (min-width:960px)': {
                fontSize: '2.25rem',
            },
        },
        h4: {
            fontSize: '1.1rem',
            fontWeight: 'bold',
            color: TEXT_SECONDARY,
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1.5rem',
            },
            '@media (min-width:960px)': {
                fontSize: '2rem',
            },
        },
        h5: {
            fontSize: '1.1rem',
            marginBottom: '30px',
            color: TEXT_SECONDARY,
            '@media (min-width:600px)': {
                fontSize: '1.5rem',
                marginBottom: '60px',
            },
            '@media (min-width:960px)': {
                fontSize: '2rem',
            },
        },
        h6: {
            fontSize: '0.875rem',
            fontWeight: 'bold',
            color: TEXT_SECONDARY,
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1.25rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.5rem',
            },
        },
        body1: {
            fontSize: '1rem',
            color: TEXT_SECONDARY,
            lineHeight: '1.6',
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1.3rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.9rem',
            },
        },
        body2: {
            fontSize: '1rem',
            color: TEXT_SECONDARY,
            '@media (min-width:600px)': {
                fontSize: '1.1rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.3rem',
            },
        },
        subtitle1: {
            fontSize: '1rem',
            color: TEXT_SECONDARY,
            lineHeight: '1.6',
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1.3rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.9rem',
            },
        },
        subtitle2: {
            fontSize: '0.875rem',
            color: TEXT_SECONDARY,
            lineHeight: '1.6',
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '1rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.3rem',
            },
        },
        caption: {
            fontSize: '0.75rem',
            color: TEXT_SECONDARY,
            lineHeight: '1.6',
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '0.875rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1rem',
            },
        },
        overline: {
            fontSize: '0.75rem',
            color: TEXT_SECONDARY,
            lineHeight: '1.6',
            marginBottom: '20px',
            '@media (min-width:600px)': {
                fontSize: '0.875rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1rem',
            },
        },
        button: {
            fontSize: '0.875rem',
            fontWeight: 'bold',
            color: TEXT_SECONDARY,
            '@media (min-width:600px)': {
                fontSize: '1rem',
            },
            '@media (min-width:960px)': {
                fontSize: '1.125rem',
            },
        },
    },
});

export default theme;