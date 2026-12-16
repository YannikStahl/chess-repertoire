# Lean, low-memorization King's Indian (KID) "system" repertoire for Black vs 1.d4 / 1.Nf3 / 1.c4 (club-level online blitz/bullet, research as of 16 Dec 2026)

Conventions used below:
- **[S]** = line or move taken directly from a cited source (book excerpt, variation index, review).
- **[T]** = standard theory from the researcher's own knowledge, **not verified against a source in this session**. Every SAN sequence in this file (66 sequences) was machine-checked for legality with python-chess. Legality does not mean the line is best.
- Source abbreviations: **J1** = Gawain Jones, *Grandmaster Repertoire: King's Indian 1* (Quality Chess, preface dated Dec 2021). **J2** = Jones, *King's Indian 2* (QC, preface Mar 2022). **AL** = Romero & de Prado, *The Agile London System* (NIC 2016, a White-side book). **W113** = John Watson's KID book review #113. **PP** = Petra Papp, "Fighting the Tromp" (ChessBase/CBM 208, 2022).
- Context from the user's own file `/home/yannik/projects/chess-repertoire/data/repertoire-black.json` (read 16 Dec 2026): 1,531 positions and 758 own Black moves. Against 1.e4 the user plays 1...c5 (Sicilian), so Pirc structures are foreign to them. Current choices: 2.Nc3 → 2...g6; 2.Bf4 → 2...g6; 2.Bg5 → 2...Ne4 or 2...g6; Classical 6.Be2 → 6...e5; Sämisch 6.Be3 → 6...c5; Four Pawns 5.f4 → 5...O-O. **No lines at all** after 1.Nf3, 1.c4, 1.d4 Nf6 2.c4 g6 3.g3, or 1.d4 Nf6 2.Nf3 g6 3.Nc3.

---

## Q1. Main lines after 1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6, plus the Fianchetto: the simplest "system" answer to each, how deep to go, key plans

### Takeaway
Modern repertoire authors converge on two pawn breaks. Use **...e5** against "normal" development with Nf3/Be2 (Classical, Gligoric, Petrosian, Exchange, Makogonov with Nf3). Use **...c5** (Benoni-type play with ...e6/...b5) against set-ups that blunt a kingside attack or pin the f6-knight (Sämisch, Averbakh, Four Pawns, 5.h3+Bg5). Where White plays h3 and/or d5, add **...a5 + ...Na6(-c5)**. The Fianchetto is the most theory-heavy area. Jones's ...c5 solution is sharp and theory-dense. A ...Nbd7/...e5/...c6 set-up is the lower-theory, structure-driven alternative.

### Cited Findings
**General philosophy / soundness**
- Jones: "We can play 1...Nf6, 2...g6 and 3...Bg7 against virtually any white set-up (except for 1.e4), before looking up to see what our opponent is doing." Against Nf3+Be2 set-ups Black breaks with ...e5, and when White closes with d5, "we'll move the knight away from f6 and play for a pawn storm... starting with ...f7-f5." — [J1 excerpt, preface](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Jones: against set-ups designed against the kingside assault, "the primary one... being the Sämisch with f2-f3... I recommend playing the ...c7-c5 break instead. This usually leads to Benoni-style structures... We'll aim to generate counterplay by opening the centre with ...e7-e6 and the queenside with ...b7-b5." — [J1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Soundness (Jones, Dec 2021): the KID is "fully playable, as evidenced by the fact that Black is still playing the King's Indian at the highest level of correspondence chess, and scoring fine. Engines still haven't refuted our counterattacking opening." — [J1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- A more cautious 2026 view: the ChessBase review (Lukas Köpl, 25 Apr 2026) of Blohberger's KID course says the critical lines are "highly concrete" and need considerable training. Critical positions are "often slightly worse for Black with limited winning chances". — [ChessBase review](https://en.chessbase.com/post/review-king-s-indian-a-complete-repertoire-for-black-by-gm-felix-blohberger)

**Classical (5.Nf3 O-O 6.Be2 e5 7.O-O)**
- Jones's main repertoire is the Mar del Plata: 7...Nc6 8.d5 Ne7. Against 9.Ne1 it goes 9...Nd7 10.Be3 f5 11.f3 f4 12.Bf2 g5, then 13.Nd3 Nf6 14.c5 Ng6, 13.Rc1 Rf7!?, 13.a4 a5 14.Nd3 b6, or 13.b4 Nf6 14.c5 Ng6. Against the Bayonet 9.b4 he plays 9...a5 (10.bxa5 Rxa5). Against 9.Ne1 Nd7 10.f3 it goes 10...f5 11.g4 Kh8, and 10.Nd3 is met by 10...f5. Against 8.dxe5 Black recaptures 8...dxe5. — [J1 abridged variation index](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Jones also offers a lower-profile sideline, the ...Nbd7 system: 6...Nbd7 7.O-O e5 8.Be3 Qe7 (9.d5 c5; 9.Qc2 c6), and 8.Re1 Re8, 8.d5 Nc5, 8.Qc2 Qe7 9.Rd1 c6. He calls it "the sideline that's stuck with me". — [J1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Low-theory alternative per Watson: Bojkov (*Modernized: The King's Indian Defense*, 2014) gives 6...e5 7.O-O exd4 8.Nxd4 Re8 9.f3 c6 (73 pages of coverage). Watson says "7...exd4 greatly reduces the preparation needed against White". After 10.Kh1 Nbd7 11.Bf4, Watson calls Bojkov's sacrifice 11...Nh5 "substandard" and prefers 11...Qc7. He rejects 10...Nh5 because of 11.g4 Nf6 12.Bf4 h5 13.Nf5. Bojkov's DVD instead uses 6...Na6. — [Watson review #113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)
- Gligoric (7.Be3): Jones plays 7...Ng4 8.Bg5 f6 and then 9.Bc1 Nc6 or 9.Bh4 Nc6. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf). The White-side book *Squeezing the KID* (Semkov & Krykun, Chess Stars 2020) gives the Gligoric "Main Line" as 8.Bg5 f6 9.Bh4 Nc6 10.d5 Ne7 11.Nd2 Nh6. This confirms the Gligoric is White's current "squeeze" weapon. — [Squeezing the KID excerpt/contents](https://www.newinchess.com/media/wysiwyg/product_pdf/8325.pdf)
- Exchange (7.dxe5 dxe5): Jones covers 8.Bg5 and 8.Qxd8 Rxd8. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Petrosian (7.d5): Jones plays **7...a5** in every line. Examples: 8.Bg5 h6 9.Bh4 Na6 10.Nd2 Bd7!?; 8.Be3!?; 8.Bg5 h6 9.Be3!? Ng4; 8.h3 Na6 9.Bg5 Qe8; 8.h3 Na6 9.Be3 Nh5!?; 8.h3 Na6 9.g4. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)

**Makogonov / h3 systems**
- Jones: 5.Nf3 O-O 6.h3 e5 7.d5 a5 (8.Bd3!?, 8.Be3, 8.Bg5, 8.g4 Na6). After 7.dxe5 dxe5 8.Qxd8 Rxd8 9.Bg5 Na6! 10.Nd5 Rd6 11.Bxf6 Bxf6. Against 5.h3 O-O 6.Be3: 6...e5 7.d5 Na6 (8.g4 Nc5; 8.Nf3 Nh5). Against 5.h3 O-O 6.Bg5: 6...c5! 7.d5 e6 8.Bd3 exd5. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Watson: Vigorito, Bojkov and Bologan all recommend ...Na6, or ...e5 followed by ...Na6, against h3 lines. Bojkov's main line is 6.h3 Na6 7.Bg5 Qe8 8.Be2 e5 9.d5 Nh5 10.g3. Watson judges these "playable but often slightly better for White" (review c. 2014; **older source**). — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)

**Sämisch (5.f3)**
- Jones: 5...O-O 6.Be3 c5. Against 7.Nge2 Nc6 he gives 8.Qd2 Qa5! and 8.d5 Ne5 9.Ng3 h5 10.Be2 h4 11.Nf1 e6 (then 12.f4 Nxc4! 13.Bxc4 b5! 14.Bxb5 exd5, or 12.Bg5!?). He also covers 7.d5 e6 and 7.dxc5 dxc5. Against 6.Bg5 he plays 6...c5 7.d5 e6, and against 6.Nge2!? he plays 6...a6!?. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Older alternatives (Watson, c. 2014): Bojkov plays 6...c5 against 6.Be3 and 6...a6 against 6.Bg5. Vigorito plays the Sämisch Panno, 6.Be3 Nc6 7.Nge2 a6 8.Qd2 Rb8. The 6...c5 gambit line 7.Nge2 Qa5 8.Nc1 cxd4 9.Nb3 Qh5... ends with "White's advantage is small but real". — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)
- Bologan's DVD (*King's Indian: A Modern Approach*, ChessBase 2015) shows a piece sacrifice against the Sämisch. — [ChessBase DVD review (Jana Schneider)](https://en.chessbase.com/post/victor-bologan-king-s-indian-a-modern-approach-review-by-jana-schneider)

**Four Pawns (5.f4)**
- Jones plays **5...c5 before castling**: 6.Nf3, 6.dxc5, 6.d5. The main line is 6.d5 O-O 7.Nf3 e6 8.Be2 exd5 9.cxd5 Nbd7!? (10.e5?! or 10.O-O). He writes that White "has to show a lot of accuracy to keep the big pawn centre together... the e4-pawn is too weak". — [J2 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Bologan's DVD does not recommend the main line against the Four Pawns but "a rarer move" (move not named in the review). — [ChessBase DVD review](https://en.chessbase.com/post/victor-bologan-king-s-indian-a-modern-approach-review-by-jana-schneider)

**Averbakh (5.Be2 O-O 6.Bg5)**
- Jones plays 6...c5 (7.dxc5 or 7.d5). His reasoning: "by developing the bishop a bit prematurely, White has weakened the queenside, and so opening up the long diagonal with ...c7-c5 works well. We often reach Benoni-style positions." Jones also covers the 5.Be2 O-O sidelines 6.g4?!, 6.f4!?, 6.h4!? and 6.Be3!?. — [J2 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Other early sidelines in J1: 5.Bd3 O-O 6.Nf3 Bg4 or 6.Nge2 Nc6. Against 5.Nge2 O-O 6.Ng3 he plays 6...h5!?. Against 5.Bg5 he plays 5...h6, with 6.Bh4 c5 and 6.Bf4!? Nc6. — [J1](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Smyslov (4.Nf3 O-O 5.Bg5): 5...h6 (6.Bf4 or 6.Bh4). Against 3.f3 Jones plays 3...c5. — [J2](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)

**Fianchetto (g3)**
- Jones calls it "the most theoretical section of this volume". He plays ...d6 + ...c5, the Yugoslav line 5.Nc3 d6 6.Nf3 c5 7.O-O Nc6 8.d5 Na5 (9.Qd3 or 9.Nd2), and a pseudo-Benoni with 7.d5 e6 8.O-O Re8!?. He calls this set-up "quite rare". — [J2 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- The mainstream classical approach is 6...Nbd7 7.O-O e5 8.e4 c6 (the Debrecen/Classical main line). — [chess.com opening page](https://www.chess.com/openings/Kings-Indian-Defense-Fianchetto-Debrecen-Classical-Main-Line-8.e4-c6-9.b3). Both 6...Nbd7 and 6...Nc6 serve to prepare the central ...e5 advance. — [ChessBase trading-card commentary](https://cards.chessbase.com/market/TradingCard/11AA68BF-B265-4696-B75F-D20D26D5D369)
- Kotronias's Fianchetto volume (QC 2013) is "unbelievably dense", best for advanced players with time and a good memory (Watson). — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)

### Inferences
- **System rule set for a club blitz player** (derived from Jones, Watson and Bojkov above):
  1. Always 1...Nf6, ...g6, ...Bg7, ...O-O, ...d6.
  2. If White has Nf3 and Be2 (or Nge2/Bd3 without f3), play **...e5**.
  3. If White has played f3, an early Bg5 (Averbakh, 5.h3+6.Bg5, Smyslov), or f4, play **...c5**, then ...e6 and exd5, ...Re8 and ...b5.
  4. Once d5 is played after ...e5, either (a) knight off f6 and ...f5 (Mar del Plata), or (b) **...a5 + ...Na6-c5** when White has h3/Bg5 set-ups (Petrosian, Makogonov).
- **Depth.** In the 4.e4 main lines the pawn structure is set by Black's move 9-12 (Mar del Plata ...f5/...f4/...g5 by move 12; Benoni structures by move 8-10). About 10-12 moves is the useful memorization depth. Past that, a plan note does better than more moves. The user's 50-move-deep lines are far beyond what any of these practical repertoires needs to memorize. Even the GM books stop main-line indexes around moves 12-14.
- **Classical: which ...e5 line?** For the user, who already plays 6...e5:
  - Keep **7...Nc6 Mar del Plata** only if they enjoy the race positions. The plans are formulaic (...Ne8/...Nd7, ...f5-f4, ...g5-g4), but the critical theory is enormous (Jones devotes about 4 chapters).
  - The **7...exd4 8.Nxd4 Re8 9.f3 c6** line is the source-backed way to cut preparation (Watson). It leads to a single recurring structure: pressure on e4 and the d6 weakness.
  - A third route is the ...Na6 approach (Blohberger 2025, Perelshteyn DVD, Bojkov DVD). Its point is flexibility rather than less theory.
- **Sämisch.** The user already plays 6...c5, which matches Jones. Club opponents often take on c5 and trade queens (7.dxc5 dxc5 8.Qxd8 Rxd8 9.Bxc5 Nc6 [T]), which gives Black long-term compensation for the pawn. Black also needs a plan for 7.d5 e6 (Benoni with ...exd5, ...a6, ...b5) and 7.Nge2 Nc6.
- **Four Pawns.** The user plays 5...O-O. Switching to Jones's 5...c5 order removes the 6.Nf3 c5 7.d5 e6 8.Be2 exd5 9.e5 tactical complex. It forces White to decide immediately, and 6.d5 leads to the same Benoni-type plan as the Sämisch and Averbakh. It is one more instance of the "...c5 vs over-extended centres" rule. (Researcher's assessment; Jones's index shows 5...c5 but this transposition argument is not quoted from him.)
- **Fianchetto.** For low memorization, the **6...Nbd7 / 7...e5 / 8...c6** set-up is preferable to Jones's ...c5/...Na5 Yugoslav. It is the same "...e5 + ...c6" structure that appears against the Colle, the 2.Nf3 g6 3.g3 lines, the KIA and the Botvinnik English. One structure then covers four White systems.

### Gaps
- Bologan's 2017 book *Bologan's King's Indian* (NIC, 448 pp.) — [publisher listing](https://www.simonandschuster.co.uk/books/Bologans-Kings-Indian/Victor-Bologan/9789056917241) — specific choices against the Makogonov, Averbakh and Fianchetto could not be retrieved.
- Kotronias's specific Fianchetto and Classical recommendations were not retrieved. Only Watson's characterisation ("unbelievably dense") was.
- Jones's replies to 5.Be2 O-O 6.h4!? and the exact moves in the 6...Nbd7 Fianchetto were not visible in the excerpts.
- No 2026 engine/correspondence-level evaluation of 7...exd4 vs 7...Nc6 was found. Watson's assessment is about 12 years old.

---

## Q2. Handling the KID player's "nightmares" in speed chess with a consistent set-up (London, Jobava, Trompowsky, Torre, Colle/Zukertort, Barry/150, Veresov, 2.Nf3 g6 3.g3)

### Takeaway
The two "KID-vs-everything" repertoire authors found, Jones (QC 2022) and Kornev (Chess Stars 2016-17), both keep **...g6** against the London, Torre and 2.Nf3 g6 3.g3. Both play **2...Ne4** (Kornev) or cover 2.Bg5 separately (Jones) against the Trompowsky. Jones makes one principled exception: when White plays an **early Nc3 with the c-pawn still on c2** (Jobava, Barry, Veresov, 150-type), play **...d5**, because otherwise White can transpose to a Pirc. That rule is especially apt for this user, who plays the Sicilian, not the Pirc, against 1.e4. Against the London, the White-side literature shows the KID set-up with ...c5 is fully standard. The main practical danger is a known tactic if Black plays ...Re8 and ...e5 carelessly.

### Cited Findings
- Jones: "I'm recommending 1...Nf6 and 2...g6 against almost everything. The big exception is when White plays an early Nc3 with the pawn remaining on c2. Here I recommend playing ...d7-d5 to prevent White from transposing to a Pirc... we'll look to seize the initiative with a quick ...c7-c5 ourselves." — [J2 excerpt, preface](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Jones on the London: "I hope after going through this course you'll no longer be annoyed by the London System, but agree with me that Black's position has dynamic potential and is much the easier to play." The London chapter (Ch. 14) covers 2.c4 g6 3.Nf3 Bg7 4.Bf4, 2.c4 g6 3.Nc3 Bg7 4.Bf4, 2.Nf3 g6 3.Bf4, and 2.Bf4. — [J2 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Jones's other anti-KID chapters:
  - Barry: 1.d4 Nf6 2.Nf3 g6 3.Nc3 d5, then 4.Bg5?! or 4.Bf4.
  - Torre: 2.Nf3 g6 3.Bg5 Bg7, then 4.e3 or 4.Nbd2.
  - 2.Nf3 g6 sidelines: 3.Nbd2!?, 3.e3, 3.b4.
  - Veresov: 1.d4 Nf6 2.Nc3 d5, then 3.e4?!, 3.e3, 3.Bg5, or 3.Bf4 (the Jobava move order).
  - "Trompowsky & Others": 2.Bg5, 2.c3, 2.e3, 2.Nd2, 2.f3?!.
  - 2.Nf3 g6 3.g3 and 2.g3, plus double fianchettos.
  — [J2 abridged index](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Kornev's Vol. 1 (Chess Stars; PDF dated 2016) chapters:
  - Trompowsky Attack: **2.Bg5 Ne4**.
  - London System: 2.Nf3 g6 3.Bf4.
  - Torre Attack: 2.Nf3 g6 3.Bg5.
  - Fianchetto without c4: 2.Nf3 g6 3.g3 Bg7 4.Bg2 O-O.
  - Rare lines: 2.g3 g6.
  - **Kornev also gives a full Pirc against 1.e4**, so his system accepts Pirc transpositions.
  — [Kornev Vol. 1 excerpt/contents](https://shop.chess-tigers.de/cdn/shop/files/alexei-kornev-a-practical-black-repertoire-with-nf6-g6-d6-volume-1.pdf). The publisher says that against these set-ups "Black, as a rule, remains true to ...Nf6 and ...g6". — [retailer listing](https://chess.co.uk/products/a-practical-black-repertoire-with-nf6-g6-d6-volume-1-and-volume-2-alexei-kornev-2-books)

**London (Bf4)**
- The White-side book *The Agile London System* (NIC 2016) has separate chapters for the London against the Grünfeld set-up (1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 with ...d5) and against the KID (...d6). Its KID main line is 1.d4 Nf6 2.Bf4 g6 3.Nf3 Bg7 4.e3 O-O 5.Be2 d6 6.O-O c5. Black's 7th-move options listed are 7...b6, 7...cxd4, 7...Qb6 (7...Be6, 7...Nh5), with the main line 7.c3 b6 8.h3 Bb7 9.Nbd2 Nbd7 (9...Nc6) 10.a4 a6 11.Bh2 Qc7. Against the Grünfeld set-up the book's index includes **5...Nh5**. — [AL excerpt + index](https://www.newinchess.com/media/wysiwyg/product_pdf/9035.pdf)
- AL: in the KID set-up "Black needs to decide which central break to select, ...e7-e5 or ...c7-c5." On the ...e5 route: 4.Nf3 d6 5.h3 O-O 6.Be2 Nbd7 **7.Bh2!** Qe8 8.c4 e5 9.Nc3 exd4 10.exd4 Ne4 11.Nxe4 Qxe4 12.O-O gives White a space advantage. However, if White castles early, 7.O-O Qe8 8.c4 e5 9.Bh2 Ne4! 10.Nc3 Nxc3 11.bxc3 is equal. — [AL excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9035.pdf)
- **"A Typical Mistake by Black"** (AL): 1.d4 Nf6 2.Nf3 g6 3.Bf4 Bg7 4.e3 d6 5.h3 O-O 6.Be2 Nbd7 7.O-O Re8 8.c4 **e5?!** 9.dxe5 dxe5 10.Nxe5 Nxe5 11.Qxd8 Rxd8 12.Bxe5, and White is a pawn up (the Bf4 pins e5 once the queens come off). — [AL excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9035.pdf)
- AL on the ...c5/...b6 structure: after 6.h3 c5 7.c3 b6 8.O-O Bb7 9.Nbd2 Nbd7 10.Bh2 Re8 11.a4, "11...e5?" fails to the d6 weakness: 12.Nc4 gives White a positional advantage. — [AL excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9035.pdf)
- Club and online sources: Black usually chooses ...e5 or ...c5. ...Nh5 (and sometimes ...g5) harasses the Bf4, and some players skip the central break and storm with ...Nh5/...f5. — [chess.com forum, "KID vs the London"](https://www.chess.com/forum/view/chess-openings/kid-vs-the-london-system); a Lichess blog favours a fast ...c5 with ...Nc6/...Qb6 pressure on b2/d4 against the London, and ...Nh5 to win the bishop pair if the Bf4 is cut off. — [Lichess blog (CkickyCheck)](https://lichess.org/@/CkickyCheck/blog/beating-the-london-system/9qw8qYFP)

**Jobava / Veresov / Barry / 150**
- John Watson's review of a Jobava book gives 1.d4 Nf6 2.Nc3 d5 3.Bf4 g6 4.e3 Bg7 5.h4 as White's aggressive try against Black's ...d5+...g6 set-up. This confirms ...d5/...g6 is a mainstream Black choice there. — [ChessBase, "The Jobava London: theory marches on"](https://en.chessbase.com/post/jobava-london-john-watson-review)
- Forum consensus (low authority): after 1.d4 Nf6 2.Nc3, 2...d5 is considered objectively best. 2...g6 3.Bf4 d6 tends to drift into Pirc-type positions. — [chess.com forum](https://www.chess.com/forum/view/chess-openings/d6-against-jobava-london)

**Trompowsky (2.Bg5)**
- 2...Ne4 is the most popular reply and the "main line Trompowsky" — [365chess](https://365chess.com/chess-openings/Trompowsky-Attack). A KID player on a chess.com forum notes that 2...Ne4 is best "according to theory" but "will not seem like a KID". — [chess.com forum](https://www.chess.com/forum/view/chess-openings/how-to-beat-the-trompowsky-1?lc=1)
- 2...g6 is the way to "turn your Tromp into a King's Indian game", at the cost of allowing Bxf6 and doubled pawns. — [chess.com Trompowsky page](https://www.chess.com/openings/trompowsky-attack)
- Papp (CBM 208, July 2022) recommends **2...c5**. Several branches give KID-like development:
  - 3.e3 Ne4 4.Bf4 Qb6 5.Nc3 Nxc3 6.bxc3 d6, then ...g6/...Bg7/...O-O; Papp gives Black a slight edge.
  - 3.Bxf6 gxf6 4.d5 Qb6 5.Qc1 f5.
  - 3.c3 Ne4 4.Bf4 cxd4 5.Qxd4 d5.
  - 3.d5, the main line, is deferred to Part II.
  — [ChessBase, "Fighting the Tromp"](https://en.chessbase.com/newsroom/post/fighting-the-tromp?page=0)

**Torre (Nf3 + Bg5)**
- The main line runs 1.d4 Nf6 2.Nf3 g6 3.Bg5 Bg7 4.Nbd2 O-O 5.c3 d6 6.e4 c5 7.dxc5 dxc5. — [Wikipedia, Torre Attack](https://en.wikipedia.org/wiki/Torre_Attack). 6...c5 is "not the only, but the most popular move" — [ChessBase CBM147 product page](https://shop.chessbase.com/en/products/cbm147_a48_kingsindian_torre_attack)

### Inferences
- **For this user (a Sicilian player)**, adopt Jones's single rule: **"early Nc3 with c-pawn on c2 → ...d5, then ...g6/...Bg7/...O-O and a quick ...c5."** This replaces their current 2.Nc3 → 2...g6, which invites 3.e4 d6 Pirc/150-attack positions they never see from 1.e4 (Kornev's system assumes the player knows the Pirc; Jones's does not). The structure after ...d5/...g6/...c5 is the same Grünfeld-ish pawn shape the user already plays against the London.
- **London:** both options are sourced and playable.
  - (a) The user's current **...d5 Grünfeld-style set-up** (an AL "versus the Grünfeld" chapter, with ...c5 and ...Nh5 ideas).
  - (b) **KID ...d6 + ...c5** with ...Qb6/...b6. For a *system* player, (b) keeps ...d6 everywhere, while (a) shares the ...d5/...c5 structure with the Jobava/Barry rule.
  - The researcher's suggestion: keep **one** of them, not both. If the user keeps ...d5 against the Jobava/Barry, keeping ...d5 against the London too is the most economical. Either way, learn the AL "typical mistake" (no ...Re8 + ...e5 while White can play dxe5/Nxe5/Qxd8/Bxe5).
- **Trompowsky:** the user's 2...Ne4 is the most theory-backed reply (Kornev also chooses it). If they want KID-consistency instead, **2...g6** is the low-theory option: after 3.Bxf6 exf6, Black plays ...Bg7, ...f5, ...d6, ...O-O, ...Nd7/...c5 with the dark-square bishop pair. The downside is a slightly passive structure that is more strategic than KID-like. Papp's 2...c5 is sharper. Recommendation: keep exactly one (they currently hold both 2...Ne4 and 2...g6 lines, which is the kind of duplication that bloats a repertoire).
- **Torre/Colle/Zukertort/3.g3 without c4:** the KID set-up handles these with ...d6, ...Nbd7, ...e5 (+...c6) or ...c5. These are the same structures as the Fianchetto KID, so no separate theory is needed beyond 6-8 moves.

### Gaps
- Jones's actual moves against 2.Bg5, 2.Bf4 (London without Nf3), and the Veresov 3.Bg5 were not visible in the excerpt (only chapter headings).
- Kornev's specific London and Torre lines (beyond the chapter headings) were not retrieved.
- No source was found on the best KID-set-up reply to the 150 Attack/Pirc-type Be3+Qd2+h4 that is specific to speed chess.
- **Lichess opening explorer statistics could not be collected.** The `explorer.lichess.ovh` API returned "401 Authorization Required" on 16 Dec 2026, so club-level popularity numbers (e.g. how often 1200-2000 blitz players meet the London vs the Jobava vs the Tromp) are missing.

---

## Q3. 1.Nf3 and 1.c4 move orders (Réti/KIA, English with Nc3/g3/e4, Botvinnik), and which transpositions to know

### Takeaway
The KID is unusually move-order-proof. Jones says the Réti and English need no special worry, and that anti-Grünfeld tricks just transpose to normal KIDs. Kornev and Jones both give full chapters for 1.Nf3/1.c4 within the same ...Nf6/...g6/...d6 framework. The user's repertoire currently has **zero** lines after 1.Nf3 and 1.c4. This is a real gap, but a cheap one to fill with about 6-8 lines.

### Cited Findings
- Jones: "With the King's Indian in your arsenal, you don't need to worry about facing the Reti or English move orders at all – we can simply play our King's Indian as normal. The Anti-Grünfeld lines tend to simply transpose to normal King's Indians." — [J1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf)
- Jones's coverage:
  - English: 1.c4 Nf6 2.Nf3 g6 3.b4!? and 2.Nc3 g6 3.g3.
  - Réti: 1.Nf3 Nf6, then 2.g3 or 2.b3.
  - Double fianchettos: 1.Nf3 Nf6 2.g3 g6 3.b3, and the 1.d4 and 1.c4 versions.
  - Rare first moves: 1.g3, 1.b3.
  — [J2 abridged index](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf)
- Kornev Vol. 1 chapters: "Reti. 1.Nf3 Nf6 w/o c4 & d4"; "English. 1.c4 Nf6 w/o Nf3"; "English. 1.c4 Nf6 2.Nf3 g6 A) 3.b3; B) 3.b4; C) 3.g3"; rare lines 1.b4, 1.b3, 1.f4. — [Kornev Vol. 1 contents](https://shop.chess-tigers.de/cdn/shop/files/alexei-kornev-a-practical-black-repertoire-with-nf6-g6-d6-volume-1.pdf)
- Botvinnik-type English against KID set-ups (1.c4 Nf6 2.Nc3 g6 then g3, Bg2, e4) is a recognised anti-KID approach. White-side writing claims it makes Black's ...f5 hard to achieve. — [search result summary of English-opening sources; White-perspective, low specificity](https://www.chess.com/blog/sankofadiego/the-english-opening-botvinnik-system)

### Inferences
- **Transpositions to know** ([T], legality-checked):
  - 1.c4 Nf6 2.Nc3 g6 3.e4 d6 4.d4 Bg7 is a normal KID: Classical/Sämisch/Four Pawns as in Q1. The Mikenas-Carls (1.c4 Nf6 2.Nc3 e6 3.e4) never arises because the KID player answers 2.Nc3 with ...g6.
  - 1.Nf3 Nf6 2.g3 g6 3.Bg2 Bg7 4.O-O O-O 5.d4 d6 6.c4 is the Fianchetto KID.
  - 1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.d4 is the Classical.
  - 1.c4 Nf6 2.Nf3 g6 3.g3 Bg7 4.Bg2 O-O 5.O-O d6 6.d4 is again the Fianchetto KID.
  So the only genuinely new structures are (i) the KIA/Réti without d4 and (ii) English lines where White keeps d3 (Botvinnik/Closed).
- In both, the low-memorization approach is the same "...d6, ...e5, ...Nc6 (or ...c6)" structure: plan ...Nh5/...f5 against a slow White, or ...a5/...Re8/...h6/...Be6 against queenside expansion with Rb1/b4. These plans are [T]. No source in this session evaluated them for club speed chess.
- In the Botvinnik (pawns c4/e4, Nge2), ...c6 with ...a6/...b5 or ...Be6/...Qd7 is the standard way to get play when ...f5 is hard. This is [T] and flagged uncertain.

### Gaps
- No authoritative source with concrete recommended Black lines against the Botvinnik English with a KID set-up was found in this session.
- Neither Jones's nor Kornev's exact moves against 1.Nf3 Nf6 2.g3 (KIA) were visible.

---

## Q4. Concrete ~50-line skeleton (SAN, roughly 8-14 moves deep) with one-line plans

### Takeaway
About 55 lines cover every system above. The 4.e4 main lines stop at Black's 9th-12th move, and anti-KID and flank openings at Black's 6th-8th move. Below is a skeleton. Each line is marked [S] (from a source, linked) or [T] (standard theory, legality-checked only).

### Cited Findings (lines directly from sources; continuation beyond the source marked [T])
**Classical / Mar del Plata (J1: [link](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf))**
1. [S] 1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 9.Ne1 Nd7 10.Be3 f5 11.f3 f4 12.Bf2 g5. Plan: ...Ng6, ...Rf6/...Rf7, ...h5, ...g4. Don't panic about White's c5/Nb5 on the queenside.
2. [S] ...8.d5 Ne7 9.b4 a5 10.bxa5 Rxa5. Plan: slow the queenside by tying White's pieces to a-pawn/a-file issues, then ...Nd7/...f5.
3. [S] Gligoric: 6...e5 7.Be3 Ng4 8.Bg5 f6 9.Bh4 Nc6 10.d5 Ne7 11.Nd2 Nh6. Moves 1-9 are from J1. 10.d5 Ne7 11.Nd2 Nh6 is White's "main line" per [Squeezing the KID](https://www.newinchess.com/media/wysiwyg/product_pdf/8325.pdf). Plan: ...f5 with the knight from h6 supporting it, and ...g5 to trap or blunt the Bh4.
4. [S] 6...e5 7.Be3 Ng4 8.Bg5 f6 9.Bc1 Nc6. Plan: ...f5 or ...exd4/...f5. The knight returns via h6/f7.
5. [S] Exchange: 6...e5 7.dxe5 dxe5 8.Qxd8 Rxd8; [T] 9.Bg5 Re8. Plan: ...c6, ...Na6/...Nbd7-c5, ...h6, ...Be6. Black's bishop and the d4 square are fine.
6. [S] Petrosian: 6...e5 7.d5 a5 8.Bg5 h6 9.Bh4 Na6 10.Nd2 Bd7. Plan: ...Nc5, ...Qe8 to unpin, ...Nh7/...f5 later.
7. [S] 7.d5 a5 8.h3 Na6 9.Bg5 Qe8 (and 9.Be3 Nh5!?). Plan: unpin, then ...Nc5, ...Nh5, ...f5.
8. [S] (Watson/Bojkov, low-theory Classical) 6...e5 7.O-O exd4 8.Nxd4 Re8 9.f3 c6 10.Kh1 Nbd7 11.Bf4 Qc7 (Watson's preference over Bojkov's 11...Nh5). Plan: pressure on e4, ...Nc5/...Ne5, ...a5. Watch the d6 pawn. — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)

**h3 systems (J1)**
9. [S] 5.Nf3 O-O 6.h3 e5 7.d5 a5 8.g4 Na6. Plan: ...Nc5, ...Nh5? only when safe, ...c6/...Bd7. Fight for the dark squares.
10. [S] 6.h3 e5 7.dxe5 dxe5 8.Qxd8 Rxd8 9.Bg5 Na6 10.Nd5 Rd6 11.Bxf6 Bxf6. Equal endgame; Black has the bishop pair.
11. [S] 5.h3 O-O 6.Be3 e5 7.d5 Na6 8.g4 Nc5. Plan: ...c6/...a5. The knight on c5 is the anchor.
12. [S] 5.h3 O-O 6.Bg5 c5 7.d5 e6 8.Bd3 exd5. Benoni plan: ...Re8, ...Na6-c7, ...b5.

**Sämisch (J1)**
13. [S] 5.f3 O-O 6.Be3 c5 7.Nge2 Nc6 8.d5 Ne5 9.Ng3 h5 10.Be2 h4 11.Nf1 e6. Plan: ...exd5, ...b5, with the knight on e5 hitting c4. Sacrifices on c4/b5 are thematic (12.f4 Nxc4!).
14. [S] 7.Nge2 Nc6 8.Qd2 Qa5. Plan: ...Rb8/...a6/...b5, pressure on c3/a2.
15. [S] 6...c5 7.d5 e6; [T] 8.Qd2 exd5 9.cxd5 a6. Benoni plan: ...b5, ...Re8, ...Nbd7.
16. [S] 6...c5 7.dxc5 dxc5; [T] 8.Qxd8 Rxd8 9.Bxc5 Nc6. Gambit endgame: ...Nd7, ...b6 or ...Nd7xc5, with play on the dark squares and the d-file.
17. [S] 5.f3 O-O 6.Bg5 c5 7.d5 e6. Same Benoni plan as #15.
18. [S] 5.f3 O-O 6.Nge2 a6. Plan: ...c5 or ...Nc6/...b5 depending on White's next move.

**Four Pawns (J2: [link](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf))**
19. [S] 5.f4 c5 6.d5 O-O 7.Nf3 e6 8.Be2 exd5 9.cxd5 Nbd7 10.O-O. Plan: ...Re8, ...a6/...b5, ...Nf6-g4/...c4. Undermine e4. Meet e4-e5 with ...dxe5 and piece play.

**Averbakh / other 5th moves (J1/J2)**
20. [S] 5.Be2 O-O 6.Bg5 c5; [T] 7.d5 h6 8.Be3 e6 9.Qd2 exd5 10.exd5 Kh7. Plan: ...Re8, ...Bf5/...Ng4, ...Na6-c7, ...b5.
21. [S] 5.Bd3 O-O 6.Nf3 Bg4. Plan: ...Nc6, ...e5, hitting d4.
22. [S] 5.Bd3 O-O 6.Nge2 Nc6. Plan: ...e5, ...Nd7/...Nh5.
23. [S] 5.Nge2 O-O 6.Ng3 h5. Plan: ...h4 to kick the g3-knight; then ...e5 or ...c5.
24. [S] 5.Bg5 h6 6.Bh4 c5. Benoni/Benko-ish play on the long diagonal.
25. [S] 4.Nf3 O-O 5.Bg5 h6 (Smyslov). Plan: ...d6, ...c5 or ...Nc6/...e5.
26. [S] 1.d4 Nf6 2.c4 g6 3.f3 c5; [T] 4.d5 d6 5.e4 Bg7. Transposes to a Sämisch-Benoni (#15 plan).

**Fianchetto**
27. [S] (chess.com main line to 8...c6) 1.d4 Nf6 2.c4 g6 3.Nf3 Bg7 4.g3 O-O 5.Bg2 d6 6.O-O Nbd7 7.Nc3 e5 8.e4 c6; [T] 9.h3 Re8. Plan: ...exd4 and pressure on e4 with ...Re8/...Qb6/...Nc5, or keep tension with ...a5/...Qb6. — [chess.com](https://www.chess.com/openings/Kings-Indian-Defense-Fianchetto-Debrecen-Classical-Main-Line-8.e4-c6-9.b3)
28. [S] (Jones's sharper alternative) 1.d4 Nf6 2.c4 g6 3.g3 Bg7 4.Bg2 O-O 5.Nc3 d6 6.Nf3 c5 7.O-O Nc6 8.d5 Na5 9.Nd2. Plan: ...a6, ...Rb8, ...b5, pressure on c4.
29. [S] 5.Nc3 d6 6.Nf3 c5 7.d5 e6 8.O-O Re8. Benoni with ...exd5/...Re8.

**Anti-KID (no early c4)**
30. [S] London, KID+...c5: 1.d4 Nf6 2.Bf4 g6 3.Nf3 Bg7 4.e3 O-O 5.Be2 d6 6.O-O c5 7.c3 b6 8.h3 Bb7 9.Nbd2 Nbd7 10.a4 a6 11.Bh2 Qc7. Hedgehog-KID plan: ...Rac8/...Rfe8, then ...e5 only after d6 is covered, or ...cxd4 with play on the c-file. — [AL index](https://www.newinchess.com/media/wysiwyg/product_pdf/9035.pdf)
31. [S] London 6...c5 7.c3 Qb6 8.Qb3 (AL index). Plan: ...Nc6, ...Be6 or trade queens. Pressure on b2/d4.
32. [S] London ...e5 route: 4.Nf3 d6 5.h3 O-O 6.Be2 Nbd7 7.O-O Qe8 8.c4 e5 9.Bh2 Ne4 10.Nc3 Nxc3 11.bxc3, equal (AL).
33. [S] **Trap to avoid** (AL): 1.d4 Nf6 2.Nf3 g6 3.Bf4 Bg7 4.e3 d6 5.h3 O-O 6.Be2 Nbd7 7.O-O Re8 8.c4 e5?! 9.dxe5 dxe5 10.Nxe5 Nxe5 11.Qxd8 Rxd8 12.Bxe5 and White is a pawn up.
34. [S] Jobava rule (...d5): 1.d4 Nf6 2.Nc3 d5 3.Bf4 g6 4.e3 Bg7 5.h4. Black's 5th move is not established in this session (see Gaps). Typical plans are ...c5 and ...Nc6, or ...h5 to stop h4-h5. — [J2](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf), [Watson Jobava review](https://en.chessbase.com/post/jobava-london-john-watson-review)
35. [S] Barry: 1.d4 Nf6 2.Nf3 g6 3.Nc3 d5 4.Bf4; [T] 4...Bg7 5.e3 O-O 6.Be2 c5. Plan: hit d4 with ...c5/...Nc6/...Qb6 before White's Ne5/h4 attack starts.
36. [S] Trompowsky (keep): 1.d4 Nf6 2.Bg5 Ne4 (Kornev); [T] 3.Bf4 d5 4.e3 c5. Plan: ...Nc6, ...Qb6. The Ne4 is supported by ...d5, giving a Grünfeld-like shape.
37. [S] Trompowsky (Papp alternative): 2...c5 3.e3 Ne4 4.Bf4 Qb6 5.Nc3 Nxc3 6.bxc3 d6, then ...g6/...Bg7/...O-O.
38. [S] Trompowsky (Papp): 2...c5 3.Bxf6 gxf6 4.d5 Qb6 5.Qc1 f5.
39. [S] Torre: 1.d4 Nf6 2.Nf3 g6 3.Bg5 Bg7 4.Nbd2 O-O 5.c3 d6 6.e4 c5 7.dxc5 dxc5. Plan: ...Nc6, ...Qc7/...h6, ...b6. Use the Bg7 on the long diagonal. — [Wikipedia](https://en.wikipedia.org/wiki/Torre_Attack), [ChessBase](https://shop.chessbase.com/en/products/cbm147_a48_kingsindian_torre_attack)

### Inferences (lines from standard theory, legality-checked; not verified against a source here)
40. [T] Mar del Plata 9.Nd2: ...8.d5 Ne7 9.Nd2 a5 10.a3 Nd7 11.Rb1 f5 12.b4 Kh8. Plan: ...Ng8/...Nf6, ...f4/...g5 kingside play while ...a5 slows b4-c5.
41. [T] 7...Nc6 8.Be3 Ng4 9.Bg5 f6 10.Bh4 g5 11.Bg3 Nh6. Plan: ...f5 with the knight on h6, and the e5 tension.
42. [T] 7...Nc6 8.dxe5 dxe5 9.Qxd8 Rxd8 10.Bg5 Re8. Plan: ...h6/...Be6/...Nd4, equal.
43. [T] Petrosian 7.d5 a5 8.O-O Na6 9.Bg5 h6 10.Bh4 Qe8. Plan: unpin, ...Nh7/...Bd7, ...Nc5, ...f5 later.
44. [T] Four Pawns 6.dxc5 Qa5 7.Bd3 Qxc5 8.Nf3 O-O. Plan: ...Nc6, ...Bg4, pressure on e4/c4.
45. [T] Four Pawns 6.Nf3 cxd4 7.Nxd4 O-O 8.Be2 Nc6. Maroczy-type: ...Nxd4, ...Be6, ...a5/...Qa5 vs a weakened centre.
46. [T] Averbakh 7.dxc5 Qa5 8.Bd2 Qxc5 9.Nf3 Bg4. Plan: ...Nc6, ...Qa5 and the d4 square.
47. [T] Fianchetto Panno alternative: 6...Nc6 7.Nc3 a6 8.d5 Na5 9.Nd2 c5. Plan: ...Rb8, ...b5. (Sharper; only if the user prefers ...Nc6 to ...Nbd7.)
48. [T] Pirc-route (only if the user keeps 2.Nc3 g6): 1.d4 Nf6 2.Nc3 g6 3.e4 d6 4.Be3 Bg7 5.Qd2 c6. Plan: ...b5, ...Nbd7. **Not recommended for a Sicilian player; prefer #34.**
49. [T] Trompowsky KID-style alternative: 2...g6 3.Bxf6 exf6 4.e3 Bg7 5.g3 f5 6.Bg2 d6 7.Ne2 O-O 8.O-O Nd7, or 4.c4 Bg7 5.Nc3 d6 6.e3 O-O 7.Bd3 f5. Plan: ...c5/...Nf6, using the bishop pair and the dark squares.
50. [T] Tromp 2...Ne4 3.Bh4 d5 4.f3 Nd6. Plan: ...c5 or ...g6/...Bg7, aiming at d4.
51. [T] Torre 4.e3 O-O 5.Bd3 d6 6.O-O Nbd7 7.c3 e5. Plan: ...Re8/...h6, standard KID centre.
52. [T] Colle: 1.d4 Nf6 2.Nf3 g6 3.e3 Bg7 4.Bd3 O-O 5.O-O d6 6.c3 Nbd7 7.Nbd2 e5 8.e4 Re8. The Fianchetto-KID structure; the Bd3 bites on g6.
53. [T] Zukertort: ...5.O-O d6 6.b3 Nbd7 7.Bb2 e5. ...e5 blunts the Bb2.
54. [T] 2.Nf3 g6 3.g3 (no c4): 3...Bg7 4.Bg2 O-O 5.O-O d6 6.c3 Nbd7 7.Qc2 e5 8.e4 c6. Same as #27. (Move 4...O-O is in Kornev's chapter heading.)
55. [T] KIA: 1.Nf3 Nf6 2.g3 g6 3.Bg2 Bg7 4.O-O O-O 5.d3 d6 6.e4 e5 7.Nc3 Nc6. Mirror KID: ...Nh5/...f5 or ...a5/...h6/...Be6.
56. [T] Réti into Fianchetto: ...5.d4 d6 6.c4 Nbd7 7.Nc3 e5 8.e4 c6 = #27.
57. [T] English into KID: 1.c4 Nf6 2.Nc3 g6 3.e4 d6 4.d4 Bg7 5.Nf3 O-O 6.Be2 e5 = #1-8.
58. [T] English 3.e4 without d4: 1.c4 Nf6 2.Nc3 g6 3.e4 d6 4.Nge2 Bg7 5.g3 O-O 6.Bg2 e5 7.O-O Nc6 8.d3. Plan: ...Nh5/...f5 or ...Be6/...Qd7.
59. [T] Botvinnik: 1.c4 Nf6 2.Nc3 g6 3.g3 Bg7 4.Bg2 O-O 5.e4 d6 6.Nge2 e5 7.O-O c6 8.d3 a6. Plan: ...b5, ...Be6/...Nbd7.
60. [T] Closed English with Nf3: 1.c4 Nf6 2.Nf3 g6 3.g3 Bg7 4.Bg2 O-O 5.O-O d6 6.Nc3 e5 7.d3 Nc6 8.Rb1 a5. Plan: ...a5 stops b4; ...h6/...Be6/...Qd7, or ...Nh5/...f5.

- **Pruning recommendation.** In about 55 lines like these, almost every one ends with the structure fixed. The user's existing 200+ line tree can be cut by (a) dropping duplicate answers (e.g. both 2...Ne4 and 2...g6 against the Tromp), (b) truncating every branch at Black's ~12th move with a one-line plan note, and (c) adding the missing 1.Nf3/1.c4/3.g3/3.Nc3-Barry nodes.

### Gaps
- Black's best 5th move after 1.d4 Nf6 2.Nc3 d5 3.Bf4 g6 4.e3 Bg7 5.h4 is not established in this session (candidates include 5...c5, 5...h5 and 5...Nc6, unverified).
- Jones's replies to 5.Be2 O-O 6.h4!? and to the Veresov 3.Bg5 are not known from the excerpts.
- No line in this skeleton has been engine-checked for evaluation in Dec 2026. Only legality was verified.

---

## Q5. What books, courses and strong players recommend for "KID set-up vs everything", with emphasis on low-theory choices and currency (Dec 2026)

### Takeaway
The most complete and most current "KID vs everything" sources are Jones (Chessable 2021, then Quality Chess 2 vols 2021/22) and Blohberger (ChessBase FritzTrainer, 2 parts, Dec 2025). Kornev (Chess Stars, 3 vols c. 2016-17) is the most explicitly "...Nf6/...g6/...d6 against everything" option and accepts Pirc transpositions. None of them is "low theory": Jones's course has 1,000+ trainable lines, and the Blohberger review warns of considerable training effort. The low-theory ingredients identified are:
- 7...exd4 in the Classical (Bojkov, endorsed by Watson as reducing preparation);
- ...c5 against Sämisch/Averbakh/Four Pawns (Jones);
- ...a5/...Na6 against h3/Petrosian set-ups (Jones, Bojkov, Vigorito, Bologan);
- the ...Nbd7/...e5/...c6 Fianchetto structure (standard);
- Jones's "...d5 vs early Nc3" rule.

### Cited Findings
- **Gawain Jones, Grandmaster Repertoire: King's Indian 1 & 2** (Quality Chess; prefaces Dec 2021 and Mar 2022; Vol. 2 is 664 pp.). It is the book version of his Chessable course "Lifetime Repertoires: King's Indian Defense" (Aug 2021, "over 1,000 trainable lines", "not for the faint of heart").
  - Vol. 1: Classical with Mar del Plata plus the ...Nbd7 sideline; Petrosian ...a5; Gligoric; Exchange; Makogonov; Sämisch ...c5.
  - Vol. 2: Averbakh ...c5; Four Pawns 5...c5; Fianchetto ...c5; all anti-KIDs, the English, the Réti and rare first moves.
  — [J1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian1.pdf), [J2 excerpt](https://shop.chess-tigers.de/cdn/shop/files/KingsIndian2.pdf), [NIC product page](https://www.newinchess.com/grandmaster-repertoire-king-s-indian-2), [Chessable course description (blog)](https://immortalchess101.blogspot.com/2021/08/lifetime-repertoires-kings-indian.html). CHESS magazine: "the club player would learn plenty just from reading the key text passages and studying the main lines." — [chess.co.uk listing](https://chess.co.uk/products/grandmaster-repertoire-kings-indian-1-gawain-jones)
- **Felix Blohberger, King's Indian – A Complete Repertoire for Black, Parts 1-2** (ChessBase FritzTrainer, released 9 Dec 2025).
  - Part 1, "Mastering the Sidelines": London, Trompowsky, g3/b3 fianchettos, with emphasis on g3 systems.
  - Part 2, "The Classical Main Lines": Be3/Be2/O-O, Four Pawns, h3 systems.
  - It is built around **...Na6**, allowing ...e5, ...c5 or ...c6 + ...b5. It is described as "practical, clear, and flexible", focused on typical structures, and rated 4/5. Caveats: considerable training effort, and critical lines often slightly worse for Black.
  — [ChessBase product news](https://en.chessbase.com/post/felix-blohberger-king-s-indian-a-complete-repertoire-for-black-part-1-2), [ChessBase review, Apr 2026](https://en.chessbase.com/post/review-king-s-indian-a-complete-repertoire-for-black-by-gm-felix-blohberger)
- **Alexei Kornev, A Practical Black Repertoire with ...Nf6, ...g6, ...d6** (Chess Stars).
  - Vol. 1: English, Réti, Pirc and the queen's-pawn games without c4, including Tromp 2...Ne4, the London, the Torre and the fianchetto. The PDF is dated Aug 2016.
  - Vol. 2: King's Indian (1.d4/2.c4), 380 pp., with many correspondence games.
  — [Vol. 1 excerpt](https://shop.chess-tigers.de/cdn/shop/files/alexei-kornev-a-practical-black-repertoire-with-nf6-g6-d6-volume-1.pdf), [Vol. 2 listing](https://chess.co.uk/products/a-practical-black-repertoire-with-nf6-g6-d6-volume-2-kings-indian-alexei-kornev)
- **"The Modernized KID"**: this is Dejan Bojkov, *Modernized: The King's Indian Defense* (2014), plus his DVD *A Modern Way to Play*.
  - Sämisch: 6...c5 against Be3 and 6...a6 against Bg5.
  - Classical: 7...exd4 in the book, ...Na6 on the DVD.
  - Makogonov: ...Na6.
  Watson called it "very useful for the average KID player, including masters", with some substandard lines. **Older (2014).** — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)
- **Older repertoire books Watson recommends for club players** (c. 2014): Vigorito, *Attacking Chess: The King's Indian* I-II (Everyman 2010/11; Sämisch Panno 6...Nc6); Bologan, *The King's Indian: A Complete Black Repertoire* (2009); Bojkov. Watson says videos are "less detailed and a better match for developing players", and Kotronias is "unbelievably dense". Also listed: *Dangerous Weapons: The King's Indian* (2009); Perelshteyn DVD *Dominate White with 6...Na6*. — [W113](https://theweekinchess.com/john-watson-reviews/john-watson-book-review-113-kings-indian-part-2)
- **Bologan**: DVD *King's Indian: A Modern Approach* (2015) covers early Bg5/Bf4 sidelines, 5.h3, Averbakh, Four Pawns (a rarer move rather than the main line) and the Sämisch (a piece sacrifice). — [ChessBase review](https://en.chessbase.com/post/victor-bologan-king-s-indian-a-modern-approach-review-by-jana-schneider). His book *Bologan's King's Indian* (NIC 2017, 448 pp.) is a complete repertoire. — [listing](https://www.simonandschuster.co.uk/books/Bologans-Kings-Indian/Victor-Bologan/9789056917241)
- **Other current video courses** (sales pages, not independent reviews):
  - FM Adrian Secheres, *KID Blueprint* (365Chess): 11.5 hours, "full repertoire against 19 different White systems".
  - GM Daniil Yuffa, *KID Attacking Guide* (365Chess): 130 variations.
  - IM Filip Pancevski, *KID: A Lifetime Weapon* (Modern Chess, €99), described as a practical repertoire forged in tournament practice.
  — [365Chess Secheres](https://www.365chess.com/view/shop/kings-indian-defense-blueprint-with-fm-adrian-secheres/), [365Chess Yuffa](https://www.365chess.com/view/shop/kings-indian-defense-attacking-guide-with-gm-daniil-yuffa/), [Modern Chess](https://www.modern-chess.com/course/kings-indian-defense-full-repertoire/99840/)
- Chessable "Short & Sweet" courses are free previews of larger paid courses. A chess.com guide lists a KID Short & Sweet among them, but its author and lines could not be confirmed. — [chess.com blog guide](https://www.chess.com/blog/TheUnidentifiedWolf/comprehensive-guide-to-chessables-free-short-and-sweet-opening-courses)

### Inferences
- **For a 1200-2000 online blitz player**, the best primary reference is Jones (complete, current, KID-vs-everything, Sicilian-compatible thanks to the ...d5 rule). Use it as a **menu**, not a memorization list: take his main choices to move ~12 and skip the sub-variations. Blohberger is the best 2025/26 alternative if the user likes the flexible ...Na6 idea. Kornev fits a player who also plays the Pirc (this user does not).
- The repeated "low-theory" ingredients across sources form a coherent system:
  - ...e5 vs Nf3/Be2;
  - ...c5 vs f3/Bg5/f4;
  - ...a5 + ...Na6 vs h3/d5;
  - ...Nbd7 + ...e5 + ...c6 vs g3/Colle/KIA/Botvinnik;
  - ...d5 vs early Nc3 without c4;
  - ...c5 (or ...d5 + ...c5) vs London/Torre.
- Older sources (Vigorito 2010-11, Bologan 2009, Bojkov 2014, Kornev 2016-17) are still referenced, but their specific evaluations predate modern NNUE engines. Watson's "slightly better for White" verdicts on h3 lines and on the 6...c5 Sämisch gambit should be treated as *still plausible but unverified* in 2026. For blitz at club level these small edges are practically irrelevant (researcher's judgment).

### Gaps
- **Not found or not confirmed:** a Chessable "Short & Sweet: King's Indian" author and contents; any Sielecki "Keep It Simple"-style KID course for Black; Panczyk & Ilczuk's KID book choices; Golubev's *Understanding the King's Indian* recommendations; Kotronias's specific choices; any KID course explicitly designed for blitz/bullet.
- No YouTube coach summaries were collected in this session.
- No Lichess-explorer popularity data (the API requires authentication as of Dec 2026).
