from __future__ import annotations

from abc import ABC, abstractmethod
from types import SimpleNamespace
import json

class Notation(ABC):

    VALID_NOTATIONS = ["Bhatkande", "Paluskar"] #No registered here because there can only be two types of notation

    @classmethod
    @abstractmethod
    def toString(cls, bol:Bol) -> str:
        ...

    @classmethod
    def display(cls, bol:Bol, fileName:str):
        with open(fileName, "w", encoding="utf-8") as outFile:
            outFile.write(cls.toString(bol))

def _taal_lines(bol, paluskar):
    lines = []
    clap_count = 0
    position = 0
    for beat in bol.beats:
        if beat.saam:
            clap_count = position = 0
        position += 1
        position = getattr(beat, "cyclePosition", position)
        if beat.clap == 1:
            clap_count += 1
        if paluskar:
            mark = "1" if beat.saam else "+" if beat.clap == -1 else str(position) if beat.clap == 1 else " "
        else:
            mark = "0" if beat.clap == -1 else "×" if beat.saam else str(clap_count) if beat.clap == 1 else " "
        total = sum(n for _, n in beat.phrases)
        words = []
        signs = []
        for i, (phrase, n) in enumerate(beat.phrases):
            word = phrase.ids[0] + beat.expressions[i]
            if paluskar:
                value = n / total
                sign = {1: "─", 0.5: "○", 0.25: "⌣", 0.125: "⌣⌣"}.get(value, f"({value:.6g} matra)")
                width = max(len(word), len(sign))
                signs.append((" " * ((width - len(sign)) // 2) + sign).ljust(width))
                word = (" " * ((width - len(word)) // 2) + word).ljust(width)
            elif n != phrase.syllables:
                word += f"({n:g})"
            words.append(word)
        group = " ".join(words)
        if not paluskar and len(words) > 1:
            group = "(" + group + ")"
        prefix = f"{beat.number:>4} {mark:>2}  "
        lines.append(prefix + group.rstrip())
        if paluskar:
            lines.append(" " * len(prefix) + " ".join(signs).rstrip())
    return "\n".join(lines)


class Bhatkande(Notation):
    @classmethod
    def toString(cls, bol:Bol) -> str:
        return _taal_lines(bol, False)


class Paluskar(Notation):
    @classmethod
    def toString(cls, bol:Bol) -> str:
        return _taal_lines(bol, True)


def format_web_notation(payload):
    score = json.loads(payload)
    beats = []
    for row in score["beats"]:
        phrases = [(SimpleNamespace(ids=[p["label"]], syllables=p["natural"]), p["slots"])
                   for p in row.pop("tokens")]
        beats.append(SimpleNamespace(**row, phrases=phrases, expressions=[""] * len(phrases)))
    return {"Bhatkande": Bhatkande, "Paluskar": Paluskar}[score["style"]].toString(
        SimpleNamespace(beats=beats))

