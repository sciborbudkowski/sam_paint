# SCRAW v1 — format bitmap SAM Paint

Plik `.scraw` zawiera jeden obraz indeksowany. **Każdy piksel zajmuje dokładnie jeden bajt**, również w Mode 2 i 3. Plik składa się z nagłówka, palety i ciągłej tablicy pikseli. Do wyświetlenia na SAM Coupé potrzebne jest jeszcze spakowanie indeksów i ustawienie palety.

Opis odpowiada funkcjom [encode, decode i rgb w src/sam.ts](src/sam.ts). Do testów i konwerterów służy [czytnik w Pythonie](examples/scraw.py).

## 1. Układ pliku

Wszystkie przesunięcia liczymy w bajtach od zera. Każde pole liczbowe jest pojedynczym bajtem bez znaku. Kolejność bajtów procesora nie ma znaczenia. Zakresy w tabelach obejmują oba końce. Prefiks `0x` oznacza zapis szesnastkowy.

| Offset | Długość | Pole | Wartość |
|---|---:|---|---|
| 0–4 | 5 | Sygnatura | ASCII `SCRAW`, czyli hex `53 43 52 41 57`, bez końcowego zera |
| 5 | 1 | Wersja | `0x01` |
| 6 | 1 | Tryb | `0x02`, `0x03` lub `0x04` |
| 7 | N | Paleta | N kodów kolorów SAM, każdy 0–127, w kolejności indeksów od 0 |
| 7 + N | W × 192 | Piksele | Po jednym indeksie 0…N−1 na piksel |

Wymiary i liczba kolorów wynikają wyłącznie z trybu. Plik nie zawiera pól długości, wyrównania, kompresji, przezroczystości, sumy kontrolnej ani danych za ostatnim pikselem. Indeks 0 jest zwykłym kolorem. Wszystkie wpisy palety są obecne, nawet nieużywane. Ich wartości mogą się powtarzać.

| Tryb | W × H | N | Paleta (hex) | Piksele (hex) | Bajtów na wiersz | Długość pliku |
|---|---|---:|---|---|---:|---:|
| 2 | 256 × 192 | 16 | 07–16 | 17–C016 | 256 | 49 175 (0xC017) |
| 3 | 512 × 192 | 4 | 07–0A | 0B–1800A | 512 | 98 315 (0x1800B) |
| 4 | 256 × 192 | 16 | 07–16 | 17–C016 | 256 | 49 175 (0xC017) |

Mode 2 i 4 mają tę samą długość. Rozróżnia je bajt pod offsetem 6. W Mode 3 do obliczeń bezwzględnych offsetów potrzeba więcej niż 16 bitów.

W Node.js przy wywołaniu funkcji edytora użyj `decode(new Uint8Array(readFileSync(path)))`. Sam `Buffer` ma inną konwersję na tekst, przez co obecny dekoder błędnie odrzuca jego sygnaturę.

## 2. Adresowanie pikseli

Początek układu współrzędnych znajduje się w lewym górnym rogu. X rośnie w prawo, Y w dół. Wiersze następują bezpośrednio po sobie. Dopuszczalne współrzędne spełniają `0 <= x < W` i `0 <= y < 192`.

```text
pixel_start = 7 + N
offset      = pixel_start + y * W + x
index       = file[offset]
sam_code    = file[7 + index]
```

Dla obrazu wczytanego do bufora zawierającego wyłącznie piksele pomiń `pixel_start`. W trybach 2 i 4 mnożenie przez W odpowiada przesunięciu o 8 bitów w lewo, w trybie 3 o 9 bitów. W Mode 3 piksele w podglądzie 4:3 są dwa razy węższe od pikseli w Mode 4. Zachowaj wszystkie 512 próbek w wierszu.

**Dodatkowy warunek Mode 2.** W każdym wierszu jest 32 rozłącznych grup po osiem pikseli, począwszy od X równego 0, 8, 16, …, 248. Każda grupa może zawierać najwyżej dwa różne indeksy. Liczą się indeksy, nawet jeśli ich kody kolorów są identyczne. Plik nie zapisuje osobnego bajtu atrybutu ani informacji, który kolor był tłem.

## 3. Kolor SAM i RGB

Kod koloru to siedem bitów. Bit 3 zwiększa wszystkie trzy składowe o jeden poziom. Edytor przelicza poziomy 0–7 na RGB 0–255 według poniższej tabeli.

| Bit | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|---|---|
| Znaczenie | zawsze 0 | G × 4 | R × 4 | B × 4 | RGB × 1 | G × 2 | R × 2 | B × 2 |

Dla `b(i) = (sam_code >> i) & 1` obliczenia bez liczb zmiennoprzecinkowych wyglądają następująco.

```text
r = 4*b(5) + 2*b(1) + b(3)
g = 4*b(6) + 2*b(2) + b(3)
b = 4*b(4) + 2*b(0) + b(3)
RGB = ((255*r + 3) div 7, (255*g + 3) div 7, (255*b + 3) div 7)
```

`div` oznacza dzielenie całkowite. Można je zastąpić tablicą `[0, 36, 73, 109, 146, 182, 219, 255]`. Przykładowo kod 0 to czarny, 8 to RGB(36,36,36), 34 to RGB(219,0,0), a 127 to biały. Dla sprzętowej palety SAM zachowaj siedmiobitowe kody. Opis rejestrów zawiera [World of SAM — Palette](https://www.worldofsam.org/products/palette).

## 4. Przykład binarny

Początek poprawnego pliku Mode 3, w zapisie szesnastkowym. Lewa kolumna z offsetami nie należy do pliku.

```text
00000   53 43 52 41 57 01 03
00007   00 22 08 7F
0000B   00 01 02 03 03 02 01 00
```

Aby uzyskać kompletny plik testowy, dopisz 98 296 zer. Piksel (1, 0) jest pod offsetem `0x0C`. Ma indeks 1, więc odczytaj bajt z offsetu `0x08`. Wynikiem jest kod `0x22` (34). Drugi wiersz zaczyna się pod offsetem `0x20B`.

## 5. Odczyt strumieniowy na Z80

1. Odczytaj 7 bajtów. Porównaj pierwszych sześć z `53 43 52 41 57 01` i sprawdź tryb.
2. Odczytaj N bajtów palety. Odrzuć kody z ustawionym bitem 7.
3. Odczytaj kolejno 192 wiersze po W bajtów. Dla każdego sprawdź indeksy i ograniczenie Mode 2. Przetwarzaj wiersz przed pobraniem następnego.
4. Odrzuć niepełne odczyty i nadmiarowe dane. Jeśli znasz długość pliku, porównaj ją wcześniej z tabelą.

Wystarczy bufor wejściowy na 512 bajtów i oddzielne miejsce na paletę. Poniższe procedury przyjmują **już sprawdzony wiersz**. HL wskazuje początek wiersza, DE początek bufora wynikowego. Na wyjściu HL i DE wskazują za przetworzone dane. Procedury zmieniają AF i BC. Odczyt pliku, mapowanie stron pamięci, wybór trybu i programowanie palety pozostają po stronie programu wywołującego.

### Mode 4

Dwa indeksy na bajt, lewy w starszej połówce. Indeksy `0x0A, 0x03` dają `0xA3`.

```asm
pack4_row:
    ld b,128
pack4_next:
    ld a,(hl)
    inc hl
    rlca
    rlca
    rlca
    rlca
    or (hl)
    inc hl
    ld (de),a
    inc de
    djnz pack4_next
    ret
```

### Mode 3

Cztery indeksy na bajt, od bitów 7–6 do 1–0. Wiersz z przykładu zaczyna się po spakowaniu od `1B E4`. W obu trybach wynik ma 128 bajtów na wiersz i 24 576 bajtów na ekran. W Mode 3 uwzględnij wybór banku palety przez bity 5 i 6 HMPR opisany w [SAM Coupé Technical Manual, rozdział CLUT in Mode 4 & Mode 3](https://markfixesstuff.com/wp-content/uploads/2026/11/SAM-Coupe-Technical-Manual-v3.pdf#page=25).

```asm
pack3_row:
    ld b,128
pack3_next:
    xor a
    ld c,4
pack3_pixel:
    add a,a
    add a,a
    or (hl)
    inc hl
    dec c
    jr nz,pack3_pixel
    ld (de),a
    inc de
    djnz pack3_next
    ret
```

### Mode 2

Dla każdej ósemki wybierz pierwszy indeks jako kolor bitu 0, drugi różny jako kolor bitu 1. Gdy grupa jest jednolita, przypisz obu kolorom ten sam indeks i użyj maski 0. Lewy piksel odpowiada bitowi 7. Grupa `[2, 5, 5, 2, 2, 5, 2, 5]` daje maskę `0x65` oraz parę `(2, 5)`. Zamiana indeksów i odwrócenie maski daje identyczny obraz.

W układzie ekranu opisanym przez [World of SAM — Screen Modes](https://www.worldofsam.org/products/screen-modes) maski zajmują 6144 bajty od początku ekranu, a atrybuty zaczynają się po 8192 bajtach. Dla grupy o numerze `g = 32*y + (x >> 3)` maska trafia pod offset `g`, a atrybut pod `0x2000 + g`. Przerwa 2048 bajtów występuje w pamięci ekranu. W pliku SCRAW jej nie ma. Funkcja `mode2_group` zwraca maskę i oba indeksy osobno, przed kodowaniem atrybutu docelowego.

## 6. Użycie w Pythonie

Uruchom z katalogu projektu. Wymagany jest Python 3.9 lub nowszy.

```sh
python3 examples/scraw.py obraz.scraw
```

Przykład użycia czytnika w konwerterze.

```python
from examples.scraw import load, mode2_group, packed_row

img = load("obraz.scraw")
print(img.mode, img.width, img.height)
print(img.palette, img.row(0)[:8], img.rgb_at(0, 0))

if img.mode == 2:
    for y in range(img.height):
        row = img.row(y)
        for x in range(0, img.width, 8):
            mask, zero, one = mode2_group(row[x:x + 8])
            # Tutaj zapisz maskę i zakoduj atrybut dla urządzenia docelowego.
else:
    bitmap = b"".join(packed_row(img, y) for y in range(img.height))
    assert len(bitmap) == 24576
```

Zmienna `bitmap` zawiera wyłącznie spakowane indeksy. Paletę przechowuj osobno. Oryginalny format SAM BASIC `SCREEN$` zawiera dodatkowe dane palety i nie jest wymienny z SCRAW.
