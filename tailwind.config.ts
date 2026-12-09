import type { Config } from 'tailwindcss';
export default { content: ['./apps/web/**/*.{ts,tsx}'], theme: { extend: { colors: { ink:'#17211f', forest:'#174c3b', mint:'#e7f1ec', canvas:'#f5f7f5', line:'#e4e9e5', muted:'#748078', gold:'#d4a94f' }, boxShadow: { soft:'0 8px 28px rgba(20,45,34,.06)' } } }, plugins: [] } satisfies Config;
