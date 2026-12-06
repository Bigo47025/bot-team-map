<div align="center">

![Bot Team Map showing an example content team as an org chart](docs/org.png)

[![Live](https://img.shields.io/badge/Live_app-GitHub_Pages-ffc16e?style=flat-square&labelColor=0b1020)](https://bigo47025.github.io/bot-team-map/)
[![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square&labelColor=0b1020)](LICENSE)

</div>

# Bot Team Map

Draw how a team of AI bots works together. Add each bot with a role, connect who hands work to whom and what gets handed off, and the map lays itself out as an org chart or a left-to-right flow. Write rules for each handoff, then export a picture or a file.

**[Open the live app](https://bigo47025.github.io/bot-team-map/)**

> Unofficial fan project, not affiliated with xAI or Grok. It makes no network calls, and the example team is invented.

## What you can do

- **Add bots** with a name and a role, and **connect** them: each link says what is handed off (for example "Draft post")
- **Auto layout** as an **org chart** (top down) or a **flow** (left to right). Loops back to an earlier bot, such as a review step, are drawn as dashed lines
- **Rules panel for every link**: click a link on the diagram or in the list, then add rules like "Needs a human approval before anything is sent". One-click rule ideas are included
- **Team notes** that warn about bots with no links, handoffs with no rules and review loops
- **Export** PNG (2x), SVG, or JSON, in a dark or light theme, and **import** the JSON again
- **Example team** with five bots and five links, loaded with one click
- Saved in your browser automatically

## Examples

| Org chart with the rules panel | Flow layout |
| :---: | :---: |
| <img src="docs/org.png" width="420" alt="Org chart with a link selected and its rules on the right"> | <img src="docs/flow.png" width="420" alt="Same team as a left-to-right flow"> |

<p align="center"><img src="docs/mobile.png" width="260" alt="Phone layout"></p>

## Privacy

Everything stays in this browser's local storage. Nothing is uploaded and there is no account. Exports are files you download yourself.

## Run it yourself

No build step and no packages.

```bash
git clone https://github.com/Bigo47025/bot-team-map
cd bot-team-map
python3 -m http.server 8000     # then open http://localhost:8000
node tests/test_core.js         # unit checks for the layout and export code
```

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `core.js` | Layout (loop detection, layering, crossing reduction), SVG drawing, notes, JSON import and export (runs in the browser and in Node) |
| `docs/` | Screenshots used in this README |
| `tests/test_core.js` | Node checks for the layout and export code |
| `tests/shots.js` | Headless Chrome script that exercises the page (including real PNG, SVG and JSON downloads) and captures the screenshots |

## License

MIT. See [LICENSE](LICENSE).

Unofficial fan project, not affiliated with xAI or Grok.
