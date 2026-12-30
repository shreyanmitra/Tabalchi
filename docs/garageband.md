# Play Tabalchi in GarageBand for Mac

You’ll save two instruments in GarageBand’s **Library → User Patches**: **Tabla – Tabalchi Studio** and **Tabla – Pete Hi + Lo**. A patch remembers the instrument and its settings. Loading a patch changes only the selected track. **Leave your piano track as it is** and give each tabla kit its own track. GarageBand’s factory piano stays available.

**Want to edit the bols?** Start with **Reusable kit**. You need two files the first time: the `.mid` tells GarageBand **when and which keys to play**; the `.sf2` SoundFont supplies **the tabla recordings for those keys**. Put the MIDI on the timeline and load the SoundFont into the instrument on that same track.

**Just want the sound you heard on the website?** Click **Export audio** below the player. Drag that WAV from Finder into an empty part of GarageBand's Tracks area. No SoundFont is needed. You can edit the audio region but not individual MIDI notes.

These instructions are for **macOS**, not GarageBand on iPhone or iPad. Already set up? [Skip to your next composition](#your-next-composition).

## 1. Download a short test

1. Open [Tabalchi](https://shreyanmitra.github.io/Tabalchi/). Save any work before replacing the editor contents. Select **Bols**, set **BPM** to **90**, and enter:

   ```text
   dha | tin | na | tere-kite
   ```

2. Select **Tabalchi Studio** under **Tabla kit**. Play once with looping off. Listen for three single strokes, then four quick strokes in the fourth beat. The four beats take about 2.67 seconds, plus any ringing.
3. Expand **MIDI export**. Check **Play exported MIDI with** matches **Tabla kit**. Changing playback kits updates this choice, but you can override it. Set **Instrument** to **Reusable kit**.
4. Click **Export score as MIDI** and **Download Studio SoundFont**. Check Finder's Downloads folder for both files. For Pete, use the Pete SoundFont button instead.

| Kit | Drag onto the timeline | Load into the instrument |
| --- | --- | --- |
| Tabalchi Studio | `tabalchi-studio.mid` | `tabalchi-studio.sf2` |
| Pete Hi + Lo | `pete-hi-lo.mid` | `pete-hi-lo.sf2` |

Keep the SoundFont in a permanent folder such as **Music → Tabalchi** before loading it. Do not mix rows. Pete's file includes both drums and the Studio fallback sounds. If you downloaded a kit before individual compound strokes were added, download the updated SoundFont once; the old one has the same filename but lacks the new keys.

## 2. Create a separate tabla track

1. For a fresh project, choose **File → New → Empty Project** and create a **Software Instrument** track (keyboard icon). If you already have a piano track, leave it alone. Click **+** above the track headers and create a **new Software Instrument** track for tabla. The new track may also start with a piano sound. That’s normal.
2. In the display at the top, choose **Beats & Project** from the display menu if the tempo is hidden. Set the tempo to **90** for this test. In a project containing other music, changing tempo affects the whole project; use a new project for this check.
3. Drag `tabalchi-studio.mid` from Finder to bar **1** on the **new track**, not your existing piano track. Check the project tempo again after import.
4. Click the track header to the left of the new **green MIDI region**. Press Space to play and again to stop. A piano or another instrument is normal at this stage. If the notes landed on a new track, **select that track**, not the empty one.

Apple: [Import MIDI from Finder](https://support.apple.com/guide/garageband/import-audio-and-midi-files-gbndd01649ed/mac) · [Set the project tempo](https://support.apple.com/guide/garageband/set-the-tempo-gbnd8eff7615/mac)

## 3. Load Tabalchi Studio on the new track

1. Open **GarageBand → Settings → Audio/MIDI** (older versions: **Preferences**). Check **Enable Audio Units**. Close Settings.
2. With the MIDI track selected, press **B** to show **Smart Controls**. Choose **Track**, not Master, if offered. Expand **Plug-ins** on the left. Make the bottom panel taller if necessary.
3. Find the **Instrument** slot showing the current instrument. Click its **right edge** to change instruments. Do not choose an empty effects slot below it.
4. Choose **AU Instruments → Apple → AUSampler → Stereo**. If the sampler window does not appear, click the **center** of the instrument slot.
5. In AUSampler, look for the **gear/action menu** near Output. On versions with **Import Instrument from DLS File**, choose it, even though the file you are opening ends in `.sf2`. Select the matching SoundFont. If asked for a preset, choose the Tabalchi or Pete instrument (bank **0**, program **0**). **Add Samples** is for individual recordings, not the whole bank. If the import command is missing or the file is greyed out, use the alternative below.
6. Return to bar 1 and press Space. You should now hear tabla on the same four beats. Double-click the green region to open the Piano Roll. The Studio test has **seven notes**; the four closely spaced notes at the end are intentional. Pete may have stacked notes for bass and treble.

Apple documents the [instrument slot and Audio Units settings](https://support.apple.com/guide/garageband/use-audio-units-plug-ins-gbnde06a4e4d/mac). The [SoundFont menu walkthrough with screenshots](https://apple.stackexchange.com/questions/296101/how-to-use-soundfonts-in-garageband-10-2/297249) is community guidance for older GarageBand versions; menu labels can differ.

### Alternative: DLSMusicDevice

Use this **instead of** AUSampler if your Mac offers it. Don't add a second instrument to another track.

1. Save the project and quit GarageBand. In Finder press **Shift-Command-G**, enter `~/Library/Audio/Sounds/Banks/`, and press Return. If Banks is missing, go to `~/Library/Audio/Sounds/` and create a folder named `Banks`.
2. Copy the reusable `.sf2` into **Banks**. Reopen the project and select the MIDI track.
3. In the same Instrument slot, choose **AU Instruments → Apple → DLSMusicDevice → Stereo**. Click the center of the slot and change **Sound Bank** from the default bank to the matching Tabalchi or Pete bank. Play from bar 1.
4. If neither Apple instrument is available, use a SoundFont player that supports **Audio Units instruments and SF2**, or use the WAV route above.

## 4. Save both Tabla instruments

1. Select the track playing the Studio test. Open the **Library** with **Y** if it’s hidden. Click **Save** at the bottom right of the Library. This saves an instrument patch, not the MIDI notes.
2. Enter **Tabla – Tabalchi Studio** and click **Save**. Look under **User Patches** for the new name.
3. Back in Tabalchi, keep the same test bols and BPM. Change **Tabla kit** to **Pete Hi + Lo**. In **MIDI export**, confirm **Pete Hi + Lo** and **Reusable kit**, then download `pete-hi-lo.mid` and `pete-hi-lo.sf2`. Put the SoundFont in its permanent folder.
4. In GarageBand, mute the Studio track so you hear only Pete’s kit. Click **+** and create another **Software Instrument** track. Drag `pete-hi-lo.mid` onto it and select the track with the new green region.
5. Repeat step 3’s sampler setup on this new track, choosing **`pete-hi-lo.sf2`**. Play it, then click **Save** in the Library and enter **Tabla – Pete Hi + Lo**. If asked to replace the Studio patch, cancel and check the name.
6. Save the project. Keep both SoundFonts where you loaded them. You can now choose either Tabla patch in other projects without setting up the sampler again.

[Apple: Save a custom patch](https://support.apple.com/guide/garageband/save-custom-patches-gbnd9092951f/mac)

## Your next composition

1. In Tabalchi, select **Reusable kit** and export **only the MIDI**. Note the kit and BPM shown after export.
2. In GarageBand, drag the MIDI to an empty position on the matching tabla track. In a new project, drag it into the empty area **below** existing tracks to keep your piano separate.
3. Select the track containing the imported green region. If GarageBand created a new track or you hear piano, open **Library → User Patches** and click the matching patch:

   | MIDI filename | Saved instrument |
   | --- | --- |
   | `tabalchi-studio.mid` | **Tabla – Tabalchi Studio** |
   | `pete-hi-lo.mid` | **Tabla – Pete Hi + Lo** |

4. Press Space to play. If the sampler forgot the bank, reopen it on that track and select the matching SoundFont from its permanent folder. If earlier notes on the same track need a different instrument, move the imported region to its own track before changing patches.

For the original playback speed, match the project BPM to the export. With variable speeds, the MIDI uses the first tempo as the grid and later changes are encoded in note spacing. Do not add those tempo changes again.

## If something sounds wrong

| Symptom | Check first |
| --- | --- |
| Still piano | Solo the track containing the green region. Check that its Instrument slot shows the sampler and the correct bank. Selecting a new Library patch can replace the sampler. |
| Silence or missing compound strokes | Check mute, solo, volume and the selected preset. Replace an older SoundFont with the latest one and reload it. Test with the imported region, not random keyboard keys; not every key has a sound. |
| Tabla, but the wrong strokes | Check the kit and export mode. Set region transpose to zero. Moving a note up or down selects a different sample; move it horizontally to change timing. |
| Wrong speed or uneven subdivisions | Check project BPM, turn off region quantization, and compare with an untouched import. Turn off the metronome and Cycle for the test. |
| Doubled hits or too much echo | Solo one track. Mute any WAV reference or duplicate MIDI. Bypass extra effects and turn down reverb and echo while comparing. |
| Attacks are right but tails differ | Reusable kits use MIDI note lengths and velocities. Different samplers interpret these differently. Try the per-score mode below. |

### When to use Match playback (per score)

This mode renders the browser's gain, pan and damping into individual strike samples. Download **both** files after edits and match the kit name **and** trailing ID. Load that SoundFont instead of your reusable patch. A MIDI made in this mode is not interchangeable with the reusable kit. Identical bols can occupy different keys because their tails differ. Moving a note does not recalculate damping on its neighbors. If you hit the 128-key limit, split the score or use **Reusable kit**.

