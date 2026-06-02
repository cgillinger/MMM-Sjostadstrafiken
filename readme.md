# MMM-Sjostadstrafiken

En MagicMirror²-modul som visar avgångstider för Sjöstadstrafiken (båttrafiken mellan Barnängsbryggan, Lumabryggan och Henriksdalsbryggan i Stockholm).

> Det här är ett personligt hobbyprojekt som jag byggt för eget bruk och lagt upp ifall det är till nytta för någon annan. Jag jobbar på det på fritiden, så issues och PR:ar är välkomna men svar kan dröja. Använd på egen risk.

![Exempel på hur modulen ser ut](screenshots/screenshot.jpg)

## Installation

1. Navigera till din MagicMirror's modules-mapp:
```bash
cd ~/MagicMirror/modules/
```

2. Klona ner modulen:
```bash
git clone https://github.com/yourusername/MMM-Sjostadstrafiken.git
```

Modulen har inga externa beroenden och kräver ingen ytterligare installation. Den använder endast standardbibliotek som redan finns i MagicMirror och Node.js.

## Snabbstart

För att snabbt komma igång, lägg till följande i din `config/config.js`:

Observera att när du först startar modulen kan det ta upp till en minut innan avgångarna visas. Detta är normalt och beror på att modulen behöver läsa in och bearbeta tidtabellerna samt synkronisera med den aktuella tiden.

```javascript
{
    module: "MMM-Sjostadstrafiken",
    position: "top_right",
    config: {
        preferredStop: "Lumabryggan"  // Din närmaste brygga
    }
}
```

## Konfiguration

Här är alla tillgängliga inställningar med standardvärden:

```javascript
{
    module: "MMM-Sjostadstrafiken",
    position: "top_right",
    config: {
        updateInterval: 30000,        // Hur ofta modulen uppdateras (i millisekunder)
        retryDelay: 5000,            // Tid mellan återförsök vid fel (i millisekunder)
        maxRetries: 3,               // Antal återförsök vid fel
        preferredStop: "Lumabryggan", // Din föredragna brygga (markeras med grön kant)
        maxVisibleDepartures: 9,      // Maximalt antal avgångar som visas per brygga
        animateHighlights: true,      // Animera highlightade avgångar
        debug: false                  // Aktivera debug-läge för felsökning
    }
}
```

### Bryggor
Följande bryggor finns tillgängliga:
- Barnängsbryggan
- Lumabryggan
- Henriksdalsbryggan

### Highlightning av avgångar
För din valda preferredStop kommer avgångar att markeras enligt följande:
- Grön markering: Avgång inom 10-20 minuter
- Gul markering: Avgång inom 0-10 minuter

## Tidtabeller

Modulen hanterar automatiskt olika tidtabeller för:
- Vardagar
- Helger
- Helgdagar (använder helgtidtabellen)
- Särskilda dagar (t.ex. julafton, nyårsafton, midsommarafton)

### Vardagar
- Trafik mellan 06:00-00:00
- 20-minuterstrafik under normala tider
- 10-minuterstrafik under rusningstid (07:00-09:00 och 15:50-18:00)

### Helger och helgdagar
- Trafik mellan 08:00-00:00
- 20-minuterstrafik hela dagen

## Felsökning

Om modulen inte visar några avgångar:

1. Vänta i minst en minut efter uppstart - modulen behöver tid för att läsa in tidtabellerna
2. Kontrollera att config.js är korrekt formaterad
2. Aktivera debug-läge genom att sätta `debug: true` i din config
3. Kontrollera MagicMirror-loggen för felmeddelanden:
```bash
pm2 logs mm
```

## Uppdateringar

För att uppdatera modulen:

```bash
cd ~/MagicMirror/modules/MMM-Sjostadstrafiken
git pull
```

## Bidra

Har du förslag på förbättringar eller hittat en bugg? Skapa gärna en Issue eller Pull Request på GitHub.

## Licens

MIT

---

## Exempel på mer avancerad konfiguration

Här är ett exempel på en mer avancerad konfiguration som visar fler möjligheter:

```javascript
{
    module: "MMM-Sjostadstrafiken",
    position: "top_right",
    config: {
        updateInterval: 15000,        // Uppdatera var 15:e sekund
        preferredStop: "Lumabryggan",
        maxVisibleDepartures: 12,     // Visa fler avgångar
        animateHighlights: true,
        debug: true,                  // Aktivera debugging
        retryDelay: 10000,           // Längre tid mellan återförsök
        maxRetries: 5                 // Fler återförsök vid fel
    }
}
```

## Teknisk information

Modulen:
- Använder svenska helgdagar för att bestämma rätt tidtabell
- Cachar tidtabeller för bättre prestanda
- Hanterar automatiskt övergången mellan dagar
- Är responsiv och anpassar sig efter skärmstorlek
- Använder minimal nätverkstrafik genom smart cachning
- Har en initial uppstartstid på upp till en minut för att säkerställa korrekt inläsning och bearbetning av tidtabeller

