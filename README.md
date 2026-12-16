# Scrittura Cooperativa V2

Archive of the 2008–2011 cooperative story by Francesco and Andrea.
Live at https://scritturacooperativa.italicograssetto.net/ (Space `scrittura-cooperativa-v2`, team `andrea-team-7`, public).

`public/` is the whole site as plain HTML, CSS and images. There is no build step:
what is in the folder is what gets served. Spacefast recommends static files for a
site whose content only changes when someone publishes a page.

## Where it came from

The site used to be a Jekyll site, served by GitHub Pages from the `gh-pages` branch
of this repository. That branch and `master` are kept as they were, for history. Its
last Jekyll build (Spacefast v4, with the book-style redesign) was downloaded and
cleaned up into `public/` on `main`:

- removed the old theme files nobody loads anymore (jQuery, CodeMirror, Scribble CSS, unused images)
- self-hosted EB Garamond and Literata in `public/fonts/` (SIL OFL, licences included) instead of Google Fonts
- gave the RSS feed links their missing `https://`

Every old URL still answers. The Disqus thread URLs in each story (`data-disqus-url`)
still start with `http://` on purpose: Disqus matches threads by that exact string.

## Edit

- A story is `public/<yyyy>/<mm>/<dd>/<slug>/index.html`. Change the text inside `<div class="text">`.
- The table of contents is in `public/index.html`, the previous/next links at the bottom of each story.
- Design: `public/stylesheets/book.css`. Reader panel, drop caps, quotes and bookmarks: `public/javascripts/book.js`.

## Publish

The Space is connected to this repository: every push to `main` that changes
`public/` goes live by itself. Pushes that change only this README or other files
outside `public/` are skipped. Other branches don't build.

To try a change before it reaches `main`, publish a preview from the repository root:

```sh
sf publish ./public --prebuilt --target preview --message "<what changed>"
```

`--prebuilt` stops Spacefast from looking for a build. `.spacefast/space.json` links the repository to the Space.
