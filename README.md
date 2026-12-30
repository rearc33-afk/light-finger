# Lightfinger

A first-person stealth heist game for the browser. Rob three stores and a bank alone or with a crew of up to four. It is plain HTML and JavaScript with no build step, so GitHub Pages can serve it as it is.

## Put it online with GitHub Pages

1. Create a GitHub repository and push these files to its `main` branch.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a minute or so the game is at `https://YOUR-NAME.github.io/REPO-NAME/`.

Solo play works straight away.

## Online multiplayer with Supabase

This copy already uses the Twaxitivity project, so crews work online. To use your own project instead:

1. Create a free project at [supabase.com](https://supabase.com). No tables or SQL are needed.
2. Copy the **Project URL** and the **publishable** (or legacy **anon**) key from the project's API settings.
3. Paste both into `config.js` and push.
4. In the Supabase **Realtime** settings, check that public access to channels is allowed.

The publishable key is meant to be public. Never use the `secret` or `service_role` key: anyone can read `config.js`.

Players can also enter their own project under **Options > Multiplayer server**. With no server set, crews still work between tabs of the same browser, which is handy for testing.

### How it works

Supabase introduces players to each other. After that, game traffic goes directly between browsers over WebRTC, so it barely touches the free quota. If a network blocks direct connections, traffic goes through Supabase at a lower rate instead.

The host's browser runs guards, cameras and loot, so if the host leaves, the job ends. Direct connections let players' browsers see each other's IP addresses. Crews are protected only by their code, and public crews are listed for everyone using the same project.

## Run it on your computer

Browsers block JavaScript modules on `file://`, so use any small web server:

```bash
npm start
```

Then open http://localhost:8000.

## Good to know

Crouch is on Ctrl, and browsers close a tab on Ctrl+W. Jobs therefore start in fullscreen, where Chrome and Edge let the game keep those keys. Elsewhere the browser asks before leaving a job. Every key can be changed in Options.

## Where things are

| File | What to change there |
| --- | --- |
| `src/data.js` | Weapons, mods, equipment, throwables, pre-planning, skills, rebirth, difficulty, prices, default keys |
| `src/maps.js` | Store layouts, loot, guard routes, cameras |
| `src/sim.js` | Guard, customer, camera and police behaviour (runs on the host). `src/nav.js` finds their paths |
| `src/game.js` | Player movement, shooting, interactions, effects |
| `src/models.js` | People, guns, props and textures, all generated in code |
| `src/net.js` | Multiplayer |
| `src/hud.js`, `src/main.js`, `style.css` | HUD, menus, look |

To add a store, write a function like `owl` in `src/maps.js`, add it to `MAPS`, and add its goals to `GOALS` in `src/game.js`.

## Third-party code

three.js (MIT), supabase-js (MIT), Barlow Condensed and Share Tech Mono (SIL OFL). Licences are in `vendor/`.
