# Tabalchi <img src="https://github.com/user-attachments/assets/0d47f705-74d9-43e4-91b0-a6c8806965ba" width=100/>

[Open Tabalchi Studio](https://shreyanmitra.github.io/Tabalchi/) to write, play, and export tabla compositions in your browser.

- **Compose:** Start with bols or a stored theka, or use structured fields or JSON for a full composition.
- **Play and export:** Choose a tabla kit, loop a cycle, preview notation, or export audio or MIDI.
- **Transcribe:** Compare a recording with a score or estimate the bols in an unknown solo.

## Documentation

- [GarageBand for Mac: set up a tabla track](docs/garageband.md)
- [Studio guide](docs/studio.md) — theka cycles, MIDI, and SoundFonts
- [Python guide](docs/python.md) — installation, parsing, notation, and the Python API

## Reusable SoundFont key maps

[![Piano keys and MIDI numbers for Tabalchi Studio and Hi + Lo](docs/keyboard-map.svg)](docs/keyboard-map.svg)

Open the image to zoom. Hi + Lo can play both hands together: for example, `dha` uses keys 32 and 25. **Match playback (per score)** assigns its own keys, so this chart applies only to **Reusable kit**.

## Acknowledgements

Thank you to **Pete Lockett** for permission to use his Hi and Lo tabla samples.

## Contributors

Run `python -m http.server 8000` from the checkout for local testing. See the [maintenance guide](docs/maintenance.md) for release and asset tasks.
