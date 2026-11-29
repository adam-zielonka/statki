# Statki

Klasyczna bitwa morska dla jednego gracza, z interfejsem PL/EN na komputer i telefon.
Obie plansze, nagłówki i tło tworzą jedną kartkę ze wspólną, ciągłą siatką.
Statki są bez wypełnienia,
obrysowane lekko nierówną kreską granatowego „długopisu”, a trafienia wyglądają jak ręcznie stawiane iksy. Po zatopieniu
iksy zostają, a cały statek wyróżnia wspólny obrys bez wypełnienia.
Odręczne nagłówki i kolorowe notatki uzupełniają papierowy styl.
Fonty Caveat i DM Sans są serwowane lokalnie jako podzbiory WOFF2 (alfabet łaciński
z polskimi znakami); ich licencje SIL OFL znajdują się w `public/fonts/`.
Przed startem wybierz przeciwnika i ustaw flotę: wybierz statek, a potem pole, na które
ma przejść; ponowny wybór statku obraca go wokół wskazanego pola. Podgląd pokazuje nowe
położenie, a pozycje stykające się z innym statkiem są odrzucane. Flotę można też losować.
Trafienie daje kolejny strzał, a pudło przekazuje turę. Statki nie stykają się, również po przekątnej.
Woda wokół zatopionego statku jest oznaczana automatycznie.

## Przeciwnicy

- **Felek — odkrywca:** losuje nieodkryte pola.
- **Hugo — łowca:** po trafieniu ostrzeliwuje sąsiednie pola trafień, nie trzymając się linii statku.
- **Ada — strategini:** łączy pościg za trafionym statkiem z przeszukiwaniem w szachownicę;
  po zatopieniu wszystkich większych statków przeszukuje pozostałe pola.
- **Lena — nawigatorka:** zlicza legalne położenia pozostałych statków i wybiera pola
  o największej liczbie pasujących układów; po trafieniu skupia się na dobiciu statku.

Każdy kolejny rywal potrzebuje średnio mniej strzałów do wygranej: w symulacji
1000 flot Felek 75, Hugo 62, Ada 57, a Lena 55.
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
co przyciski i komunikaty „Atakujesz” / „Pod ostrzałem”, nad cyframi kolumn.
Po zakończeniu gry logo zastępuje wyrwana kartka z zeszytu w kratkę
z napisem „Wygrana” albo „Przegrana” i przyciskiem rewanżu wewnątrz kartki.
Kartka może nachodzić na plansze i nie zmienia ich położenia; na telefonie jest mniejsza,
by nie zasłaniać imienia rywala. Nad planszą rywala pojawia się liczba Twoich strzałów
z celnością (po wygranej) albo liczbą zatopionych statków (po przegranej).
Po końcu partii na zatopionych statkach obu flot płonie rysowany ogień,
a nad ocalałymi statkami zwycięzcy wystrzeliwują odręczne fajerwerki.
Animacja trwa około 10 sekund i zatrzymuje się na nieruchomym rysunku, by nie obciążać
telefonu. Efekty znikają przy rewanżu. Przy ograniczeniu ruchu w systemie od razu
są nieruchomymi rysunkami.
Gdy statek przylega do brzegu planszy, ramka zastępuje tę krawędź jego obrysu.
Przyciski przy krawędziach nagłówka otwierają okna zasad i ustawień.
W ustawieniach wybierzesz tempo
rywala (spokojne, zwykłe lub szybkie), język, rozpoczniesz nową grę i otworzysz GitHub.
Wybrany przeciwnik i tempo są zapamiętywane w przeglądarce, tak jak język.
Otwarcie zasad lub ustawień nie przerywa rozgrywki. Nowa gra anuluje oczekujące
ruchy komputera. Planszę można obsługiwać klawiaturą: plansza rywala to jeden
przystanek klawisza Tab, strzałki przechodzą po wszystkich polach (także ostrzelanych),
a Enter lub spacja oddaje strzał. Fokus zostaje na planszy po strzale i w turze rywala,
a po końcu partii przechodzi na przycisk rewanżu. Własna plansza przed bitwą działa
tak samo: Enter wybiera, przenosi lub obraca statek, a Escape anuluje wybór.
Komunikaty dla czytników ekranu podają, kto strzelał, w które pole i z jakim wynikiem,
a przy ustawianiu floty — wybrany statek, jego nowe położenie albo powód odmowy. W trybie wysokiego kontrastu
statki, flota i legenda pozostają widoczne.

See [DEVELOPMENT.md](DEVELOPMENT.md) for local setup and validation.


## Language / Język

The browser version supports Polish and English. On the first visit it uses the
first supported language from the browser’s preferences, falling back to English.
The English / Polski buttons in Settings save an explicit choice
in this application’s local storage, as do the chosen opponent and pace.
Switching language preserves the current game. If storage is blocked, language switching
still works for the current visit.
