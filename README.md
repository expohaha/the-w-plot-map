# The W Plot Map

An interactive map of plots. Click a plot to see what it can build, drag to pan, scroll or pinch to zoom, and search for plots or items. Switch between Compact (names) and Regular (icons).

## AI was used in the creation of this project
I think it is important that I mention that the front-end of this project was made with AI. I don't know how to use JavaScript or CSS. I just wanted to create this because the game has practically no information about the plots, and every time I join the game after a break I need to spend a while building all of the plots. This will become outdated eventually. You're welcome to make pull requests, and I'll look at them.

## Files

- `index.html`, `style.css`, `app.js`: the site itself
- `plots.json`: all plot data (this is the file you edit)
- `icons/`: plot icons

## Editing plots

Each entry in `plots.json` is one plot:

```json
{
  "id": "ammo1a",
  "parent": "ammo1",
  "icon": "icons/ammo1a.png",
  "name": "Sample A1a",
  "builds": ["Sample Cartridge"],
  "time": 60,
  "desc": "Placeholder description."
}
```

- `id`: a unique ID with no spaces
- `parent`: the `id` of the plot above it. Leave it out for the top plot (there must be exactly one)
- `icon`: path to an image. Optional: plots without one use `icons/placeholder.png`
- `name`: the name shown on the map
- `builds`: the items this plot can build
- `time`: seconds it takes to build this plot. The info panel shows it, plus the running total from the top plot
- `desc`: the description shown in the info panel

To move a plot, change its `parent`. The map layout updates itself.

## Running locally

Browsers block a page opened straight from your computer from reading `plots.json`. From this folder, run:

```
python3 -m http.server
```

then open http://localhost:8000.

## Publishing on GitHub Pages

In the repository, go to Settings, then Pages, choose "Deploy from a branch", and pick the `main` branch with the `/ (root)` folder. The site appears at `https://<your-username>.github.io/<repo-name>/`.
