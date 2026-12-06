# Andrei Roman — Portfolio

Personal portfolio for Andrei Roman: founder of Altus, Kinetiq Science and Shad, and systems integration engineer.

The home page is a WebGL scene. A depth-parallax portrait sits over a soft topographic backdrop. A faint wireframe helmet marks where a race helmet lives, and moving the cursor reveals it. Work, About and Contact are separate pages with their own routes.

## Stack

- React 19 and TypeScript, built with Vite
- three.js for the home scene (loaded as a separate chunk after the first paint)
- A small History API router, with no routing library
- Deployed on Vercel (`vercel.json` rewrites all routes to `index.html`)

## Structure

```
src/
  pages/        Home (WebGL scene), Work, About, Contact
  gl/           three.js scene and shaders for the home page
  data.ts       Projects, experience, skills and links
  router.tsx    Link, navigate and usePath
  Header.tsx    Fixed header with the page tabs
public/assets/  Portrait, depth map, helmet cutout and mesh, project images
```

## Scripts

| Command           | What it does                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the Vite dev server             |
| `npm run build`   | Type-check and build to `dist/`       |
| `npm run preview` | Serve the production build            |

## Content

All copy lives in `src/data.ts`. Project icons and photos are in `public/assets/`.
