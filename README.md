<div align="center">

<a href="https://bigo47025.github.io/bot-team-map/"><img src="docs/hero.png" alt="Bot Team Map screenshot" width="100%"></a>

# Bot Team Map

**Add bots, connect them, write the rules for each handoff, and let the map lay itself out.**

<a href="https://bigo47025.github.io/bot-team-map/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-f59e0b?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="SVG" src="https://img.shields.io/badge/SVG-FFB13B?style=for-the-badge&logo=svg&logoColor=black">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/bot-team-map/)

</div>

Draw how a team of AI bots works together. Add each bot with a role, connect who hands work to whom and what gets handed off, and the map lays itself out as an org chart or a left-to-right flow. Write rules for each handoff, then export a picture or a file.

> Unofficial fan project, not affiliated with xAI or Grok. It makes no network calls, and the example team is invented.

## Features

- **Add bots** with a name and a role, and **connect** them: each link says what is handed off (for example "Draft post")
- **Auto layout** as an **org chart** (top down) or a **flow** (left to right). Loops back to an earlier bot, such as a review step, are drawn as dashed lines
- **Rules panel for every link**: click a link on the diagram or in the list, then add rules like "Needs a human approval before anything is sent". One-click rule ideas are included
- **Team notes** that warn about bots with no links, handoffs with no rules and review loops
- **Export** PNG (2x), SVG, or JSON, in a dark or light theme, and **import** the JSON again
- **Example team** with five bots and five links, loaded with one click
- Saved in your browser automatically

## Screenshots

| Org chart with the rules panel | Flow layout |
| :---: | :---: |
| <img src="docs/screenshots/org.png" width="420" alt="Org chart with a link selected and its rules on the right"> | <img src="docs/screenshots/flow.png" width="420" alt="Same team as a left-to-right flow"> |

<p align="center"><img src="docs/screenshots/mobile.png" width="260" alt="Phone layout"></p>

## Privacy

Everything stays in this browser's local storage. Nothing is uploaded and there is no account. Exports are files you download yourself.

## Tech

- JavaScript
- SVG
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/bot-team-map.git
cd bot-team-map
```

No build step and no packages.

```bash
python3 -m http.server 8000     # then open http://localhost:8000
node tests/test_core.js         # unit checks for the layout and export code
```

## Project structure

```text
bot-team-map/
├── assets/
│   ├── css/  # styles
│   │   └── styles.css  # The page
│   ├── img/  # icons and images
│   │   └── icon.svg
│   └── js/  # app code
│       ├── app.js  # The page
│       └── core.js  # Layout (loop detection, layering, crossing reduction), SVG…
├── docs/  # Screenshots used in this README
│   ├── screenshots/  # screenshots used in this README
│   │   ├── flow.png
│   │   ├── mobile.png
│   │   └── org.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   ├── shots.js  # Headless Chrome script that exercises the page (including real…
│   └── test_core.js  # Node checks for the layout and export code
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
└── README.md
```

## License

Released under the [MIT License](LICENSE).

MIT. See [LICENSE](LICENSE).

Unofficial fan project, not affiliated with xAI or Grok.
