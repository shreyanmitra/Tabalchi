from __future__ import annotations

import json
import re
from typing import Any

BOL_AUDIO_MAP = {
    "hiflick": "lockett/tabla comp mus hi samples/flick.wav",
    "hike": "lockett/tabla comp mus hi samples/ke 3.wav",
    "naaccent": "lockett/tabla comp mus hi samples/na accent.wav",
    "naclosed": "lockett/tabla comp mus hi samples/na closed.wav",
    "naopen": "lockett/tabla comp mus hi samples/na open.wav",
    "hina": "lockett/tabla comp mus hi samples/na.wav",
    "hine": "lockett/tabla comp mus hi samples/ne.wav",
    "tealternate": "lockett/tabla comp mus hi samples/te 3.wav",
    "hite": "lockett/tabla comp mus hi samples/te.wav",
    "hithun": "lockett/tabla comp mus hi samples/thun.wav",
    "tialternate": "lockett/tabla comp mus hi samples/ti 2.wav",
    "hiti": "lockett/tabla comp mus hi samples/ti.wav",
    "tinalternate": "lockett/tabla comp mus hi samples/tin 2.wav",
    "hitin": "lockett/tabla comp mus hi samples/tin.wav",
    "vhoop": "lockett/tabla comp mus lo samples/Hi Vhoop.wav",
    "byhaopen": "lockett/tabla comp mus lo samples/byha open.wav",
    "loflick": "lockett/tabla comp mus lo samples/flick.wav",
    "geattack": "lockett/tabla comp mus lo samples/ge open attack.wav",
    "geopen": "lockett/tabla comp mus lo samples/ge open.wav",
    "gequick": "lockett/tabla comp mus lo samples/ge quick.wav",
    "gesofthigh": "lockett/tabla comp mus lo samples/ge soft open hi.wav",
    "gesoft": "lockett/tabla comp mus lo samples/ge soft open.wav",
    "gestaccato": "lockett/tabla comp mus lo samples/ge stacatto.wav",
    "gubend": "lockett/tabla comp mus lo samples/gu bend up.wav",
    "loke": "lockett/tabla comp mus lo samples/ke 3.wav",
    "ge": "Ge.m4a",
    "ga": "Ge.m4a",
    "ghet": "Ge.m4a",
    "gat": "Ge.m4a",
    "ke": "Ke.m4a",
    "ki": "Ke.m4a",
    "ka": "Ke.m4a",
    "kat": "Kat.m4a",
    "ghen": "Ghen.m4a",
    "na": "Na.m4a",
    "ta": "Ta.m4a",
    "tin": "Tin.m4a",
    "thun": "Thun.m4a",
    "te": "Te.m4a",
    "ti": "Te.m4a",
    "tit": "Te.m4a",
    "tet": "Te.m4a",
    "ne": "Ne.m4a",
    "re": "Ne.m4a",
    "ra": "Ne.m4a",
    "di": "Di.m4a",
    "tere": "Tere.m4a",
    "tete": "Tete.m4a",
    "s": "S.m4a",
    "dha": "Dha.m4a",
    "dhin": "Dhin.m4a",
    "dhet": "Dhet.m4a",
    "dhe": "Dhet.m4a",
    "dhere": "Dheredhere.m4a",
    "dhete": "Dhete.m4a",
    "kre": "Kre.m4a",
    "kran": "Kran.m4a",
    "gran": "Dhin.m4a",
    "terekite": "Terekite.m4a",
    "gadigene": "Gadigene.m4a",
    "nagetete": "Nagetete.m4a",
    "kitetaka": "Kitetaka.m4a",
    "dheredhere": "Dheredhere.m4a",
    "teretere": "Teretere.m4a",
}

BOL_SYLLABLES = {
    "ge": 1,
    "ga": 1,
    "ghet": 1,
    "gat": 1,
    "ke": 1,
    "ki": 1,
    "ka": 1,
    "kat": 1,
    "ghen": 1,
    "na": 1,
    "ta": 1,
    "tin": 1,
    "thun": 1,
    "te": 1,
    "ti": 1,
    "tit": 1,
    "tet": 1,
    "ne": 1,
    "re": 1,
    "ra": 1,
    "di": 1,
    "tere": 2,
    "tete": 2,
    "s": 1,
    "dha": 1,
    "dhin": 1,
    "dhet": 1,
    "dhe": 1,
    "dhere": 2,
    "dhete": 2,
    "kre": 1,
    "kran": 1,
    "gran": 1,
    "terekite": 4,
    "gadigene": 4,
    "nagetete": 4,
    "kitetaka": 4,
    "dheredhere": 4,
    "teretere": 4,
}

BHARI_TO_KHALI_MAP = {
    "dha": "ta",
    "ge": "ke",
    "ga": "ke",
    "ghet": "ke",
    "gat": "ke",
    "dhin": "tin",
    "dhete": "tete",
    "dheredhere": "teretere",
    "gran": "kran",
}

JATI_TO_COUNT = {
    "chatusra": 4,
    "tisra": 3,
    "khanda": 5,
    "misra": 7,
    "mishra": 7,
    "sankeerna": 9,
}

MIN_TEMPO_RATE = 0.25
MAX_TEMPO_RATE = 4.0
SPEED_CLASS_DEFAULTS = {
    "vilambit": 45,
    "madhya": 90,
    "drut": 180,
}

_TOKEN_RE = re.compile(r"[A-Za-z]+(?:-[A-Za-z]+)*")
_BEAT_RANGE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$")


def _normalize_jati_count(value: Any) -> int:
    if isinstance(value, (int, float)) and value > 0:
        return int(value)

    if isinstance(value, str):
        key = value.strip().lower()
        if key in JATI_TO_COUNT:
            return JATI_TO_COUNT[key]
        try:
            number = float(key)
            if number > 0:
                return int(number)
        except ValueError:
            pass

    return 4


def _normalize_speed(value: Any) -> float:
    if isinstance(value, (int, float)) and value > 0:
        return float(value)

    if isinstance(value, str):
        key = value.strip().lower()
        if key in SPEED_CLASS_DEFAULTS:
            return float(SPEED_CLASS_DEFAULTS[key])
        try:
            number = float(key)
            if number > 0:
                return number
        except ValueError:
            pass

    return 60.0


def _resolve_ranged_value(specifier: Any, beat_number: int, normalizer, default: Any) -> Any:
    if not isinstance(specifier, dict):
        return normalizer(specifier)

    for key, value in specifier.items():
        if not isinstance(key, str):
            continue
        match = _BEAT_RANGE_RE.match(key)
        if not match:
            continue
        begin = float(match.group(1))
        end = float(match.group(2))
        if begin <= beat_number < end:
            return normalizer(value)

    return normalizer(default)


def infer_khali_from_bhari(text: Any) -> str:
    if not isinstance(text, str):
        return ""

    def _replace_token(match: re.Match[str]) -> str:
        token = match.group(0)
        parts = token.split("-")
        replaced_parts = [BHARI_TO_KHALI_MAP.get(part.lower(), part.lower()) for part in parts]
        merged = "-".join(replaced_parts)

        if token.isupper():
            return merged.upper()
        if token and token[0].isupper():
            return merged[0].upper() + merged[1:]
        return merged

    return _TOKEN_RE.sub(_replace_token, re.sub(r"\b(dha|dhin)[1-5]\b", r"\1", text, flags=re.I))


def _push_phrase_if_present(sections: list[str], value: Any) -> None:
    if not isinstance(value, str):
        return
    trimmed = value.strip()
    if not trimmed or trimmed.lower() == "infer":
        return
    sections.append(trimmed)


def get_phrase_sections(components: Any) -> list[str]:
    sections: list[str] = []
    if not isinstance(components, dict):
        return sections

    main_theme = components.get("mainTheme")
    if isinstance(main_theme, dict):
        _push_phrase_if_present(sections, main_theme.get("bhari"))
        khali = main_theme.get("khali")
        if isinstance(khali, str) and khali.strip().lower() == "infer":
            _push_phrase_if_present(sections, infer_khali_from_bhari(main_theme.get("bhari")))
        else:
            _push_phrase_if_present(sections, khali)

    paltas = components.get("paltas")
    if isinstance(paltas, list):
        for palta in paltas:
            if not isinstance(palta, dict):
                continue
            _push_phrase_if_present(sections, palta.get("bhari"))
            khali = palta.get("khali")
            if isinstance(khali, str) and khali.strip().lower() == "infer":
                _push_phrase_if_present(sections, infer_khali_from_bhari(palta.get("bhari")))
            else:
                _push_phrase_if_present(sections, khali)

    if not isinstance(main_theme, dict):
        _push_phrase_if_present(sections, components.get("content"))

    _push_phrase_if_present(sections, components.get("tihai"))

    return sections


def tokenize_beat(beat_text: Any) -> list[tuple[str, str]]:
    if not isinstance(beat_text, str):
        return []

    tokens: list[tuple[str, str]] = []
    for match in _TOKEN_RE.finditer(beat_text):
        raw = match.group(0)
        normalized = raw.replace("-", "").lower()
        normalized = {"ghe": "ge", "kra": "kre", "dhi": "di"}.get(normalized, normalized)
        if normalized:
            tokens.append((raw, normalized))
    return tokens


def parse_beat_phrases(beat_text: Any) -> list[dict[str, Any]]:
    if not isinstance(beat_text, str):
        return []

    normalized_spacing = []
    in_group = False
    for char in beat_text.strip():
        if char == "[":
            in_group = True
        elif char == "]":
            in_group = False

        normalized_spacing.append("*" if char == " " and in_group else char)

    phrases: list[dict[str, Any]] = []
    for raw_part in "".join(normalized_spacing).split():
        if raw_part.startswith("["):
            group_items = [
                item for item in raw_part.replace("[", "").replace("]", "").split("*") if item
            ]
            divisor = len(group_items) or 1
        else:
            group_items = [raw_part]
            divisor = 1

        for raw_item in group_items:
            raw_text = raw_item.replace("~", "")
            normalized = re.sub(r"^(dha|dhin)[1-5]$|^(tin)2$", lambda m: m[1] or m[2], raw_text.replace("-", "").lower().rstrip("+"))
            normalized = {"ghe": "ge", "kra": "kre", "dhi": "di"}.get(normalized, normalized)
            if raw_text == "=":
                normalized = "s"
            if not normalized or normalized == "infer":
                continue

            natural_syllables = BOL_SYLLABLES.get(normalized, 1)
            explicit_syllables = raw_text.count("-") + 1 if "-" in raw_text else natural_syllables
            slot_syllables = explicit_syllables / divisor
            phrases.append(
                {
                    "rawText": raw_text,
                    "normalized": normalized,
                    "naturalSyllables": natural_syllables,
                    "slotSyllables": slot_syllables,
                }
            )

    return phrases


def build_playback_plan(source_json_payload: Any) -> dict[str, Any]:
    parsed = json.loads(source_json_payload) if isinstance(source_json_payload, str) else source_json_payload
    if not isinstance(parsed, dict):
        raise ValueError("Cannot build playback plan: source is not a JSON object.")

    components = parsed.get("components")
    if not isinstance(components, dict):
        raise ValueError("Cannot build playback plan: components is missing.")

    phrase_sections = get_phrase_sections(components)
    timeline: list[dict[str, Any]] = []
    token_counter = 0
    cursor_seconds = 0.0
    tempo_rates: list[float] = []

    for section in phrase_sections:
        for beat_text in section.split("|"):
            beat_number = sum(1 for item in timeline if item.get("kind") == "divider") + 1
            partial = re.match(r"^\s*@0\.5\s+", beat_text)
            phrases = parse_beat_phrases(beat_text[partial.end():] if partial else beat_text)
            beat_speed = _resolve_ranged_value(parsed.get("speed"), beat_number, _normalize_speed, 60)
            jati_count = (
                sum(item["slotSyllables"] for item in phrases)
                if partial or str(parsed.get("jati")).strip().lower() == "infer"
                else _resolve_ranged_value(parsed.get("jati"), beat_number, _normalize_jati_count, 4)
            )
            if not isinstance(jati_count, (int, float)) or jati_count <= 0:
                jati_count = 4

            syllable_duration = (0.5 if partial else 1.0) * 60.0 / (float(beat_speed) * float(jati_count))
            tempo_rates.append((float(beat_speed) * float(jati_count)) / 240.0)

            for phrase in phrases:
                slot_duration = phrase["slotSyllables"] * syllable_duration
                timeline.append(
                    {
                        "kind": "token",
                        "tokenIndex": token_counter,
                        "rawText": phrase["rawText"],
                        "normalized": phrase["normalized"],
                        "fileName": BOL_AUDIO_MAP.get(phrase["normalized"]),
                        "naturalSyllables": phrase["naturalSyllables"],
                        "slotSyllables": phrase["slotSyllables"],
                        "startSec": cursor_seconds,
                        "durationSec": slot_duration,
                        "endSec": cursor_seconds + slot_duration,
                        "beatNumber": beat_number,
                        "beatSpeed": beat_speed,
                        "jatiCount": jati_count,
                    }
                )
                cursor_seconds += slot_duration
                token_counter += 1

            timeline.append({"kind": "divider"})

    while timeline and timeline[-1].get("kind") == "divider":
        timeline.pop()

    tokens = [item for item in timeline if item.get("kind") == "token"]
    if not tokens:
        raise ValueError("No playable bols found in components.")

    missing_audio: list[str] = []
    for item in tokens:
        if not item.get("fileName") and item["normalized"] not in missing_audio:
            missing_audio.append(item["normalized"])

    speed = _normalize_speed(parsed.get("speed"))
    jati_count = _normalize_jati_count(parsed.get("jati"))
    raw_rate = sum(tempo_rates) / len(tempo_rates) if tempo_rates else (float(speed) * jati_count) / 240.0
    tempo_rate = max(MIN_TEMPO_RATE, min(MAX_TEMPO_RATE, raw_rate))

    name = parsed.get("name") if isinstance(parsed.get("name"), str) else "composition"

    return {
        "name": name,
        "speed": speed,
        "jatiCount": jati_count,
        "rawRate": raw_rate,
        "tempoRate": tempo_rate,
        "playbackRate": tempo_rate,
        "pitchPreserved": True,
        "timeline": timeline,
        "tokens": tokens,
        "missingAudio": missing_audio,
        "playableCount": sum(1 for item in tokens if item.get("fileName")),
    }
