# Statki

Klasyczna bitwa morska dla jednego gracza, z interfejsem PL/EN na komputer i telefon.
Obie plansze, nagłówki i tło tworzą jedną kartkę ze wspólną, ciągłą siatką.
Statki są bez wypełnienia,
obrysowane lekko nierówną kreską granatowego „długopisu”, a trafienia wyglądają jak ręcznie stawiane iksy. Po zatopieniu
iksy zostają, a cały statek wyróżnia wspólny obrys bez wypełnienia.
Odręczne nagłówki i kolorowe notatki uzupełniają papierowy styl.
Fonty Caveat i DM Sans są serwowane lokalnie jako podzbiory WOFF2 (alfabet łaciński
z polskimi znakami); ich licencje SIL OFL znajdują się w `public/fonts/`.
Przed startem wybierz przeciwnika i wylosuj swoją flotę. Trafienie daje kolejny strzał,
a pudło przekazuje turę. Statki nie stykają się, również po przekątnej.
Woda wokół zatopionego statku jest oznaczana automatycznie.

## Przeciwnicy

- **Felek — odkrywca:** losuje nieodkryte pola.
- **Hugo — łowca:** po trafieniu bada sąsiednie pola i kontynuuje linię statku.
- **Ada — strategini:** łączy pościg za trafionym statkiem z przeszukiwaniem w szachownicę;
  po zatopieniu wszystkich większych statków przeszukuje pozostałe pola.
- **Lena — nawigatorka:** zlicza legalne położenia pozostałych statków i wybiera pola
  o największej liczbie pasujących układów; po trafieniu skupia się na dobiciu statku.

Każdy przeciwnik otrzymuje wyłącznie wyniki dotychczasowych strzałów oraz rozmiary
pozostałych statków. Ukryte położenia floty nie są przekazywane algorytmom.

Plansza rywala jest widoczna od początku, a cztery kafelki wyboru leżą na jej kratce
i znikają po starcie. Na wąskiej planszy opis dotyczy wybranego przeciwnika.
Zasady i ustawienia znajdują się po bokach logo; na małym ekranie zmniejszają
się do samych ikon z zachowanymi dostępnymi nazwami. Losowanie jest nad własną
planszą, a start nad planszą przeciwnika — w miejscu późniejszych komunikatów
ataku. Odstępy między przyciskami i logo są niezależne od kratki.
Plansze podpisane są małymi karteczkami samoprzylepnymi: imieniem rywala
oraz „Ja”. Zaczynają się w połowie pierwszej kratki, na tej samej wysokości
co przyciski i komunikaty „Atakujesz” / „Jesteś atakowany”, nad cyframi kolumn.
Po zakończeniu gry logo zastępuje wyrwana kartka z zeszytu w kratkę
z napisem „Wygrałeś” albo „Przegrałeś” i przyciskiem rewanżu wewnątrz kartki.
Kartka może nachodzić na plansze i nie zmienia ich położenia.
Po końcu partii na zatopionych statkach obu flot płonie rysowany ogień,
a nad ocalałymi statkami zwycięzcy wystrzeliwują odręczne fajerwerki.
Efekty znikają przy rewanżu. Przy ograniczeniu ruchu w systemie pozostają
nieruchomymi rysunkami.
Gdy statek przylega do brzegu planszy, ramka zastępuje tę krawędź jego obrysu.
Przyciski przy krawędziach nagłówka otwierają okna zasad i ustawień.
W ustawieniach wybierzesz tempo
rywala (spokojne, zwykłe lub szybkie), język, rozpoczniesz nową grę i otworzysz GitHub.
Wybrany przeciwnik i tempo są zapamiętywane w przeglądarce, tak jak język.
Otwarcie zasad lub ustawień nie przerywa rozgrywki. Nowa gra anuluje oczekujące
ruchy komputera. Planszę można obsługiwać klawiaturą: plansza rywala to jeden
przystanek klawisza Tab, strzałki przechodzą po wszystkich polach (także ostrzelanych),
a Enter lub spacja oddaje strzał. Fokus zostaje na planszy po strzale i w turze rywala,
a po końcu partii przechodzi na przycisk rewanżu. Komunikaty dla czytników ekranu
podają, kto strzelał, w które pole i z jakim wynikiem. W trybie wysokiego kontrastu
statki, flota i legenda pozostają widoczne.

See [DEVELOPMENT.md](DEVELOPMENT.md) for local setup and validation.


## Language / Język

The browser version supports Polish and English. On the first visit it uses the
first supported language from the browser’s preferences, falling back to English.
The English / Polski buttons in Settings save an explicit choice
in this application’s local storage, as do the chosen opponent and pace.
Switching language preserves the current game. If storage is blocked, language switching
still works for the current visit.
