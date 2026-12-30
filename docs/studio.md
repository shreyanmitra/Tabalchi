# Studio guide

In **Document view**, the sidebar becomes five toolbar buttons: Suggestions, MIDI export, Notation preview, Audio to Bol Converter, and Reference. Click a button to open its panel above the score. Click it again or use the close button to return to writing.

In **Document view**, edit on the left and follow the live bol preview on the right (below the editor on narrow screens). Choose **Play** for one pass or **Play with loop** to repeat. The active button becomes **Stop**. In Bols, select text and click **[ ]** to group it, or place the cursor inside a compound and click **- | -** to split it across a bar. Document view opens by default. Choose **Debug view** (bug icon) in the header for the full player and sidebar, or **Document view** to switch back without changing your score.

## Timing notation

- Put a hyphen on both sides of a vibhag boundary to split a recognized compound. Each written part counts as one slot: `ga-di- | -gene` uses two slots then one. The compound retains its strokes, even across several bars (`te- | -re-ki- | -te`). Use spaces between independent bols. Unlike `=`, a split compound includes new attacks.

- `ge | =` ties the preceding stroke into the next matra. The score shows the continuation but playback, MIDI export, and score following do not count a second strike. A tie does not extend the recording or override the kit's natural ringing and damping. Write `s` instead for an untied rest.
- `@0.5 na` makes the whole bar-delimited group half a matra. Unlike `[na s]`, it does not add a half-matra of silence. For example, `ge | @0.5 = | na` strikes `ge`, continues for half a matra after the bar, then strikes `na`.

These symbols are supported in the browser workspace, including its Python-backed playback planner, not the standalone Python parser.

Theka before/after settings are available in the web workspace, not the standalone Python parser.

In the web composition editor, set `"thekaBefore": 1` and `"thekaAfter": 2` to play one cycle of the selected taal's stored theka before the composition and two after it. The same counts are available in Composition fields. Each accepts 0–32; absent or zero means no added cycles. The intro uses the opening tempo and the outro the closing tempo. The composition's own tempo and jati ranges are not shifted.

Tabalchi exports standard MIDI files. To hear the intended tabla sounds, load the matching `.sf2` SoundFont in a compatible sampler in your DAW. This works in GarageBand on Mac and in other DAWs with built-in or plug-in SoundFont support. MIDI does not contain the recordings.

### GarageBand (Mac)

**[Start here: set up a tabla track in GarageBand](garageband.md)**. Includes a four-beat test, SoundFont installation, reusing the instrument, and troubleshooting.

For kit maintainers: rebuild the reusable SoundFonts with `node tools/build-studio-kit.cjs` (requires FFmpeg).
