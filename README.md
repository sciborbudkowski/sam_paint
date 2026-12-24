# SAM Paint

Edytor bitmap SAM Coupé w Svelte 5 i TypeScript. Otwórz `dist/SAM-Paint.html` bezpośrednio w przeglądarce. Na starcie zobaczysz edytowalny przykład „Zmierzch”. Polecenie **Plik → Nowy** tworzy czysty obraz w bieżącym trybie. Wybór innego trybu też tworzy pusty ekran. Obie operacje można cofnąć.

## Język i zmiana trybu

Flagi po prawej stronie nazwy pliku przełączają interfejs między polskim i angielskim. Domyślnie edytor używa polskiego. Przeglądarka zapamiętuje wybór w lokalnej pamięci, jeśli jest dostępna. Zmiana języka nie zmienia zawartości obrazu, nazwy pliku ani skrótów klawiaturowych.

Przy przejściu do innego trybu edytor pyta o potwierdzenie, jeśli masz niezapisane zmiany lub rozpoczętą operację. **Anuluj** albo Esc pozostawia bieżący obraz, warstwy i zaznaczenie. **Zmień tryb** otwiera pusty ekran. Gdy pracujesz na wielu warstwach, zapisz projekt przez Ctrl+Shift+S, aby zachować je wszystkie.

## Praca ze źródłami

Użyj Node.js 24 lub 26. Po pobraniu źródeł zainstaluj zależności przez `npm ci`.

- `npm run dev` uruchamia serwer deweloperski.
- `npm run check` sprawdza typy i komponenty Svelte.
- `npm test` uruchamia testy modelu ekranu i formatu pliku.
- `npm run build` generuje aplikację w `dist/` i samodzielny plik `dist/SAM-Paint.html`.

## Tryby

| Tryb | Piksele | Kolory z palety 128 | Zasady |
| --- | --- | --- | --- |
| 2 | 256 × 192 | 16 | Dwa indeksy na każde 8 × 1 px |
| 3 | 512 × 192 | 4 | Piksel o połowę węższy, obraz na ekranie ma proporcje 4:3 |
| 4 | 256 × 192 | 16 | Dowolny indeks na piksel |

W Mode 2 obrys pod kursorem pokazuje grupę atrybutu. Jeśli grupa zawiera już dwa kolory, próba użycia trzeciego zastępuje wszystkie piksele o indeksie klikniętego piksela w tej grupie. Dotyczy to też gumki, wypełnienia, wycinania i wklejania. Przy krawędzi zaznaczenia mogą zmienić się sąsiednie piksele. Cofnij operację przez Ctrl+Z.

## Obsługa

- Lewy przycisk wybiera kolor z palety, prawy wybiera tło. Dwuklik edytuje wpis dla całego obrazu. X zamienia kolory. Przytrzymaj **Ctrl**, aby tymczasowo włączyć pipetę. Kliknij płótno lewym przyciskiem, żeby pobrać kolor, lub prawym, żeby pobrać tło. Po kliknięciu lub puszczeniu Ctrl wraca poprzednie narzędzie. Nadal działa też Alt + kliknięcie.
- P wybiera ołówek, E gumkę, S spray, L linię, W wielokąt, F wiadro, I pipetę, M zaznaczenie.
- Klikaj wierzchołki wielokąta. Enter, przycisk pod płótnem lub kliknięcie blisko pierwszego wierzchołka zamyka obrys. Esc anuluje operację.
- Ctrl+A zaznacza wszystko. Ctrl+C kopiuje zaznaczenie lub cały obraz jako PNG. Ctrl+X wycina zaznaczenie. Delete wypełnia je kolorem tła.
- Po zaznaczeniu fragmentu przeciągaj myszą po płótnie, aby go przesuwać. **Ctrl+D** lub przycisk **Odznacz** za **Wklej** pozostawia fragment w ostatnim położeniu i pozwala zaznaczyć nowy obszar. Ctrl+Z po odznaczeniu przywraca ramkę i możliwość przesuwania, a Ctrl+Y ponownie odznacza. W przypadku wklejki i tekstu odznaczenie zatwierdza wstawienie. Cofnięcie odznaczenia przywraca zaznaczenie bitmapy w zatwierdzonym rozmiarze.
- Przytrzymaj **Shift** nad zaznaczeniem, aby pokazać osiem uchwytów. Narożnik skaluje proporcjonalnie, środek lewego lub prawego boku zmienia szerokość, a środek górnego lub dolnego boku zmienia wysokość. Przeciwległy punkt pozostaje na miejscu. Po złapaniu uchwytu możesz puścić Shift. Esc podczas przeciągania anuluje zmianę rozmiaru. Ctrl+Z po zakończeniu skalowania zaznaczonego obszaru przywraca poprzedni rozmiar i pozycję. Uchwyty działają też na wklejanym obrazie przed zatwierdzeniem.
- Przy aktywnym zaznaczeniu na pasku pojawiają się **Centruj w pionie**, **Centruj w poziomie** i **Centruj na ekranie**. Przeniesienie wypełnia zwolnione miejsce kolorem tła. Wklejony obraz lub tekst można wycentrować przed zatwierdzeniem. Gdy środek wypada między pikselami, dodatkowy piksel marginesu zostaje po prawej lub na dole.
- Ctrl+V wkleja obraz na nową warstwę nad aktywną. Początkowa pozycja to lewy górny róg zaznaczenia lub płótna. Esc usuwa tymczasową warstwę i przywraca wcześniejsze zaznaczenie. Przeciągnij fragment i zatwierdź Enterem. Zbyt duży obraz jest automatycznie zmniejszany w całości. Przeciągnij narożnik albo użyj suwaka pod płótnem, żeby zmienić rozmiar z zachowaniem proporcji w pikselach. **Dopasuj** ustawia największy rozmiar mieszczący się na ekranie. Do zatwierdzenia każda zmiana rozmiaru korzysta z oryginału i metody najbliższego sąsiada. Kolory są dopasowywane do aktualnej palety według odległości RGB. Piksele o alfie poniżej 128 są pomijane. Schowek zachowuje liczbę pikseli, w tym 512 kolumn w Mode 3.
- Dostęp do schowka systemowego zależy od przeglądarki i uprawnień. Jeśli przycisk wklejania nie odczytuje obrazu, spróbuj Ctrl+V albo otwórz wersję na localhost. Przy braku dostępu przyciski korzystają z kopii przechowywanej w aplikacji.
- G przełącza siatkę. + i − zmieniają powiększenie. Ostatni przycisk paska dopasowuje widok do okna.
- Ctrl+Z cofa, Ctrl+Y ponawia. Historia obejmuje do 60 kroków. Ctrl+S pobiera plik, Ctrl+O otwiera plik.

## Warstwy

Panel **Warstwy** znajduje się pod sekcją **Kolor SAM**. Na małym ekranie rozwiń go przyciskiem z nazwą aktywnej warstwy.

- **+** dodaje pustą, przezroczystą warstwę nad aktywną. Kliknij miniaturę lub nazwę, aby wybrać warstwę. Ikona oka ukrywa ją lub pokazuje. Ukryte warstwy są chronione przed rysowaniem.
- Pierwszy wiersz listy leży na wierzchu. Strzałki zmieniają kolejność. Możesz powielać, nazywać i usuwać warstwy. Ctrl+Z cofa również te operacje.
- Na warstwie **Tło** gumka używa koloru tła. Na nowych warstwach gumka, wycinanie i przesuwanie odsłaniają warstwy pod spodem. Prawy przycisk pozwala malować kolorem tła także na przezroczystej warstwie.
- **Edycja → Zaznaczenie na nową warstwę** przenosi zaznaczone piksele nad aktywną warstwę. To samo polecenie znajdziesz na pasku obok przycisku odznaczania. Zaznaczenie pozostaje aktywne. Na warstwie Tło zwolnione miejsce wypełnia kolor tła, na pozostałych staje się przezroczyste. Aby zachować oryginał, użyj Ctrl+C i Ctrl+V.
- **Scal w dół** łączy aktywną warstwę z tą bezpośrednio pod nią. Obie muszą być widoczne. **Scal widoczne warstwy** łączy widoczne warstwy na pozycji najniższej z nich, pozostawiając ukryte osobno. Obie opcje znajdziesz w panelu Warstwy oraz w menu Edycja. Ctrl+Z cofa scalenie.
- Rysowanie, zaznaczenia, kopiowanie i efekty działają na aktywnej warstwie. Pipeta pobiera kolor z widocznego obrazu. Wszystkie warstwy korzystają z jednej palety. W projekcie wielowarstwowym negatyw dobiera kolory z tej palety, aby zachować wygląd pozostałych warstw.
- W miejscach bez widocznych pikseli edytor wyświetla indeks 0. W Mode 2 przy konflikcie w grupie 8 × 1 pierwszeństwo mają dwa różne indeksy z najwyższych widocznych warstw. Pozostałe kolory są przybliżane w podglądzie i eksporcie. Ukrycie górnej warstwy przywraca oryginalne kolory dolnej.

**Ctrl+S** zapisuje widoczny wynik w standardowym pliku `.scraw`. **Ctrl+Shift+S** lub **Plik → Zapisz projekt .scproj** zachowuje wszystkie warstwy z przezroczystością, kolejnością, nazwami, widocznością i aktywną warstwą. **Plik → Otwórz** przyjmuje oba formaty. Projekt nie zawiera historii cofania. Eksport płaskiej bitmapy nie kasuje warstw w edytorze ani oznaczenia niezapisanego projektu wielowarstwowego.

## Kształty i efekty

- **Prostokąt (R)** i **Elipsa (O)** rysują kontur o wybranej grubości. Przytrzymaj Shift podczas przeciągania, aby uzyskać kwadrat lub koło. Puść Shift, aby przywrócić swobodne proporcje. W Mode 3 edytor uwzględnia węższe piksele.
- **Plik** zawiera tworzenie, otwieranie i zapis obrazu. **Edycja** grupuje historię, schowek, zaznaczenie i centrowanie.
- **Efekty → Negatyw** w obrazie jednowarstwowym odwraca siedem bitów każdego wpisu palety dla całego ekranu. Powtórzenie przywraca oryginał. Dla częściowego zaznaczenia edytor szuka najbliższych odpowiedników odwróconych kolorów w obecnej palecie. Ta operacja może być stratna, więc do cofnięcia użyj Ctrl+Z.
- **Efekty → Rozmycie** uśrednia kanały RGB w sąsiedztwie 3 × 3 piksele (5 × 3 w Mode 3) i dopasowuje wynik do palety. Przy aktywnym zaznaczeniu zmienia tylko jego wnętrze. W Mode 2 edytor dobiera parę kolorów w każdej grupie 8 × 1, zachowując piksele poza obszarem efektu.
- **Pędzel rozmycia (B)** działa lokalnie. Suwak reguluje średnicę. Kolejne pociągnięcie ponownie wygładza fragment. Przy ograniczonej palecie niektóre odcienie po zaokrągleniu pozostaną bez zmian.

## Tekst

Wybierz **Tekst** (T) i kliknij miejsce na płótnie. Wpisz jeden lub kilka wierszy, ustaw czcionkę, rozmiar, pogrubienie i kursywę. **Umieść na płótnie** (Ctrl+Enter) pokazuje napis w bieżącym kolorze. Możesz go przeciągnąć, zmienić kolor w palecie lub wrócić do ustawień przez **Edytuj**. Enter zatwierdza, Esc anuluje. Po zatwierdzeniu napis staje się częścią bitmapy. Plik .scraw nie wymaga później tej czcionki.

Przycisk **Wczytaj systemowe** jest dostępny w przeglądarkach obsługujących [Local Font Access](https://developer.mozilla.org/en-US/docs/Web/API/Window/queryLocalFonts) w bezpiecznym kontekście. Po udzieleniu dostępu wybierz rodzinę z listy. Gdy przeglądarka nie udostępnia listy, możesz podać nazwę ręcznie lub wybrać rodzinę ogólną. Niedostępny krój zastąpi sans-serif. Lista i treść napisu pozostają lokalnie.

Edytor zamienia litery na jednokolorowe piksele z przezroczystym tłem. W Mode 3 rasteryzacja uwzględnia węższe piksele. W Mode 2 obowiązują te same zasady atrybutów co dla ołówka.

## Format .scraw w wersji 1

[Specyfikacja binarna SCRAW v1](SCRAW.md) zawiera tabelę offsetów, przykład pliku i procedury Z80. Dostępny jest też [czytnik dla Pythona](examples/scraw.py).

Jeden ciąg bajtów Uint8Array. Pierwsze pięć bajtów to ASCII SCRAW, następnie jeden bajt wersji (1) i jeden bajt trybu (2, 3 lub 4). Od przesunięcia 7 zapisana jest paleta (4 lub 16 bajtów SAM 0–127), a po niej po jednym bajcie indeksu palety na piksel, wierszami od lewego górnego rogu. Rozmiar wynosi 49 175 bajtów w Mode 2 i 4 oraz 98 315 w Mode 3.

SAM BASIC obsługiwał SCREEN$ z danymi pamięci ekranu, paletami i opcjonalnymi zmianami palety dla linii. Poza SAM-em spotyka się rozszerzenia .ss2, .ss3 i .ss4. Edytor obsługuje formaty .scraw i .scproj oraz statyczną paletę. Pomija timingi, przerwania i miganie.

Opis sprzętu i SCREEN$ w World of SAM znajdziesz na stronach [Screen Modes](https://www.worldofsam.org/products/screen-modes) oraz [Palette](https://www.worldofsam.org/products/palette).
