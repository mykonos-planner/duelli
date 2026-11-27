# Duelli

15 minigiochi per **2 giocatori sullo stesso iPad**, pensati per un iPad mini in verticale con i due giocatori seduti ai lati opposti del dispositivo: metà schermo (e comandi) per ciascuno, con la vista del giocatore 2 ruotata di 180°.

Ogni gioco ha una schermata di spiegazione con obiettivo e comandi specifici per i due giocatori, poi la partita, poi la schermata di vittoria con Rigioca / Tutti i giochi.

## I 15 giochi

1. Aria Hockey
2. Duello di Carri
3. Spinta Sumo
4. Serpenti
5. Pong Estremo
6. Rompi Mattoni
7. Conquista (territorio, 45 s)
8. Bombe!
9. Astro Duello
10. Corsa a Ostacoli
11. Sfida a Canestro
12. Pallavolo
13. Torre Perfetta
14. Tiro alla Fune
15. Catapulta

## Struttura

- `Sources/` — app SwiftUI + `WKWebView` che carica il gioco locale dal bundle (nessuna rete, nessuna dipendenza).
- `Web/` — motore e minigiochi in HTML/Canvas/JavaScript: `engine.js` (canvas, multi-touch, schermate, HUD), `app.css`, `index.html`, `g01…g15`.
- `Resources/` — asset catalog (icona app, colore di lancio).
- `project.yml` — progetto Xcode generato con [XcodeGen](https://github.com/yonaskolb/XcodeGen).
- `.github/workflows/build-ipa.yml` — compila l'app su macOS e allega la IPA alla Release `v1.0`.

## Prova locale dei giochi

```bash
cd Web
python -m http.server 8123
# apri http://127.0.0.1:8123
```

## Build della IPA

Il workflow parte a ogni push su `main` (o manualmente da *Actions → Build IPA*): installa XcodeGen, genera il progetto, compila per `iphoneos` senza firma, impacchetta `Payload/Duelli.app` in `Duelli.ipa` e la pubblica nella Release.

## Installazione sull'iPad

La IPA è **non firmata**: non si installa con un tap, serve un Apple ID e uno strumento di sideload.

1. Scarica `Duelli.ipa` dalla Release.
2. Installa [Sideloadly](https://sideloadly.io) (Windows/macOS) o AltStore.
3. Collega l'iPad, trascina la IPA in Sideloadly, inserisci il tuo Apple ID e avvia.
4. Sull'iPad: *Impostazioni → Generali → VPN e gestione dispositivi*, autorizza lo sviluppatore.

Con un Apple ID gratuito la firma dura 7 giorni e va rinnovata; con un account sviluppatore Apple dura un anno.
