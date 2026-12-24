import { derived, writable } from 'svelte/store'

type Locale = 'pl' | 'en'
const preference = 'sam-paint.language'
function initial(): Locale {
  try {
    return localStorage.getItem(preference) === 'en' ? 'en' : 'pl'
  } catch {
    return 'pl'
  }
}
export const language = writable<Locale>(initial())
language.subscribe((value) => {
  document.documentElement.lang = value
  try {
    localStorage.setItem(preference, value)
  } catch {
    /* Storage can be disabled for local HTML files. */
  }
})

const english: Record<string, string> = {
  Plik: 'File',
  Edycja: 'Edit',
  Efekty: 'Effects',
  Nowy: 'New',
  'Otwórz…': 'Open…',
  'Zapisz .scraw': 'Save .scraw',
  'Zapisz projekt .scproj': 'Save project .scproj',
  Cofnij: 'Undo',
  Ponów: 'Redo',
  Wytnij: 'Cut',
  Kopiuj: 'Copy',
  'Zaznaczenie na nową warstwę': 'Move selection to new layer',
  'Scal w dół': 'Merge down',
  'Scal widoczne warstwy': 'Merge visible layers',
  Wklej: 'Paste',
  Usuń: 'Delete',
  'Zaznacz wszystko': 'Select all',
  Odznacz: 'Deselect',
  'Centruj w pionie': 'Center vertically',
  'Centruj w poziomie': 'Center horizontally',
  'Centruj na ekranie': 'Center on canvas',
  Negatyw: 'Invert colors',
  Rozmycie: 'Blur',
  'Pędzel rozmycia': 'Blur brush',
  'Tryb ekranu': 'Screen mode',
  'nowy ekran': 'new screen',
  'kol.': 'colors',
  Narzędzia: 'Tools',
  Ołówek: 'Pencil',
  Gumka: 'Eraser',
  Spray: 'Spray',
  Linia: 'Line',
  Wielokąt: 'Polygon',
  Prostokąt: 'Rectangle',
  Elipsa: 'Ellipse',
  Wiadro: 'Fill',
  Pipeta: 'Eyedropper',
  Zaznaczenie: 'Selection',
  Tekst: 'Text',
  Rozmiar: 'Size',
  Promień: 'Radius',
  Siatka: 'Grid',
  Powiększ: 'Zoom in',
  Pomniejsz: 'Zoom out',
  'Dopasuj do okna': 'Fit to window',
  Płótno: 'Canvas',
  'Skaluj proporcjonalnie': 'Scale proportionally',
  'Zmień szerokość': 'Resize width',
  'Zmień wysokość': 'Resize height',
  'Narożnik zachowuje proporcje · Bok zmienia jeden wymiar':
    'Corners keep proportions · Edges resize one dimension',
  'Rozmiar wklejanego obrazu': 'Pasted image size',
  Dopasuj: 'Fit',
  Edytuj: 'Edit',
  Anuluj: 'Cancel',
  Wstaw: 'Insert',
  'Zamknij wielokąt': 'Close polygon',
  Podgląd: 'Preview',
  Paleta: 'Palette',
  'Edytuj kolor': 'Edit color',
  Indeks: 'Index',
  'dwuklik edytuje': 'double-click to edit',
  'kolor SAM': 'SAM color',
  'Kolor SAM': 'SAM color',
  'Kolor SAM · indeks': 'SAM color · index',
  Zamknij: 'Close',
  'Edytuj kolor rysowania': 'Edit foreground color',
  Kolor: 'Color',
  Tło: 'Background',
  'Zamień kolory': 'Swap colors',
  'Edytuj tło': 'Edit background',
  Warstwy: 'Layers',
  'Dodaj warstwę': 'Add layer',
  'Przenieś wyżej': 'Move up',
  'Przenieś niżej': 'Move down',
  'Powiel warstwę': 'Duplicate layer',
  'Zmień nazwę': 'Rename',
  'Usuń warstwę': 'Delete layer',
  Ukryj: 'Hide',
  Pokaż: 'Show',
  'Nazwa warstwy': 'Layer name',
  Warstwa: 'Layer',
  kopia: 'copy',
  'Bez nazwy': 'Untitled',
  'Wstaw tekst': 'Insert text',
  'Wpisz tekst…': 'Enter text…',
  Czcionka: 'Font',
  'Nazwa własna': 'Custom name',
  'Nazwa czcionki': 'Font name',
  'Wpisz nazwę czcionki': 'Enter a font name',
  'Wczytaj systemowe': 'Load system fonts',
  Pogrubienie: 'Bold',
  Kursywa: 'Italic',
  'Podgląd tekstu': 'Text preview',
  'Umieść na płótnie': 'Place on canvas',
  'Dostępne rodziny czcionek': 'Available font families',
  'Brak listy. Wpisz nazwę ręcznie.':
    'No list available. Enter a font name manually.',
  'Brak dostępu do listy. Wpisz nazwę ręcznie.':
    'Cannot access the font list. Enter a font name manually.',
  'Możesz wpisać nazwę ręcznie. Brakującą czcionkę zastąpi sans-serif.':
    'Enter a name manually if needed. Missing fonts fall back to sans-serif.',
  'Sprawdź nazwę i rozmiar. Napis musi zmieścić się na ekranie.':
    'Check the font name and size. The text must fit on the canvas.',
  'Pipeta · LPM pobiera kolor · PPM pobiera tło':
    'Eyedropper · Left-click for foreground · Right-click for background',
  'Przeciągnij, aby narysować · Shift utrzymuje proporcje 1:1':
    'Drag to draw · Hold Shift for a 1:1 ratio',
  'Przeciągnij, aby wygładzić piksele': 'Drag to smooth pixels',
  'Przeciągnij napis · Enter zatwierdza · Esc anuluje':
    'Drag the text · Enter to apply · Esc to cancel',
  'Kliknij na płótnie, aby wstawić tekst': 'Click the canvas to insert text',
  'Przeciągnij obraz lub jego narożnik · Enter zatwierdza · Esc anuluje':
    'Drag the image or a corner · Enter to apply · Esc to cancel',
  'Klikaj wierzchołki · Enter zamyka · Esc anuluje':
    'Click to add vertices · Enter to close · Esc to cancel',
  'Kliknij, aby dodać pierwszy wierzchołek': 'Click to add the first vertex',
  'Przeciągnij zaznaczenie · Shift skaluje · Ctrl+D odznacza':
    'Drag to move · Shift to resize · Ctrl+D to deselect',
  'Przeciągnij, aby zaznaczyć fragment': 'Drag to select an area',
  'Dwa kolory na każde 8 × 1 px': 'Two colors per 8 × 1 pixels',
  'LPM rysuje · PPM używa tła':
    'Left-click to draw · Right-click for background',
  'Warstwa jest ukryta. Kliknij ikonę oka, aby ją pokazać.':
    'Layer hidden. Click the eye icon to show it.',
  'Najpierw zatwierdź lub anuluj operację':
    'Apply or cancel the current operation first',
  'Wycięto do schowka': 'Cut to clipboard',
  'Skopiowano do schowka': 'Copied to clipboard',
  'Dostęp ograniczony · użyto schowka aplikacji':
    'Access restricted · Used the internal clipboard',
  'Brak obrazu · spróbuj Ctrl+V': 'No image available · Try Ctrl+V',
  'Zapisano widoczne warstwy. Zachowaj projekt przez Plik → Zapisz projekt.':
    'Visible layers saved. Use File → Save project to keep layers editable.',
  'Nieznany format pliku': 'Unknown file format',
  'Błędne dane obrazu': 'Invalid image data',
  'Błędne atrybuty Mode 2': 'Invalid Mode 2 attributes',
  'Błędny projekt SAM Paint': 'Invalid SAM Paint project',
  'Plik jest za duży': 'File is too large',
  'Nie udało się otworzyć pliku': 'Could not open the file',
  'Zmienić tryb ekranu?': 'Change screen mode?',
  'Otworzysz pusty ekran w trybie': 'This will open a blank screen in',
  'Utracisz niezapisane zmiany w bieżącym obrazie.':
    'You will lose unsaved changes to the current image.',
  'Zmień tryb': 'Change mode',
}
export const tr = derived(
  language,
  (lang) => (key: string) => (lang === 'en' ? (english[key] ?? key) : key),
)
