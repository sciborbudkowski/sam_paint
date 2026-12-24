"""Czytnik SCRAW v1 dla Pythona 3.9 lub nowszego, bez zależności."""

from dataclasses import dataclass
from pathlib import Path
import argparse


@dataclass(frozen=True)
class Image:
    mode: int
    width: int
    palette: bytes
    pixels: bytes
    height: int = 192

    def row(self, y: int) -> bytes:
        if not 0 <= y < self.height:
            raise IndexError(y)
        return self.pixels[y * self.width:(y + 1) * self.width]

    def rgb_at(self, x: int, y: int) -> tuple[int, int, int]:
        if not 0 <= x < self.width or not 0 <= y < self.height:
            raise IndexError((x, y))
        return rgb(self.palette[self.pixels[y * self.width + x]])


def rgb(code: int) -> tuple[int, int, int]:
    if not 0 <= code <= 127:
        raise ValueError("Kod SAM poza zakresem")

    def channel(bit: int) -> int:
        level = ((code >> 3) & 1) + 2 * ((code >> bit) & 1) + 4 * ((code >> (bit + 4)) & 1)
        return (255 * level + 3) // 7

    return channel(1), channel(2), channel(0)


def decode(data: bytes) -> Image:
    if len(data) < 7 or data[:6] != b"SCRAW\x01":
        raise ValueError("Brak nagłówka SCRAW v1")
    mode = data[6]
    if mode not in (2, 3, 4):
        raise ValueError("Nieobsługiwany tryb")
    width, count = (512, 4) if mode == 3 else (256, 16)
    start = 7 + count
    if len(data) != start + width * 192:
        raise ValueError("Błędna długość pliku")
    palette, pixels = data[7:start], data[start:]
    if max(palette) > 127 or max(pixels) >= count:
        raise ValueError("Błędny kod koloru lub indeks palety")
    if mode == 2:
        for i in range(0, len(pixels), 8):
            if len(set(pixels[i:i + 8])) > 2:
                raise ValueError(f"Trzeci indeks w grupie x={i % width}, y={i // width}")
    return Image(mode, width, palette, pixels)


def load(path) -> Image:
    return decode(Path(path).read_bytes())


def mode2_group(group: bytes) -> tuple[int, int, int]:
    """Zwróć maskę i indeksy odpowiadające bitom 0 i 1."""
    if len(group) != 8 or len(set(group)) > 2 or max(group) > 15:
        raise ValueError("Błędna grupa Mode 2")
    zero = group[0]
    one = next((p for p in group if p != zero), zero)
    mask = sum((p != zero) << (7 - i) for i, p in enumerate(group))
    return mask, zero, one


def packed_row(image: Image, y: int) -> bytes:
    """Pakuj indeksy do 128 bajtów, od najbardziej znaczących bitów."""
    row = image.row(y)
    if image.mode == 4:
        return bytes((a << 4) | b for a, b in zip(row[::2], row[1::2]))
    if image.mode == 3:
        return bytes((a << 6) | (b << 4) | (c << 2) | d
                     for a, b, c, d in zip(row[::4], row[1::4], row[2::4], row[3::4]))
    raise ValueError("Dla Mode 2 użyj mode2_group()")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        image = load(args.file)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(f"Mode {image.mode}, {image.width} × {image.height}")
    print("Paleta SAM", list(image.palette))
    print("Pierwsze 8 indeksów", list(image.row(0)[:8]))
    print("RGB(0, 0)", image.rgb_at(0, 0))
