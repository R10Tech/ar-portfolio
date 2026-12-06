# Andrei Roman — Portfolio

Personal portfolio for Andrei Roman: founder of Altus, Kinetiq Science and Shad, and systems integration engineer.

The home page is a WebGL scene. A depth-parallax portrait sits over a soft topographic backdrop. A faint wireframe helmet marks where a race helmet lives. Moving the cursor stirs a fluid simulation that reveals it, and after a couple of idle seconds a virtual cursor keeps painting new wipes on its own. Work, About and Contact are separate pages with their own routes. The About page ends with Luka, the head of quality control, settled into a wireframe dog bed.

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
    reveal.ts   Fluid reveal: Navier-Stokes sim, autonomous wipe director and the reveal config
    AvatarGL.ts Scene, intro blob, cursor input and sim wiring
    shaders.ts  Portrait pass and the fluid mask
  MeshBed.tsx   Luka's bed: two stacked image layers with a left-to-right opacity wipe
  data.ts       Projects, experience, skills and links
  router.tsx    Link, navigate and usePath
  Header.tsx    Fixed header with the page tabs
public/assets/  Portrait, depth map, helmet cutout and mesh, project images
```

## Helmet reveal

The reveal mask comes from a persistent 2D fluid simulation (velocity, pressure, divergence, curl and dye, all ping-pong half-float targets), not from stamped brush shapes. The real cursor and the idle virtual cursor both only inject force and dye. The mask is the dye field, optionally broken up by drifting procedural noise, thresholded with an antialiased edge.

After `idleDelay` (2 s) with no cursor movement, `WipeDirector` generates a fresh smooth trajectory for every wipe. Start and end points, direction, duration, S-curve amplitude and frequency, brush radius, force, threshold and delay are all randomised, and each wipe is blended with the previous one so they feel related but are never identical. A real cursor move stops the virtual one immediately without clearing the fluid.

Everything is tunable through `revealConfig` in `src/gl/reveal.ts` (override it with the `reveal` option on `AvatarGL.create`):

| Key | Meaning |
| --- | --- |
| `brushWidth` | Brush radius in px |
| `deformation` | How much noise roughens the mask edge (0 = clean) |
| `trailPersistence` | Dye retention per 60 fps frame |
| `idleSweepSpeed`, `idleDelay` | Autonomous wipe speed and activation delay (ms) |
| `randomization` | Ranges for duration, width, curve, offset and delay between wipes |
| `sim` | Resolution, pressure iterations, retention, vorticity, force, dye, threshold |

Reduced motion turns the autonomous wipes off, the sim pauses with the tab, and all GPU resources are disposed with the scene.

## Scripts

| Command           | What it does                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the Vite dev server             |
| `npm run build`   | Type-check and build to `dist/`       |
| `npm run preview` | Serve the production build            |

## Content

All copy lives in `src/data.ts`. Project icons and photos are in `public/assets/`.
