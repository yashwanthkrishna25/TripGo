# Development Rules (`RULES.md`)

## General
- Keep UI components clean and separate from Firebase/Gemini service logic.
- Reuse shared UI primitives (`components/ui/*`, `components/reactbits/*`) and formatters (`utils/formatters.js`).
- Validate all form inputs (destination, days 1-14, positive budget) before invoking AI or Firestore.
- Never hardcode API secrets in committed source files; read via `import.meta.env.VITE_*`.
- Use only `lucide-react` / `react-icons` for icons (no raw emojis as UI icons, no AI-generated icon assets).
- Always provide loading, empty, and error states for every asynchronous operation.
- Verify `npm run lint` and `npm run build` pass after edits.
