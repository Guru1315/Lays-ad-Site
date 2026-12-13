<div align="center">

<a href="https://guru-lays-site.vercel.app"><img src="assets/banner.svg" alt="Crunch Lab: a spinning 3D chip bag over pulsing flavor rings" width="100%"></a>

# Crunch Lab · Lay's 3D Experience

A scroll-driven 3D flavor showcase: a carousel of spinning chip bags, a pinned story, a chip storm, a flavor wall, Build-a-Box, The Rack, and an interactive Flavor Lab.

[![Live demo](https://img.shields.io/badge/LIVE_DEMO-guru--lays--site.vercel.app-e3243a?style=for-the-badge&logo=vercel&logoColor=white)](https://guru-lays-site.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![Three.js](https://img.shields.io/badge/Three.js-r170-000?logo=threedotjs) ![GSAP](https://img.shields.io/badge/GSAP-3-88ce02?logo=greensock&logoColor=white) ![Lenis](https://img.shields.io/badge/Lenis-smooth_scroll-ff98a2) ![Built with Claude Code](https://img.shields.io/badge/built_with-Claude_Code-d97757)

</div>

---

## 🎬 The 3D hero, live

<div align="center">

<a href="https://guru-lays-site.vercel.app"><img src="assets/hero-3d.gif" alt="The 3D bag carousel rotating between flavors while the background rings change color" width="100%"></a>

<sub>Recorded from the live site: real WebGL bags on an arc, re-theming the page for each flavor. Click it to open the demo.</sub>

</div>

**Try these on the live site:**

| | |
|---|---|
| 🖱️ **Drag or swipe** the carousel | ⬅️➡️ **Arrows** step through flavors |
| 🔍 **Click the center bag** to zoom it, then press **Esc** | 🔊 **Sound** toggle in the header |
| ➕ **Add 3 bags** from the Wall to your box | 🎡 **Drag the wheel** on The Rack, then **Taste it** |
| 🧪 **Take the Flavor Finder quiz** and build your match | 🎨 **Design a bag**, save it here, or share a link |
| 🗳️ **Vote on a flavor** and watch the community tally | ✦ **Catch chips** in the 15-second Crunch Run |

---

## 📸 Screenshots

All taken from the live deployment at 1600 × 900.

<table>
  <tr>
    <td width="50%"><img src="screenshots/desktop/01-hero.jpg" alt="Hero: 3D bag carousel"><br><sub><b>Hero</b>: 3D bags on an arc, flavor rings</sub></td>
    <td width="50%"><img src="screenshots/desktop/02-story-ch1.jpg" alt="Story chapter 1"><br><sub><b>Inside</b>: pinned story with live callouts</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/desktop/03-story-ch2.jpg" alt="Story chapter 2"><br><sub><b>Story</b>: chapter 2</sub></td>
    <td><img src="screenshots/desktop/05-storm.jpg" alt="Chip storm"><br><sub><b>The storm</b>: nine flavors, zero soggy</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/desktop/06-wall.jpg" alt="The Wall"><br><sub><b>The Wall</b>: grab a bag</sub></td>
    <td><img src="screenshots/desktop/07-box.jpg" alt="Build-a-Box"><br><sub><b>Build-a-Box</b>: pick a 3-pack</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/desktop/08-rack.jpg" alt="The Rack"><br><sub><b>The Rack</b>: drag the rail or the wheel</sub></td>
    <td><img src="screenshots/desktop/10-join.jpg" alt="Join"><br><sub><b>Join</b>: first dibs</sub></td>
  </tr>
</table>

### 📱 On phones (390 px)

<table>
  <tr>
    <td><img src="screenshots/mobile/01-hero.jpg" alt="Mobile hero"></td>
    <td><img src="screenshots/mobile/02-story.jpg" alt="Mobile story"></td>
    <td><img src="screenshots/mobile/05-box-top.jpg" alt="Mobile Build-a-Box"></td>
  </tr>
  <tr>
    <td><img src="screenshots/mobile/07-rack.jpg" alt="Mobile Rack"></td>
    <td><img src="screenshots/mobile/09-faq.jpg" alt="Mobile Q&A"></td>
    <td><img src="screenshots/mobile/10-join.jpg" alt="Mobile Join"></td>
  </tr>
</table>

---

## 🛠️ How it works

- **The bags are generated, not photographed.** Pack art is drawn on canvas in the browser and wrapped on pillow-shaped meshes with crimped seals.
- **One renderer for the whole page.** A single WebGL renderer draws the hero and pre-renders the shop and Rack bag images while the loader runs, so shaders compile once.
- **Scroll is the timeline.** Lenis smooth scroll drives GSAP ScrollTrigger to pin the story chapters and move the 3D bag through them.
- **The page re-themes per flavor.** Each flavor sets CSS variables (color, deep, glow, ink), and the background rings sweep to the new colors from the center outward.
- **Tested in a real browser.** 17 automated interaction checks pass on the live site at desktop and phone width.

This repo contains the Next.js frontend and the site's Cloudflare Worker + D1 backend in [`backend/`](backend/README.md). The Flavor Lab adds a quick preference quiz, shareable custom bag designs, community flavor voting, a short chip-catching game, and profile badges. Custom designs and badges stay in browser storage; vote totals are stored in D1 with a keyed hash of a random browser token.

> **Fan concept.** This site is not affiliated with Lay's or PepsiCo. The Lay's name, logo and pack designs belong to their owners. The store and sign-up are demos: nothing is sold and no emails are sent.

## Run locally

The front end and API run as two services. Follow [backend/README.md](backend/README.md) to install the Worker dependencies, create local secrets, and apply the local D1 migrations. Add these server-only values to the project root's ignored `.env.local` file, using the same `PROXY_SECRET` value as `backend/.dev.vars`:

```dotenv
API_ORIGIN=http://localhost:8787
API_PROXY_SECRET=your-local-PROXY_SECRET
```

Then run `npm run dev` in `backend/` and `npm run dev` in the project root. Open `http://localhost:3000`.

The browser calls `/api/*` on the Next.js origin. [src/proxy.ts](src/proxy.ts) forwards those requests to the Worker and keeps the session cookie first-party. For production setup and key handling, see [backend/README.md](backend/README.md).

## This Project Is Still In Progress Soon I Try To Complete..........

