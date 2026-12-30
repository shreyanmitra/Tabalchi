# Studio guide

Theka before/after settings are available in the web workspace, not the standalone Python parser.

In the web composition editor, set `"thekaBefore": 1` and `"thekaAfter": 2` to play one cycle of the selected taal's stored theka before the composition and two after it. The same counts are available in Composition fields. Each accepts 0–32; absent or zero means no added cycles. The intro uses the opening tempo and the outro the closing tempo. The composition's own tempo and jati ranges are not shifted.

Tabalchi exports standard MIDI files. To hear the intended tabla sounds, load the matching `.sf2` SoundFont in a compatible sampler in your DAW. This works in GarageBand on Mac and in other DAWs with built-in or plug-in SoundFont support. MIDI does not contain the recordings.

### GarageBand (Mac)

1. In the web workspace's **MIDI** section, select **Tabalchi Studio** or **Pete Hi + Lo**, download its SoundFont, and export your score as MIDI.
2. Import the MIDI into GarageBand. On its software instrument track, enable Audio Units if needed and load **Apple AUSampler**. Use the instrument's preset menu to open the exported `.sf2` SoundFont (bank 0, program 0). Keep the sampler on the MIDI track when editing notes.
3. If you only need the exact rendered Tabalchi mix, use **Export audio** instead.

The Studio SoundFont contains 29 samples mapped to MIDI notes 36–64, including Kat and four resonant takes. MIDI export uses the same take selection as Studio playback. Recorded compound bols play as one sample, and the kit does not reproduce Tabalchi's dynamic damping. The separate **Pete Hi + Lo** SoundFont includes all 29 Studio fallback samples on notes 64–92; export reports strokes it cannot map. Rebuild both kits from the repo root with `node tools/build-studio-kit.cjs` (requires FFmpeg). See [Apple's AUSampler instrument-loading notes](https://developer.apple.com/library/archive/technotes/tn2283/).


Pete playback and the Pete SoundFont use the first matching Battery cell per WAV. Pan is carried over; envelope times are approximate, not a Battery emulation. The browser applies mute groups separately for Hi and Lo. MIDI exports encode scheduled damping as editable note lengths; moving a stroke does not recalculate neighboring note ends. Sampler release, recorded compound strokes, and context-dependent gain curves can still sound different from the WAV render.
