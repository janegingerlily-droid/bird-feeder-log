/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            colors: {
                ios: {
                    bg: '#F2F2F7',
                    card: '#FFFFFF',
                    blue: '#007AFF',
                    gray: '#8E8E93',
                    separator: '#C6C6C8',
                }
            }
        },
    },
    plugins: [],
}
