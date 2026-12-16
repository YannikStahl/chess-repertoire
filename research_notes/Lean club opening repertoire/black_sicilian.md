# Black vs 1.e4: a lean Sicilian for a club-level KID player (bullet/blitz)

Scope note: research done 2026-12-16. All SAN sequences in this file, sourced or not, were checked for legality with chess.js 1.4.0, using the project's own `frontend/node_modules`. Most end positions were also given a quick soundness check with the project's bundled **Stockfish 19 lite** (`frontend/public/engine/stockfish.js`): 4 s per position, depth 20–26. Evaluations are in pawns from White's point of view; they are rough checks, not deep analysis. Lines in "Inferences" that are not tied to a source are marked **[unsourced]**: they are standard book moves from memory and should be checked with an engine or explorer before being added to the repertoire. The Lichess opening explorer API (`https://explorer.lichess.ovh/lichess`) returned `401 Authorization Required` without a login, so there are **no club-level popularity statistics** in these notes (see Gaps).

Player context comes from the local file `/home/yannik/projects/chess-repertoire/data/repertoire-black.json`, read on 2026-12-16. The current Sicilian has 50 lines. 37 of them are 2.Nf3 d6 3.d4 Open lines: 36 with 4.Nxd4 and 1 with 4.Qxd4. Of those, 21 are Yugoslav Attack lines (after 7.f3 O-O 8.Qd2), going as deep as 46 plies. The remaining lines are 6 vs 3.Bc4, 4 vs 3.c3 and 3 vs 3.Bb5+. The only White second move covered is 2.Nf3: there is nothing for 2.Nc3, 2.c3, 2.d4 (Morra), 2.f4, 2.b4, 2.b3 or 2.Bc4. So most of the current effort sits in the most forcing system, and the anti-Sicilian gaps are large.

## Q1. Which Sicilian system fits a KID player: Classical Dragon vs Accelerated vs Hyper-Accelerated vs a non-fianchetto alternative (theory load, structures, KID overlap, popularity, speed-chess suitability)?

### Takeaway
The **Accelerated Dragon (2...Nc6 + ...g6)** best fits a fianchetto-minded, low-memorisation blitz player. It drops the Yugoslav Attack as a forcing problem, because Black gets ...d5 in one move against autopilot Be3/f3/Qd2 setups. It also keeps the ...g6/...Bg7 KID-style setup, and a FIDE-master course built on it is rated as suitable for 1200–2000 at about 33 trainable lines. The price is the Maróczy Bind (5.c4) and the Rossolimo (3.Bb5). The **Hyper-Accelerated (2...g6)** dodges the Rossolimo but adds 4.Qxd4 and 3.c3 lines that must be known. The **Classical Dragon** carries the heaviest forcing theory: the Yugoslav, 9.0-0-0 and 9.Bc4. **Kan/Taimanov** are the main non-fianchetto low-theory candidates, but they share little with the KID, and the modern courses on them are long.

### Cited Findings
**Accelerated Dragon (1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6)**
- Black fianchettoes early and leaves out ...d6, so ...d5 can later come in one move. Against the 5.Nc3 Bg7 6.Be3 Nf6 main line, White must play accurately. Lazy setups give Black equality "without much difficulty": 7.Be2?! O-O 8.O-O d5!, 7.f3?! O-O 8.Qd2 d5!, and 7.f3?! O-O 8.Bc4 Qb6! (tactics with ...Nxe4 and ...Qxb2) — [Wikipedia: Accelerated Dragon](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- Against the Accelerated Dragon, the Yugoslav Attack is described as "too slow" — [Chessable blog, A. Kauffman, 28 Jan 2022](https://www.chessable.com/blog/the-accelerated-dragon/)
- After 7.Bc4 O-O 8.Bb3, Black can play 8...d6, transposing to a regular Dragon, or try 8...a5 — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- The Maróczy Bind (5.c4) is "arguably White's most critical try". White gets more space, and Black's breaks are ...b5, ...d5 and ...f5 — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon). Many players consider the Maróczy the hardest line for Black — [ChessBase review of Ris, 13 Dec 2026](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2)
- Against the Maróczy, the Chessable article says Black's problems are "by no means" fully solved, but Black "can get a good game" by pressing on the queenside (...a5, ...Be6, ...Qb6) — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)
- The 2...Nc6 move order allows the Rossolimo (3.Bb5). The Chessable article says it "has been strong against the Accelerated Dragon" but "has not been doing well at top level play" — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)
- *Short & Sweet: Plichta's Accelerated Dragon* (FM Kamil Plichta, Chessable, released 8 Dec 2021) has 33 trainable variations (34 in total) with an average trainable depth of 13.2. Chessable marks it "Suitable for 1200–2000" and "Best for 2000–2200", and users rate it 4.7/5 (203 ratings). It covers the classical main lines with a quick ...d5, the Maróczy with ...Qb6 ideas, and the Alapin, Rossolimo and Closed anti-Sicilians — [Chessable course page](https://www.chessable.com/mt1/short-sweet-accelerated-dragon/course/93507/)

**Hyper-Accelerated Dragon (1.e4 c5 2.Nf3 g6)**
- It avoids the Rossolimo but allows 3.d4 cxd4 4.Qxd4. The Chessable article calls 4.Qxd4 "much better for White according to theory" — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/). Wikibooks gives 4.Qxd4 "!?", noting it hits the h8 rook, and assesses the main line 4...Nf6 5.e5 Nc6 6.Qa4 Nd5 7.Qe4 Ndb4 as ⩲ (only slightly better for White) — [Wikibooks 2...g6](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6). *The two sources disagree on how bad 4.Qxd4 is for Black.*
- 3.c3 (a "deferred Alapin") is described as "also strong", and 3.c4 leads to a Maróczy by transposition — [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6)
- Robert Ris's ChessBase *Hyper-Accelerated Dragon Vol. 1 & 2* was reviewed on 13 Dec 2026 and scored 5/5. The reviewer says it is accessible to "lower-rated players and newcomers to the Dragon" and playable "after a relatively short period of study", and that it "sticks closely to established opening theory" — [ChessBase review](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2)

**Classical Dragon (2...d6 ... 5...g6)**
- The Accelerated move order sidesteps the Yugoslav, "White's most critical test of the Classical Dragon". Some sources still note that several super-GM books and courses meet the Yugoslav head-on — [search summary of the Lichess blog "Know your Dragons"](https://lichess.org/@/TheoLowstein/blog/know-your-dragons/7B7dpoEM). That page returned HTTP 403 when fetched, so the claim could not be checked directly, and the author is a club-level blogger.
- Gawain Jones's Quality Chess *Grandmaster Repertoire: The Dragon* needs **two volumes**. Volume 2 covers the Yugoslav with 9.0-0-0 and the Classical Variation — [New in Chess excerpt PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/4235.pdf). Chris Ward's ChessBase *Sicilian Dragon: The Real Deal!* likewise gives a whole part to 9.0-0-0 (Part 2) and another to 9.Bc4 (Part 3) — [ChessBase shop](https://shop.chessbase.com/en/products/ward_sicilian_dragon_vol2_and_vol3). This shows how much material the Yugoslav alone takes up.

**Non-fianchetto alternatives (Kan / Taimanov)**
- Hellsten's *Play the Sicilian Kan* (Everyman, 2008) is pitched as "relatively theory free in the traditional sense": success comes from understanding development schemes and ideas — [publisher description via Strand Books listing](https://www.strandbooks.com/play-the-sicilian-kan-a-dynamic-and-flexible-repertoire-for-black-9781857445817.html). A Chess Horizons review recommends it "for players of almost any playing strength". The book has ten chapters, one per White system, and the review flags 5.Bd3 as the most critical test of the Kan move order — [Chess Horizons review](http://www.masschess.org/chess_horizons/book_review/book_review_details.aspx?book_uid=25). *This is an older source (2008).*
- Taimanov: Robert Ris's ChessBase bundle (*The Flexible Taimanov Sicilian* plus *A Complete Guide for Black against the Anti-Sicilians*, reviewed 10 Sep 2024) is about 9 h + 7 h of video. The reviewer stresses understanding over memorisation but calls the material deep and engine-checked — [ChessBase review](https://en.chessbase.com/post/robert-ris-a-complete-sicilian-repertoire-a-review). Harikrishna's Chessable *Lifetime Repertoires: Taimanov* is aimed at intermediate-to-master players, with many trainable lines — [Chessable](https://www.chessable.com/mt1/lifetime-repertoires-taimanov-sicilian/course/45749/).

### Inferences
- **KID overlap ranking:** Accelerated and Hyper-Accelerated, then Classical Dragon, then Kan/Taimanov.
  - In the Maróczy, White's c4+e4 against Black's ...g6/...Bg7/...d6 is the KID pawn skeleton with Black's c-pawn swapped for White's d-pawn. Black's slow, manoeuvring plans (...Be6, ...Qa5, ...Rfc8, ...a5/...b5) suit a player used to cramped-but-solid KID positions.
  - Against the Closed and Grand Prix (2.Nc3 + g3 or f4), Black's ...g6/...Bg7/...Nc6/...d6 with ...e5 or ...e6/...Nge7 is a KID/English-type setup.
  - The Classical Yugoslav (Be3/f3/Qd2/O-O-O) is the Dragon's version of the KID Sämisch, but it ends in a sharp opposite-side castling race decided by memorised move orders.
  - Kan/Taimanov positions (...e6/...a6/...Qc7, Hedgehog or Scheveningen structures) share almost nothing with the KID.
- **Speed chess:** The Accelerated Dragon's "...d5 in one go" (Wikipedia lines above) directly punishes the most common club-level autopilot setup (Be3/f3/Qd2). In bullet and blitz, that is worth more than precise main-line knowledge. The Maróczy is slow and positional, so Black rarely loses quickly there; the risk is being slowly squeezed.
- **Reuse of the player's existing work:** 1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.Nc3 Bg7 6.Be3 Nf6 7.Bc4 O-O 8.Bb3 d6 9.f3 Bd7 10.Qd2 Rc8 11.O-O-O reaches **exactly the same position** as the player's current Yugoslav 9.Bc4 line (1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3). chess.js confirms the FENs are identical. The player's existing ...Bd7/...Rc8/...Nxd4/...b5 lines can therefore be kept as the answer to 7.Bc4 if desired. The lighter alternatives are 8...a5 (Wikipedia) or Ris's 9...Qa5 line (Q3).
- **Classical Dragon verdict:** It is viable only if the player accepts maintaining 20+ forcing Yugoslav lines, which is what the current file already does. That conflicts with the stated goal.

### Gaps
- No club-level (1200–2000, bullet/blitz) frequency or score data for 2...d6 vs 2...Nc6 vs 2...g6, or for how often White chooses 5.c4, 3.Bb5, 4.Qxd4 and so on: the Lichess explorer API needs authentication (401). The report writer should not claim popularity figures.
- I found no direct coach statement that addresses KID players picking a Sicilian. The KID-overlap argument is my own structural inference.

## Q2. Which anti-Sicilians must each system meet, and what are low-theory (ideally ...g6/...Bg7) answers?

### Takeaway
Which anti-Sicilians come up depends on Black's second move:
- **2...Nc6**: the Rossolimo (3.Bb5) plus the 3.c3, 3.Nc3 and 3.Bc4 sidelines.
- **2...g6**: no Rossolimo or Moscow, but 3.c3 (deferred Alapin), 3.c4 and 4.Qxd4.
- **2...d6** (current): the Moscow (3.Bb5+).

All three must meet the move-2 lines: 2.Nc3 (Grand Prix or Closed), 2.c3, 2.d4 (Morra), 2.Bc4, 2.b4, 2.b3 and KIA setups. A coherent low-theory answer set is:
- 2.Nc3 → 2...Nc6 with ...g6/...Bg7.
- 2.c3 → 2...Nf6. Morra 2.d4 cxd4 3.c3 → 3...Nf6, which transposes to the same Alapin position.
- Rossolimo → 3...g6.
- Hyper order, 3.c3 → 3...d5 or 3...Bg7.

### Cited Findings
- Ris's Hyper-Accelerated Vol. 2 (anti-Sicilians), structured as follows — [ChessBase review](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2):
  - **Grand Prix:** 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7, then 5.Bc4/5.a4 or 5.Bb5.
  - **Tiviakov Grand Prix:** 2.Nc3 Nc6 3.Bb5, then 4.Bc4 or 4.Nf3.
  - **Closed:** 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6, then 6.Be3, 6.f4 or 6.Nge2.
  - **Delayed Alapin:** 2.Nf3 g6 3.c3 d5, then 4.e5 or 4.exd5.
  - **Sidelines** after 2.Nf3 Nc6: 3.Bc4, 3.h4, 3.d4.
  - The review says nothing on the Smith-Morra.
- Plichta's Accelerated Dragon covers the Alapin, Rossolimo and Closed Sicilian; the course page gives no SAN — [Chessable](https://www.chessable.com/mt1/short-sweet-accelerated-dragon/course/93507/)
- Deferred Alapin with ...g6: 2.Nf3 g6 3.c3 Bg7 4.d4 cxd4 5.cxd4 d5 6.e5 Bg4 7.Bb5+ Nc6 8.Bxc6+ bxc6 (⩲) — [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6)
- Rossolimo with ...g6: typical play is 3...g6 4.O-O Bg7 5.Re1 Nf6, with 6.e5 Nd5 in the theory table. White's general options are Bxc6, or keeping the bishop and building with O-O, Re1, c3, d4, h3 or Nc3 — [Wikibooks Rossolimo page (via search excerpt)](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...Nc6/3._Bb5)
- Smith-Morra: 3...Nf6 4.e5 Nd5 is often called the most practical decline. It transposes to the Alapin, typically after 5.Nf3 and 6.cxd4. 3...d3 (the "Push variation") is the main Morra-specific alternative — [Wikipedia: Smith–Morra Gambit (via search excerpt)](https://en.wikipedia.org/wiki/Smith%E2%80%93Morra_Gambit). A chess.com forum post calls 3...g6 "reliable, especially for accelerated dragon players" — [chess.com forum](https://chess.com/forum/view/chess-openings/how-do-i-counter-the-smith-morra-gambit). *Low-authority source.*
- ChessMood (GM Avetik Grigoryan) has a lesson titled "Anti-Sicilian with 2.Nc3 vs 2...g6", which suggests a ...g6 answer to 2.Nc3 in its repertoire — [ChessMood](https://chessmood.com/course/6-anti-sicilian-with-nc3-part-5). Only the title was seen.
- Ris's Taimanov anti-Sicilian volume, for comparison of non-fianchetto answers: 2.c3 d5 (the reviewer calls this unusual), 2.Nc3 e6, and 3.g3 d5 4.exd5 exd5 — [ChessBase review](https://en.chessbase.com/post/robert-ris-a-complete-sicilian-repertoire-a-review)

### Inferences
Each answer below shows the line, then what it is for. All were legality-checked with chess.js; lines marked [unsourced] are from memory.

**Morra and Alapin as one answer**
- 1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 5.cxd4 d6 6.Nf3 Nc6 gives the same position as 1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.cxd4 d6 6.Nf3 Nc6, and as 1.e4 c5 2.Nf3 Nc6 3.c3 Nf6 4.e5 Nd5 5.d4 cxd4 6.cxd4 d6 (chess.js-verified). One Alapin scheme (2.c3 Nf6) therefore covers the Morra decline and the 3.c3 sideline after 2...Nc6. This is the biggest memorisation saving available.

**2.c3 Nf6 Alapin**
- Two options:
  - *Option A:* 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 **[unsourced]**
  - *Option B, KID-flavoured:* 4.d4 cxd4 5.cxd4 d6 6.Nf3 g6 7.Bc4 Nb6 8.Bb3 Bg7 **[unsourced]**: fianchetto, then pressure on d4/e5 with ...Nc6 and ...Bg4/...dxe5. The engine gives **+0.60 (9.Ng5!)**, against about 0.00 for Option A, so prefer Option A or check Option B further.

**Rossolimo (2...Nc6 3.Bb5)**
- 3...g6 4.Bxc6 dxc6 5.d3 Bg7 6.h3 Nf6 7.Nc3 O-O 8.Be3 b6 **[unsourced]**: Black has the bishop pair; the plan is ...e5 or ...Nd7-f8-e6, a structure a KID player will recognise from ...e5 positions.
- 4.O-O Bg7 5.Re1 Nf6 6.e5 Nd5 7.Nc3 Nc7 **[unsourced beyond 6...Nd5]**
- 5.c3 Nf6 6.e5 Nd5 7.d4 cxd4 8.cxd4 O-O 9.Nc3 Nxc3 10.bxc3 d6 **[unsourced]**: Black breaks the centre with ...d6, and the Bg7 then hits c3.

**2.Nc3 Closed and Grand Prix**
- Closed: 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6 (Ris) and then:
  - 6.Be3 e5 7.Qd2 Nge7 **[unsourced]**
  - 6.f4 e6 7.Nf3 Nge7 8.O-O O-O **[unsourced]**
  - 6.Nge2 e5 **[unsourced]**
  - These are mirror-English or KID structures; the plan is ...Rb8/...b5 on the queenside, or ...f5.
- Grand Prix: 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7 (Ris), then:
  - 5.Bc4 e6 6.O-O Nge7 **[unsourced]**: blunts the Bc4 and prepares ...d5.
  - 5.Bb5 Nd4 **[unsourced]**: removes the bishop pin.
- Tiviakov: 2.Nc3 Nc6 3.Bb5 Nd4 is inferred as Ris's choice, because his sub-lines 4.Bc4 and 4.Nf3 fit it **[inference]**.
- 2.Nc3 Nc6 3.Nf3 g6 4.d4 cxd4 5.Nxd4 Bg7 transposes to the Accelerated Dragon main line.

**Other second moves**
- Wing Gambit: 2.b4 cxb4 3.a3 d5 4.exd5 Qxd5 **[unsourced]**: return-the-pawn centralisation.
- 2.b3 Nc6 3.Bb2 e5 **[unsourced]**: blunts the b2 bishop with a KID-style ...e5/...d6 chain.
- Bowdler: 2.Bc4 e6 **[unsourced]**: blunts the bishop and prepares ...d5. With the 2...Nc6 order, 2.Nf3 Nc6 3.Bc4 e6 is the same idea.
- KIA: 2.Nf3 Nc6 3.d3 g6 4.g3 Bg7 5.Bg2 d6 6.O-O e5 **[unsourced]**: Botvinnik-style set-up, plain development, little theory.

### Gaps
- I could not see Plichta's or Ris's exact Black choices against the Alapin, Rossolimo, Morra, Wing, 2.b3 or 2.Bc4. Only chapter headings and White's moves were visible.
- I found no authoritative (book or GM) source for a ...g6 setup against the *accepted* Smith-Morra. The only support is a forum post, so declining with 3...Nf6 is the better-sourced choice.

## Q3. Concrete main-line sequences (SAN, ~8–14 moves) for the 1–2 most suitable systems, with plans

### Takeaway
**Recommended: the Accelerated Dragon via 2...Nc6 3.d4 cxd4 4.Nxd4 g6.** Hold one scheme against 5.Nc3 (Ris's or Plichta's main line, plus the one-move ...d5 replies to lazy setups) and one against 5.c4: either the Gurgenidze (...Nf6/...d6/...Nxd4/...Be6/...Qa5/...Rfc8) or Plichta's ...Qb6. Add the anti-Sicilian set from Q2. The **backup or alternative is 2...g6 (Ris)**, which needs 4.Qxd4 and 3.c3 knowledge in exchange for no Rossolimo. All lines below are chess.js-legal.

### Cited Findings
**Accelerated Dragon, 5.Nc3 main line**
- **Ris main line, reached via the 2...Nc6 order (same position, chess.js-verified):** 1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.Nc3 Bg7 6.Be3 Nf6 7.Bc4 O-O 8.Bb3 d6 9.f3 Qa5 10.Qd2 Nxd4 11.Bxd4 Be6 12.O-O-O b5. The plan is queenside counterplay: ...b5-b4 and ...Rfc8 against the c3 knight and the white king — [ChessBase review of Ris](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2) (Ris gives it in the 2...g6 order)
- **Transposition to the classical Dragon:** 8.Bb3 d6 9.f3 Bd7 10.Qd2 Nxd4 (⩲) — [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6). 8...a5 is a further option — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- **One-move ...d5 against lazy setups (Black equal):**
  - 6.Be3 Nf6 7.f3 O-O 8.Qd2 d5!
  - 7.Be2 O-O 8.O-O d5!
  - 7.f3 O-O 8.Bc4 Qb6!
  - The plan: hit the centre before White's kingside attack starts — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- **7...Qa5 trap line** (pin on c3, pressure on d4/e4); White should castle: 7.Bc4 Qa5 8.O-O. See Q5 for the traps — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)

**Accelerated Dragon, Maróczy Bind (5.c4)**
- **Plichta's ...Qb6 Maróczy:** 5.c4 Bg7 6.Be3 Qb6 7.Nb3 Qd8 8.Qd2 Nf6 9.f3 O-O 10.Nc3 d6 11.Be2 a5 12.Na4 Be6 13.Bb6 Qb8. The plan is queenside pressure with the a- and b-file battery and ...a5-a4 — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)
- **Gurgenidze Maróczy:** 5.c4 Nf6 6.Nc3 d6 7.Be2 Nxd4 8.Qxd4 Bg7 9.Be3 O-O 10.Qd2 Be6 11.Rc1 Qa5 12.f3 Rfc8. The plan is trading a pair of knights to ease the cramp, then ...Qa5/...Rfc8 and ...a6-b5, or ...Nd7-c5 — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- **Classical Maróczy:** 5.c4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.Be2 d6 9.O-O (⩲) — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon); [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6)
- **Model game for the Maróczy endgame plan:** Paige–Dzindzichashvili, US Open 1993: 5.c4 Nf6 6.Nc3 d6 7.Be2 Nxd4 8.Qxd4 Bg7 9.Bg5 O-O 10.Qe3 Be6 11.O-O Qb6 12.Rab1 Rfc8 13.b3 Qxe3 14.Bxe3 a6. The plan is a queen trade, then ...b5 and a queenside majority or passed pawn — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)

**Hyper-Accelerated (2...g6), lines specific to that move order**
- **4.Qxd4 Nf6, three White tries** — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/); [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6):
  - 5.e5 Nc6 6.Qa4 Nd5 7.Qe4 Nb6 8.Nc3 d5 9.exd6 Bf5 10.Qe2 Qxd6 (Wikibooks prefers 7...Ndb4)
  - 5.Nc3 Nc6 6.Qa4 d6 7.e5 dxe5 8.Nxe5 Bd7 9.Nxd7 Qxd7 10.Be3 Bg7
  - 5.Bb5 a6 6.e5 axb5 7.exf6 Nc6 8.fxe7 Qxe7+ 9.Qe3 b4 10.O-O Qxe3 11.Bxe3
- **3.c3:** 3...d5 (Ris), or 3...Bg7 4.d4 cxd4 5.cxd4 d5 6.e5 Bg4 7.Bb5+ Nc6 8.Bxc6+ bxc6 (⩲, Wikibooks)
- **3.c4** Nc6 4.d4 cxd4 5.Nxd4 Bg7 reaches the Maróczy (Wikibooks). Ris's own Maróczy answer is 4.Nxd4 Bg7 5.c4 Nc6 6.Be3 Qb6!? — [ChessBase review](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2)
- **Accelerated Pterodactyl** (sideline option): 3.d4 Bg7 4.dxc5 Qa5+ 5.c3 Qxc5 6.Na3 Nf6 7.Nb5 b6 — [Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6)

**Taimanov (non-fianchetto comparison)**
- Ris against the fianchetto: 5.Nc3 Qc7 6.g3 a6 7.Bg2 Nf6 8.O-O Nxd4 9.Qxd4 Bc5 10.Bf4 d6 11.Qd2 h6 12.Rad1 e5 13.Be3 Bxe3 — [ChessBase review](https://en.chessbase.com/post/robert-ris-a-complete-sicilian-repertoire-a-review)

### Inferences
- **Engine sanity check** (bundled SF19 lite, 4 s per position, White's point of view, end position of each line):
  - **Accelerated main line and Maróczy:**
    - Ris main line to 12...b5: +0.55
    - 7.f3 O-O 8.Qd2 d5: −0.22
    - 7.Be2 O-O 8.O-O d5: +0.11
    - 7.f3 O-O 8.Bc4 Qb6: −0.12
    - after 8.Bb3: +0.40; engine's top move is 8...Ng4!?, with 8...a5 at +0.44
    - Plichta's Maróczy to 13...Qb8: +0.36
    - Gurgenidze to 12...Rfc8: +0.55
    - Breyer 7...Ng4 8.Qxg4 Nxd4 9.Qd1 Ne6: +0.69 (9...e5: +0.63)
  - **Hyper:**
    - 4.Qxd4 Nf6: +0.24
    - 5.e5 line to 10...Qxd6: +0.16
    - 3.c3 d5 4.exd5 Qxd5 5.d4 Bg7: +0.21
    - 3.c3 d5 4.e5 Bg4: +0.47
  - **Rossolimo:**
    - 4.Bxc6 line: +0.39
    - 5.Re1 line: +0.25
    - 5.c3 line: +0.27
  - **Alapin and Morra:**
    - Alapin Option A (…Nb6/…dxe5/…Bd7): −0.01
    - Alapin Option B (…g6): **+0.60**, with best move Ng5. Option A is the safer choice.
    - Morra 3...Nf6 4.e5 Nd5: +0.15
  - **2.Nc3 lines:**
    - Grand Prix 5.Bc4 e6 6.O-O Nge7: −0.19
    - Grand Prix 5.Bb5 Nd4: −0.10
    - Closed 6.Be3 e5 7.Qd2 Nge7: −0.10
    - Closed 6.f4 e6: −0.27
    - Tiviakov 3.Bb5 Nd4: +0.10
  - **Other second moves:**
    - 2.b4 cxb4 3.a3 d5 4.exd5 Qxd5: −0.33
    - 2.b3 Nc6 3.Bb2 e5: +0.04
    - 2.Bc4 e6: −0.03
    - KIA line: 0.00
  - **Accelerated 5.Nc3 sidelines:**
    - 5.Nxc6 bxc6: +0.13
    - 6.Nb3 Nf6: +0.05
  - **Comparison lines:**
    - Classical Dragon 9.O-O-O d5 line to 13...Be6: +0.58
    - Kan sample with 8...g6: **+0.83**; a weak illustration, do not adopt without checking.
  - Conclusion: every recommended Accelerated Dragon or anti-Sicilian line ends in the normal opening range (about −0.3 to +0.6). None is a blunder.
- **Proposed ~50-line budget for the Accelerated Dragon.** Plichta's sampler does a credible job in 33 lines at average depth 13.2, which supports the budget.
  - **5.Nc3 complex: about 14 lines**
    - 7.Bc4, with either Ris 9...Qa5 or the transposition to the player's existing 8...d6/9...Bd7/...Rc8 lines
    - 7.f3 and 7.Be2, met by ...d5
    - 7.Bc4 Qa5 traps (optional)
    - 6.Nb3, 6.Nde2, 6.Nxc6 and 5.Nxc6, met by ...bxc6 and natural development
  - **Maróczy: about 8 lines**, using one scheme only
  - **Rossolimo: about 6**
  - **2.Nc3 Closed and Grand Prix: about 7**
  - **2.c3, Morra and 3.c3 shared complex: about 6**
  - **Sidelines** (2.b4, 2.b3, 2.Bc4/3.Bc4, KIA, 2.f4, 2.Ne2, 2.g3): **about 8, each 4–6 moves deep**
- **Simple sidelines in the 5.Nc3 complex:**
  - 5.Nxc6 bxc6, then ...Bg7, ...Nf6 and ...d5 **[unsourced idea]**
  - 6.Nb3 Nf6 and 6.Nde2 Nf6, then ...O-O and ...d6/...a5-a4 **[unsourced]**
  - 5.Nc3 Bg7 6.Nxc6 bxc6 **[unsourced]**: Black gets the half-open b-file and pressure on the long diagonal.
- **Classical Dragon, if retained:** the user's file uses 9.O-O-O Bd7. The usual lighter answer is 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 e5 13.Bc5 Be6 **[unsourced, legality-checked]**, a central pawn sacrifice with a forcing but short main line. 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Ne5 12.Kb1 Re8 **[unsourced]** is the "Soltis/Chinese-adjacent" world: deep theory. Neither reduces the theory load much.
- **Kan sample (unsourced, legality-checked):** 1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 a6 5.Bd3 Nf6 6.O-O Qc7 7.Qe2 d6 8.c4 g6. A Hedgehog-like ...g6/...Bg7 set-up is the nearest the Kan gets to a fianchetto.

### Gaps
- I did not see the full move tree of any course (Plichta Lifetime, Grigoryan ChessMood, Ris). The suggested sub-lines beyond the cited moves need engine or explorer confirmation.
- The ChessMood course structure mentions "The super Re8!", "7.Nc6 with f4", "7.Nc6 with Bd4" and "More about 7.f3?!" ([ChessMood](https://chessmood.com/course/sicilian-defence-accelerated-dragon)). I could not reconstruct the actual moves; "7.Nc6" is probably 7.Nxc6.

## Q4. What do books, courses and strong players recommend for this profile?

### Takeaway
For club players, the courses aimed at that level are FM Plichta's Chessable Accelerated Dragon (*Short & Sweet* sampler plus *Lifetime Repertoires*, 2021, labelled 1200–2000) and IM Robert Ris's ChessBase Hyper-Accelerated Dragon (reviewed 13 Dec 2026 as accessible to lower-rated players). GM Avetik Grigoryan (ChessMood) and GM Alex Fier offer Accelerated Dragon video courses at 1800+ or intermediate-plus level. Classical Dragon material (Jones, Ward, Kosintseva) is multi-volume and Yugoslav-heavy. Kan/Taimanov have a 2008 low-theory Kan book (Hellsten) and long modern Taimanov courses.

### Cited Findings
**Accelerated and Hyper-Accelerated Dragon**
- **FM Kamil Plichta, *Short & Sweet: Plichta's Accelerated Dragon*** (Chessable, 8 Dec 2021; 33 trainable lines; 1 h 35 min video; 4.7/5) is a sampler of ***Lifetime Repertoires: Plichta's Accelerated Dragon***, a full repertoire against 1.e4. Its style is "aggressive alternatives to mainstream theory", with ...Qb6 against the Maróczy — [Chessable](https://www.chessable.com/mt1/short-sweet-accelerated-dragon/course/93507/); [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)
- **IM Robert Ris, *Hyper-Accelerated Dragon Vol. 1 & 2*** (ChessBase Fritztrainer):
  - Vol. 1 covers 3.d4, including 4.Qxd4, the 5.Nc3 lines and the Maróczy; Vol. 2 covers the anti-Sicilians.
  - The 13 Dec 2026 review (Lukas Köpl) gives it 5/5, calls it suitable for newcomers and lower-rated players, and notes correspondence-tested novelties in the anti-Sicilians.
  - Source: [ChessBase review](https://en.chessbase.com/post/review-robert-ris-hyper-accelerated-dragon-vol-1-2). A separate ChessBase review says Ris's courses suit beginners and lower-rated club players — [ChessBase review of Ris FritzTrainers](https://en.chessbase.com/post/review-robert-ris-fritztrainers-on-openings-calculation-and-strategic-thinking-part-2)
- **GM Avetik Grigoryan, ChessMood *Sicilian Defense – Accelerated Dragon***: 58 episodes, 3 h 52 m, aimed at 1800–2600 — [ChessMood](https://chessmood.com/course/sicilian-defence-accelerated-dragon)
- **GM Alex Fier, *Accelerated Dragon***: a 9-hour video course for intermediate/advanced players, on 365chess and Modern Chess — [365chess](https://www.365chess.com/view/shop/accelerated-dragon-with-gm-alex-fier/)
- **GMs Martin Lorenzini & Salvador Alonso, *Play the Accelerated Dragon – Maróczy Bind*** (Modern Chess) — [Modern Chess](https://www.modern-chess.com/course/play-the-accelerated-dragon-maroczy-bind/44199/)
- **Carsten Hansen, *Sicilian Accelerated Dragon*** (book) covers the Maróczy. The search result says 2006; publisher and date were not verified — [New in Chess excerpt PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/7618.pdf)
- **Everyman *Starting Out: The Accelerated Dragon*** exists — [Everand listing](https://www.everand.com/book/951184701/Starting-Out-The-Accelerated-Dragon-Fundamental-Coverage-Of-A-Dynamic-Sicilian). Author and date were not verified.

**Classical Dragon**
- **GM Gawain Jones, *Grandmaster Repertoire: The Dragon* 1 & 2** (Quality Chess); the Yugoslav 9.0-0-0 is in Vol. 2 — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/4235.pdf)
- **GM Chris Ward, *Sicilian Dragon: The Real Deal!* Parts 1–3** (ChessBase) — [ChessBase shop](https://shop.chessbase.com/en/products/ward_sicilian_dragon_vol2_and_vol3)
- **GM Nadezhda Kosintseva, *Master the Sicilian Dragon – Yugoslav Attack with Rb8*** — [365chess](https://www.365chess.com/view/shop/master-the-sicilian-dragon-yugoslav-attack-with-rb8-by-gm-nadezhda-kosintseva/)
- **IM Marcin Sieciechowicz, Dragon course** (about 10 h, including 9.g4) — [365chess](https://www.365chess.com/view/shop/sicilian-defense-dragon-variation-with-im-marcin-sieciechowicz/)
- **GM Baadur Jobava & IM Dragos Ceres, *The Dubov Dragon*** (Modern Chess) is marketed as built on "strategic understanding rather than rote memorization" — [Modern Chess](https://www.modern-chess.com/course/the-dubov-dragon/51491/). The search snippet describes it as an alternative to the Yugoslav, but the exact line was not verified.

**Kan and Taimanov**
- **Johan Hellsten, *Play the Sicilian Kan*** (Everyman, 2008) is "relatively theory free"; John Emms's *The Sicilian Kan* (2002) is suggested as a companion — [Chess Horizons review](http://www.masschess.org/chess_horizons/book_review/book_review_details.aspx?book_uid=25); [Strand listing](https://www.strandbooks.com/play-the-sicilian-kan-a-dynamic-and-flexible-repertoire-for-black-9781857445817.html)
- **IM Robert Ris, Taimanov plus anti-Sicilian bundle** (ChessBase, about 16 h, reviewed Sep 2024) — [ChessBase review](https://en.chessbase.com/post/robert-ris-a-complete-sicilian-repertoire-a-review)
- **Chessable Taimanov courses:**
  - Harikrishna, *Lifetime Repertoires: Taimanov*, rated intermediate to master — [Chessable](https://www.chessable.com/mt1/lifetime-repertoires-taimanov-sicilian/course/45749/)
  - Cuenca, *Lifetime Repertoires: Taimanov*, 26 May 2025 — [Chessable](https://www.chessable.com/mt1/lifetime-repertoires-taimanov/course/286775/)
  - A *Short & Sweet: Taimanov & Kan Sicilian* exists, but its content could not be fetched — [Chessable](https://www.chessable.com/short-sweet-taimanov-kan-sicilian/course/426811/)

### Inferences
- The two products explicitly aimed at club level both choose the Accelerated or Hyper-Accelerated Dragon: Plichta (rated 1200–2000) and Ris (described as accessible to lower-rated players). That agrees with the structural argument in Q1.
- Classical Dragon material is consistently split into several volumes or parts by Yugoslav sub-line, which signals a high memorisation cost.
- Plichta's sampler (33 lines, average depth 13.2) is almost exactly the size and depth the user is aiming for, so it is a realistic template to build on.

### Gaps
- One search summary claimed a Chessable "*Lifetime Repertoires: Dragon Sicilian* by Anish Giri". I could **not verify** that this exists, and it is likely a search-summariser error. Do not cite it.
- I did not verify specific YouTube coach repertoire videos: no reliable summaries were obtained. A Lichess-hosted video, "Hyperaccelerated Dragon (2...g6) | Sicilian Defense Theory", exists ([lichess.org/video/m6Od3Yi0dKs](https://lichess.org/hi/video/m6Od3Yi0dKs)), but I did not review its content.
- I did not research what known speed players (for example Naroditsky's speedruns) play against 1.e4; nothing citable.
- I could not confirm whether any Sielecki "Keep It Simple" or other "Lifetime" course covers a Black Sicilian with ...g6. None was found.

## Q5. Traps and early pitfalls that matter in fast time controls

### Takeaway
The Accelerated Dragon gives Black several tactical shots against natural-looking White moves. The 7...Qa5 pin wins material against 8.Qd2?, 8.Nb3?! and 8.f3?!. ...Nxe4 with a ...d5 fork against 8.O-O? only equalises, according to the engine check. Black has one notorious self-trap, 8.Bb3 Na5? 9.e5!. Against the Hyper, 4.Qxd4 hits h8, so Black must answer it with 4...Nf6.

### Cited Findings
**Tactics that win for Black**
- **7.Bc4 O-O 8.O-O? Nxe4!**: if 9.Nxe4 d5 forks bishop and knight. The better try 9.Bxf7+ Rxf7 10.Nxe4 is "much easier to play as Black" — [Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)
- **The 7...Qa5 traps** — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon):
  - 8.Qd2? Nxe4! 9.Nxc6 Qxc3! 10.Qxc3 Bxc3+ 11.bxc3 bxc6 leaves Black "a healthy pawn up".
  - 8.Nb3?! Qb4! 9.Bd3 Nxe4! 10.Bxe4 Bxc3+ 11.bxc3 Qxe4 leaves Black a pawn up.
  - 8.f3?! Qb4! 9.Bb3?! Nxe4! 10.Nxc6 Bxc3+ 11.bxc3 Qxc3+ 12.Ke2 dxc6 leaves Black two pawns up.
- **7.f3 O-O 8.Bc4 Qb6!** sets up tactics with ...Nxe4 and ...Qxb2 — [Wikipedia](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)

**Pitfalls for Black**
- **Hyper move order:** 4.Qxd4 attacks the h8 rook along the long diagonal ([Wikibooks](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._Nf3/2...g6)); the standard answer is 4...Nf6 ([Chessable blog](https://www.chessable.com/blog/the-accelerated-dragon/)).

### Inferences
- **Engine correction to the Chessable "trap":** bundled SF19 lite rates 8.O-O as about +0.02, with 8...Nxe4 as its best reply. After 9.Nxe4 d5 it is −0.02 (best 10.Nxc6), and after 9.Bxf7+ Rxf7 10.Nxe4 it is 0.00. So **8.O-O? Nxe4 is an equalising tactic, not a material-winning trap**. It frees Black's game, but "trap" overstates it. The 7...Qa5 traps check out as real gains: 8.Nb3?! line −1.41; 8.Qd2? line −0.66; 8.f3?! line −0.40 (fewer than the "two pawns" suggest, because White has some compensation).
- **Black self-trap, from memory but engine-confirmed:** 1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.Nc3 Bg7 6.Be3 Nf6 7.Bc4 O-O 8.Bb3 Na5? 9.e5! puts White at +1.71. Then 9...Ne8?? 10.Bxf7+! (+5.46) Kxf7 11.Ne6! dxe6 12.Qxd8 wins the queen; 10...Rxf7 11.Ne6 is similar. Rule of thumb: in the Bc4/Bb3 lines, do not play ...Na5 before ...d6. Sound alternatives are 8...d6, 8...a5 and 8...Ng4!? (the engine's top choice).
- **Hyper blunder, engine-confirmed:** 1.e4 c5 2.Nf3 g6 3.d4 cxd4 4.Qxd4 Nc6?? 5.Qxh8 is +7.65 for White. 4...Nf6 (+0.24) is the move. Any 4th move that leaves h8 hanging loses material, and in bullet this is the main thing to drill.
- **Maróczy:** the risk is not tactical but a slow squeeze. A rule of thumb for fast games is to trade one pair of knights (...Nxd4) early, which is the Gurgenidze idea, to relieve the cramp.
- **Classical Dragon, for comparison:** the Yugoslav ...d5 and ...Rxc3 sacrifice lines are knowledge-dependent. Forgetting one move in a 20-move forcing line in bullet can lose immediately, which is a structural disadvantage of keeping the current file.

### Gaps
- I found no sourced list of traps for the Rossolimo-with-...g6, Closed or Grand Prix lines, or for the Morra decline.
- The 8...Na5? trap and the 4...Nc6?? blunder in the Hyper are standard knowledge and the local engine confirms them, but I did not find them in a fetched web source.
