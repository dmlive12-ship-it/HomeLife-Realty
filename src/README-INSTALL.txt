# HomeLife Realty — updated frontend files

## Included files
- `App.jsx` — existing application page retained, with the four-step buyer journey and mobile navigation.
- `styles.css` — premium navy, white and gold visual refresh inspired by the supplied reference image.
- `PropertyShowcase.jsx` — existing property listing API integration retained.
- `AdminPanel.jsx` — existing admin property management retained.

## Install
Copy these files into your project's `src/` folder, replacing the matching files:
- `src/App.jsx`
- `src/styles.css`
- `src/PropertyShowcase.jsx`
- `src/AdminPanel.jsx`

Keep your existing `main.jsx`, `server/`, `supabase/`, `.env`, `package.json`, application API, and any existing contract-related content unchanged.

## Important note about the four steps
The four-step panel is a buyer-facing visual guide only. No backend or database workflow was added or changed. The application card links to the existing application form. The later steps are labelled locked/pending so buyers understand that the application comes first. The existing success/cancel URL display remains in place.

After copying the files, run `npm run dev` from the project root.
