# MultiQS project website

Angular 19 frontend for the MultiQS scientific project website. The backend will be implemented as ASP.NET Core Web API. Publications are intended to be stored as JSON and image files; no database is planned.

## Run locally

```bash
npm install
npm start
```

Open http://localhost:4200.

## Current implementation notes

- The page structure and visual hierarchy follow the supplied website mockup.
- Text content and project objectives are taken from `POSTER_MultiQS_ver3.pdf`.
- Partner institutions and external links follow the updated specification.
- The hero expects `public/assets/images/header-background.webp`, `logo-Quantera.png`, and `logo-MultiQS.png`.
- Replace the clearly named temporary image placeholders with the original project assets.
- Admin editing, publication file persistence, cookie consent, legal notice and ASP.NET Core API are planned follow-up work.