import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The dev source picker's "Open" buttons open files through Vite. Without this, Vite only finds
// VS Code when it is already running, and otherwise falls back to Windows' default app (Notepad).
// Set LAUNCH_EDITOR yourself to use a different editor.
const vscode = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'Code.exe')
if (!process.env.LAUNCH_EDITOR && vscode && existsSync(vscode)) process.env.LAUNCH_EDITOR = vscode

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
})
