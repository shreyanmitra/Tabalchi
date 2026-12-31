"""Run with the installed wheel's interpreter: python -I tools/check_installed.py."""
import os
from pathlib import Path
import sys
import tempfile


def offline(event, args):
    if event in {"socket.connect", "socket.getaddrinfo", "urllib.Request"}:
        raise RuntimeError(f"Unexpected network access: {event}")


root = Path(__file__).resolve().parents[1]
sys.addaudithook(offline)
with tempfile.TemporaryDirectory() as tmp:
    original = Path.cwd()
    try:
        os.chdir(tmp)
        import Tabalchi as tabla
        from pydub import AudioSegment

        package = Path(tabla.__file__).parent
        assert package != root / "Tabalchi", "Install the wheel, not the source checkout"
        files = [p for pattern in ("*.m4a", "*-resonant.wav", "hilo/*/*.wav")
                 for p in (root / "recordings").glob(pattern)]
        for source in files:
            installed = package / source.relative_to(root)
            assert installed.read_bytes() == source.read_bytes(), source
            assert len(AudioSegment.from_file(installed)) > 0, source
        for sound in tabla.Sound.sounds.values():
            path = Path(sound.recording)
            assert path.is_relative_to(package) and path.is_file(), path
        bol = tabla.BolParser().parse(tabla.TEMPLATE_PATH)
        for style in (tabla.Bhatkande, tabla.Paluskar):
            assert style.toString(bol).strip()
        assert not Path("recordings").exists()
        print(f"Offline: {len(files)} recordings, template and both notation styles OK")
    finally:
        os.chdir(original)
