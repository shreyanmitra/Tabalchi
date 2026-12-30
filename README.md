# Tabalchi <img src="https://github.com/user-attachments/assets/0d47f705-74d9-43e4-91b0-a6c8806965ba" width=100/>

## MIDI and SoundFonts

Run the browser workspace from a source checkout with `python -m http.server 8000`, then open [Tabalchi Studio](http://127.0.0.1:8000/index.html). Use the checkout or source distribution for browser assets; the Python wheel is for the Python API. The theka before/after settings are browser-workspace options; the standalone Python parser does not insert those cycles.

From the repository root, run the developer playback audit with `python -m tools.playback_audit` in an environment with Tabalchi's dependencies installed.

In the web composition editor, set `"thekaBefore": 1` and `"thekaAfter": 2` to play one cycle of the selected taal's stored theka before the composition and two after it. The same counts are available in Composition fields. Each accepts 0–32; absent or zero means no added cycles. The intro uses the opening tempo and the outro the closing tempo. The composition's own tempo and jati ranges are not shifted.

Tabalchi exports standard MIDI files. To hear the intended tabla sounds, load the matching `.sf2` SoundFont in a compatible sampler in your DAW. This works in GarageBand on Mac and in other DAWs with built-in or plug-in SoundFont support. MIDI does not contain the recordings.

### GarageBand (Mac)

1. In the web workspace's **MIDI** section, select **Tabalchi Studio** or **Pete Hi + Lo**, download its SoundFont, and export your score as MIDI.
2. Import the MIDI into GarageBand. On its software instrument track, enable Audio Units if needed and load **Apple AUSampler**. Use the instrument's preset menu to open the exported `.sf2` SoundFont (bank 0, program 0). Keep the sampler on the MIDI track when editing notes.
3. If you only need the exact rendered Tabalchi mix, use **Export audio** instead.

The Studio SoundFont contains 29 samples mapped to MIDI notes 36–64, including Kat and four resonant takes. MIDI export uses the same take selection as Studio playback. Recorded compound bols play as one sample, and the kit does not reproduce Tabalchi's dynamic damping. The separate **Pete Hi + Lo** SoundFont includes all 29 Studio fallback samples on notes 64–92; export reports strokes it cannot map. Rebuild both kits from the repo root with `node tools/build-studio-kit.cjs` (requires FFmpeg). See [Apple's AUSampler instrument-loading notes](https://developer.apple.com/library/archive/technotes/tn2283/).

Battery is not required or bundled. Tabalchi keeps the derived playback settings, not the original preset files. To regenerate those settings from local copies, run `./tools/build-battery-settings.ps1 -PresetDirectory <local-kit-folder>`, then rebuild the SoundFonts.

Pete playback and the Pete SoundFont use the first matching Battery cell per WAV. Pan is carried over; envelope times are approximate, not a Battery emulation. The browser applies mute groups separately for Hi and Lo. MIDI exports encode scheduled damping as editable note lengths; moving a stroke does not recalculate neighboring note ends. Sampler release, recorded compound strokes, and context-dependent gain curves can still sound different from the WAV render.

## Acknowledgements

Thank you to **Pete Lockett** for permission to use his Hi and Lo tabla samples in Tabalchi's playback and SoundFont kit.


A parser for Indian classical music, specifically tabla, that **does not** require any knowledge of MIDI, music sampling, or battery kits.

### Per-stroke expression

In a phrase such as `dha dha4++ dhin3 tin2+`, digits select an articulation and
trailing plus signs add emphasis (+1 dB each, up to +6 dB). Timing is unchanged.
For both `dha` and `dhin`, suffixes 1 through 5 select soft open high, soft
open, staccato, upward bend, and high vhoop bass respectively. `tin2` selects
the alternate tin. Use the Pete Lockett kit for these sample variants in the
browser; the Studio kit retains its base samples. Accents work in either kit.
In inferred khali, bass variants are dropped and accents retained.

<blockquote>
Note that this is a brand-new library that is not necessarily stable. Feel free to provide feedback to the author
</blockquote>

To get started, write a .tabla file with the *bol* (composition). The syntax of a .tabla file is identical to that of a .json file.

Example:

```javascript
{
"type": "Kayda",
"name": "My Composition",
"components":
  {"mainTheme":
   {"bhari": "dha ti ge ne | dha ti dha ge | dhin na ge na | tete ge ne | dha ti dha ge | dhin na ge na | tete tete | ge na tete | ge na dha ti | dha tete dha | ge ne dha ge | tin na ke na",
   "khali": "Infer"
   },
 "paltas": [
    {
      "bhari": "dha ti ge ne | dha ti dha ge | dhin na ge na | tete ge ne | dha ti dha ge | dhin na ge na | dha ti ge ne | dha ti dha ge | dhin na ge na | tete ge ne | dha ti dha ge | dhin na ge na | dha ti ge ne | dha ti dha ge | dhin na ge na | tete ge ne | dha ti dha ge | dhin na ge na | tete tete | ge na tete | ge na dha ti | dha tete dha | ge ne dha ge | tin na ke na",
      "khali": "Infer"
    }
 ],
 "tihai": "dha ti ge ne | dha ti dha ge | dhin na ge na | dha s s s | dhin na ge na | dha s s s | dhin na ge na | dha s s s | dha ti ge ne | dha ti dha ge | dhin na ge na | dha s s s | dhin na ge na | dha s s s | dhin na ge na | dha s s s | dha ti ge ne | dha ti dha ge | dhin na ge na | dha s s s | dhin na ge na | dha s s s | dhin na ge na | dha s s s"
 },
"taal": "Ektaal",
"speed": 60,
"jati": "Chatusra",
"playingStyle": "Lucknow",
"display": "Bhatkande"
}
```
First, make sure required dependencies are in your system as follows:

```bash
sudo apt install ffmpeg acoustid-fingerprinter
```

On Windows, install `ffmpeg` and ensure both `ffmpeg` and `ffprobe` are on your PATH if you need tempo-adjusted playback.

To play a given .tabla file, install the package with:

```bash
pip install Tabalchi
```

Optional extras:

```bash
pip install "Tabalchi[ml]"              # hosted/local LLM generation dependencies
pip install "Tabalchi[transcription]"   # audio-to-bol transcription dependencies
pip install "Tabalchi[full]"            # all optional features
```

Then use the following Python code:

```python
from Tabalchi import *
parser = BolParser()
parser.parse("yourBol.tabla").play()
```

To view the entire composition with the notation of your choice (specified in the .tabla file itself), simply write:

```python
from Tabalchi import *
parser = BolParser()
parser.parse("yourBol.tabla").write("yourOutputFile.txt/pdf", Bhatkande)
```

## Programmatic Python Usage (Copy/Paste)

Use these exact scripts when integrating Tabalchi into Python applications.

### 1) Parse once, then play and export notation

```python
from Tabalchi import BolParser, Bhatkande, Paluskar

# Replace with your .tabla path
tabla_path = "template.tabla"

parser = BolParser()
bol = parser.parse(tabla_path)

# Play audio
bol.play()

# Export both notation styles
bol.write("output_bhatkande.txt", Bhatkande)
bol.write("output_paluskar.txt", Paluskar)

print("Done: played and exported notation files.")
```

### 2) Validate parser behavior and preview inferred khali

```python
import json
from pathlib import Path
from Tabalchi.main import BolParser

tabla_path = Path("template.tabla")
data = json.loads(tabla_path.read_text(encoding="utf-8"))

main_theme = data["components"]["mainTheme"]
khali_raw = str(main_theme.get("khali", "")).strip().lower()

if khali_raw == "infer":
  khali_preview = BolParser.toKhali(main_theme.get("bhari", ""))
else:
  khali_preview = main_theme.get("khali", "")

print("Khali preview:")
print(khali_preview)
```

### 3) Generate a composition (local model first)

```python
from Tabalchi import CompositionGenerator

result = CompositionGenerator.generate(
  type="Kayda",
  taal="Ektaal",
  speedClass="Madhya",
  jati="Chatusra",
  school="Lucknow",
  useLocal=True,  # tries local endpoint/model first
  localModel="llama3.1:8b",
  localEndpoint="http://localhost:11434/api/generate",
)

print(result)
```

If you only want hosted generation, set `useLocal=False` and pass your HuggingFace token as `token="..."`.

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
The parser above is the standard BolParser provided by the library. You can create your own parser by doing something like:

```python
from Tabalchi import*
class MyParser(BolParser):
  #override functionality
parser = MyParser()
parser.load("yourBol.tabla")
```

The standard parser uses a set of predefined configurations available through the appropriate ``get`` methods. It also uses some standard symbols given below:

<table>
  <tr>
    <th>Symbol</th>
    <th>Description</th>
    <th>Example + Walkthrough</th>
  </tr>
  <tr>
    <td><code>|</code></td>
    <td>This differentiates 2 beats.</td>
    <td><code>dha S S | ge na ge</code></td>
  </tr>
  <tr>
    <td><code>-</code></td>
    <td>indicates a sequential phrase needs to be split differently when conforming to a particular jati</td>
    <td><code>dha tere-kite | dhe tete</code>
    <br>
    While normally terekite would be automatically parsed as 4 syllables (as in terekite | dha ti ge ne) or 1 syllable (as in terekite dha ti dha | S ki te ta), here we need to specify it is 2 syllables to maintain Tisia Jati. This is necessary when there is no clear way to uphold the jati for the particular beat. Notice that we do not need to write tete in the second beat as te-te because it is by default 2 syllables, which along with the dhe, makes 3 syllables per beat.</td>
  </tr>
  <tr>
    <td><code>[]</code></td>
    <td>This is to group two phrases as 1 "syllable", so to speak, without creating a new sequential phrase.</td>
    <td><code>dha ti ge | [dha ge] tere-kite</code>
    <br>
    This indicates that dha & ge occupy the space normally taken by one syllable, again ensuring 3 syllables per beat - the 3 syllables in the second beat are [dha ge], tere, and kite, with the latter two part of the same sequential phrase (see - symbol definition above). Technically, this is equivalent to increasing the speed for a fraction of the beat, but the speed parameter in .tabla files is only for whole number of beats.</td>
  </tr>
  <tr>
    <td><code>~</code></td>
    <td>This is to indicate a specific phrase for further checks.</td>
    <td><code>dha ~ti ge | dha dha ti</code>
    <br>
    This singles out the first ti for further checks, such as those passed into the CompositionType for ensuring validity of a composition. An example of such a function would be to return <code>True</code> if the specified ti is the second syllable of its beat, and <code>False</code> otherwise.</td>
  </tr>
</table>

This symbol specification is given by ``BolParser``'s ``getSymbols()``, which should be overridden to return appropriate markdown text if your parser uses different/additional symbols.

We now give brief descriptions of the main classes you may find yourself using in addition to BolParser. See the [docs](https://shreyanmitra.github.io/Tabalchi/) for more detailed descriptions.

1. **BeatRange**: Represents an interval of beats with methods for checking sequences and subsequences.
2. **CompositionType**: Defines a composition type with a schema, validity check, and registration for future use.
3. **Numeric**: An abstract base class representing entities with an associated number, utilized for Taal, Jati, and Speed classes.
4. **Taal**: Represents a rhythmic cycle or meter in Indian classical music, storing beats, clap positions, and additional information.
5. **Jati**: Represents a rhythmic grouping or subdivision, defined by the number of syllables.
6. **SpeedClasses**: Categorizes speed into classes based on beats per minute with methods for checking and generating random speeds.
7. **Speed**: Represents a specific tempo, either by beats per minute or by a named speed class.
8. **Notation**: An abstract base class for converting a Bol into a string format, with a method for displaying the notation.
9. **Bhatkande**: Converts a parsed Bol into Bhatkande-style text output.
10. **Paluskar**: Converts a parsed Bol into Paluskar-style text output.
11. **Bol**: Represents a collection of beats with methods for playback and writing to a file using a specified notation.
12. **Beat**: Represents a collection of phrases within a beat, managing playback and phrase duration calculations.
13. **Fetcher**: Provides static methods for fetching sound data associated with phrases or adding new audio recordings.
14. **Sound**: Represents the soundbite associated with a phrase, with methods for playing and merging or joining sounds.
15. **Phrase**: Represents a tabla phrase including its properties, soundbite, and functionality for playing and creating composite or sequential phrases.
16. **CompositionGenerator**: Offers a static method for generating a composition of a specified type using a machine learning model.
17. **AudioToBolConvertor**: Provides a static method to transcribe a Bol from an audio recording based on speed and jati.

## About the Author
Shreyan has been learning the tabla for 12+ years at the [Akhil Bharatiya Gandharva Mahavidyalaya Mandal](https://en.wikipedia.org/wiki/Akhil_Bharatiya_Gandharva_Mahavidyalaya_Mandal). He is currently pursuing a Visharad (equivalent to a Bachelor's) certification.
