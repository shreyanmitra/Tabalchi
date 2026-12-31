# Maintenance

Run `python -m tools.playback_audit` from the checkout with the Python dependencies installed. The SoundFont build uses the checked-in Hi + Lo playback data; it does not require Battery or its original presets.

## GitHub Pages Deployment

This repository includes a workflow at `.github/workflows/pages.yml` that deploys the UI from `index.html` to GitHub Pages.

1. Push to `main` or `master` (or run the workflow manually from Actions).
2. In repository settings, enable **Pages** and choose **GitHub Actions** as the source.
3. Your UI will be published automatically.

## PyPI Packaging and Publishing

This repository is configured for PyPI publishing with:

- `pyproject.toml` (PEP 517 build backend)
- `setup.py` package metadata
- `.github/workflows/publish.yml` release workflow

To publish from GitHub Actions:

1. Add a repository secret named `PYPI_API_TOKEN`.
2. Create a GitHub Release.
3. The publish workflow builds, validates (`twine check`), and uploads to PyPI.

To build locally:

```bash
python -m pip install --upgrade build twine
python -m build
python -m twine check dist/*
```
Regenerate the README key diagram with `node tools/keyboard-map.cjs` after changing reusable kit mappings.

