# Lean, low-memorization White repertoire after 1.e4: vs the Sicilian (1...c5) and vs 1...e5 (club online blitz/bullet, 1200-2000)

Method notes for the report writer:
- **Sources:** web sources are cited inline. The most detailed primary source I could read was the New in Chess excerpt of Sielecki's *Keep It Simple: 1.e4* (2018). Its table of contents and Sicilian introduction were extracted from the PDF.
- **How the lines were checked:** I built every concrete line below in SAN from standard theory. Each one was checked for legality with chess.js 1.4.0, the copy in the project's `frontend/node_modules`. Each end position was then evaluated with the project's own engine, Stockfish 19 lite WASM (`frontend/public/engine`), at about 2M nodes (depth 19-28).
- **Reading the evals:** "SF +0.30" means +0.30 pawns from White's point of view at the end of the line. These are quick sanity checks, not deep analysis. They confirm the line ends in a healthy position and contains no blunders. In fact the checks caught three mistakes in my first drafts, which are documented as pitfalls below.
- **User's current repertoire:** I read it from `data/repertoire-white.json`.
  - Vs 1...e5: Italian with 3...Bc5 4.c3 Nf6 5.d3. 3...Nf6 4.d3. 3...Be7 4.O-O. Lines vs 3...d6 and 3...g6. Petroff 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3.
  - Vs 1...c5: only 2.Nf3, with 2...d6 3.c3 Nf6, plus stubs vs 2...Nc6 and 2...e6.
- **Club-level frequencies:** I could not retrieve them. The Lichess opening explorer API returned HTTP 401 to anonymous requests (it now needs a token; the project's `backend/server.js` notes the same thing). lichess.org/opening pages returned 403 to the fetch tool. See the Gaps sections.

---

## Q1. Vs the Sicilian: which anti-theory system? (Alapin 2.c3, Rossolimo/Moscow 2.Nf3+Bb5, Grand Prix/Closed 2.Nc3, Smith-Morra, 2.Nf3+3.c3 hybrids, Open Sicilian)

### Takeaway
For a club blitz/bullet player who wants playable middlegames without memorization, two systems stand out:
1. **The "2.Nf3 hybrid".** Play 3.Bb5 vs 2...Nc6, 3.Bb5+ vs 2...d6, and an Alapin-style 3.c3 vs 2...e6, 2...a6 and 2...g6. This is exactly the anti-Sicilian Sielecki chose for *Keep It Simple: 1.e4*.
2. **The pure Alapin (2.c3).** It gives the fewest move-2 decisions and the strongest overlap with Advance French and Advance Caro-Kann structures. The cost is that 2...d5 and 2...Nf6 require some concrete knowledge.

The Open Sicilian is the most theory-heavy choice and is explicitly rejected by low-theory authors. The Grand Prix, Closed and Morra systems are playable but have specific drawbacks (details below).

### Cited Findings
- **Sielecki's reason for avoiding the Open Sicilian.** In KIS 1.e4 (2018) he writes that "Black has a very wide range of subvariations that you need to prepare for and most of them require very precise move-by-move knowledge… In the Open Sicilian however there are many lines that are almost impossible to figure out over the board. It can easily happen that one inaccurate move leads to severe trouble. This is the reason why the Open Sicilian is not featured." Instead he suggests "an anti-Sicilian repertoire, based on Bb5(+) and a delayed c2-c3 (Alapin), depending on Black's 2nd move choice." — [New in Chess excerpt PDF, KIS 1.e4](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Practical upside of starting with 2.Nf3 (same source).** You can later add an Open Sicilian against one specific Black second move, e.g. 3.d4 vs 2...e6, without learning the Najdorf, Dragon or Sveshnikov. "Most likely you would get a Taimanov, Kan, or Scheveningen. That's far more manageable." — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Rossolimo, per Sielecki:** "very sound principles, including quick development and good pawn structures. The positions are usually more strategic in nature, and it is possible to find them over the board in case you have forgotten what you looked at before the game… none of them require extremely detailed knowledge to avoid trouble. You will be OK with common-sense moves." — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Popularity order after 2.Nf3, per Sielecki:** "Black's most popular moves are 2...Nc6, 2...d6 and 2...e6". 2...e6 is "Black's third most popular move, right after 2...d6 and 2...Nc6". Against the Rossolimo, 3...g6 is "the most popular reply" and 3...e6 the "second most popular". — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Why 3.c3 vs 2...e6:** "Compared to c2-c3 on move 2 Black is committed to an early ...e7-e6… it greatly reduces his choice of lines. This makes it rather easy for White to learn this system." The book also covers 2...a6 3.c3. — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Moscow Variation (3.Bb5+).** Sielecki says it "always had a somewhat lame reputation, but this has changed… now used regularly by almost all elite players, including World Champion Magnus Carlsen". He calls 3...Bd7 "the most solid reply" ("We will trade on d7 and later set up a Maroczy Bind in most cases") and says 3...Nd7 "usually leads to complex middlegames". — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Moscow, per Wikipedia.** Grandmasters sometimes choose it "when they wish to avoid theory". After 3...Bd7, White may play 5.O-O with c3 and d4, or 5.c4 Maroczy-style. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **Rossolimo, per Wikipedia.** It is "a well-respected alternative to 3.d4". White's usual plan is Bxc6, giving Black doubled pawns. The main replies are 3...g6, 3...d6 and 3...e6. Caruana was "perhaps the biggest proponent… at the top level", using it in Games 1, 3 and 5 of the 2018 World Championship. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **The 2.Nf3 hybrid has gaps that Black can exploit.**
  - Black avoids the Rossolimo with 2...d6. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
  - After 2.Nf3 e6 3.c3, Black can transpose to the Alapin with 3...Nf6, or reach a French with 3...d5 4.e5 Nc6 5.d4. Wikipedia says 4...d4 is stronger than 4...Nc6 there. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **Delayed Alapin (2.Nf3 d6 3.c3), the user's current line.** Its most frequent continuation is 3...Nf6 4.Be2, and "4...Nxe4 loses to 5.Qa4+". — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **Alapin, main replies and reputation.**
  - 2...Nf6 is the main line in current practice (3.e5 Nd5). 2...d5 3.exd5 Qxd5 is the other main line.
  - 2...e6 is "Black's most solid reply". White can reach the French Advance with 3.d4 d5 4.e5, a Tarrasch-style French with 4.Nd2, or try for a slight edge with 4.exd5 exd5 5.Be3.
  - 2...d6 3.d4 Nf6 4.dxc5 Nc6 5.cxd6 Nxe4 is a Black gambit; 4...Nxe4?? loses to 5.Qa4+. The quieter path is 3.d4 Nf6 4.Bd3.
  - After 2...e5 3.Nf3 Nc6 4.Bc4, White has a "solid edge".
  - Today the Alapin is "considered one of the most solid and respectable anti-Sicilians". It was championed by Sveshnikov, Rozentalis and Tiviakov, played by Anand, Kasparov, Karpov, Topalov and Kramnik, and used by Carlsen in his 2023 World Cup tiebreak against Praggnanandhaa.
  - — [Wikipedia: Alapin Variation](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
- **Alapin as a club-player tool.** It is "widespread among club-level players who wish to avoid the extensive theory of other Sicilian lines". — [Chess.com Alapin page](https://www.chess.com/openings/Alapin-Sicilian-Defense). A retailer blog says it "scores extremely well at club level" and suits positional players. This is a low-authority source with no data shown. — [USCF Sales blog](https://www.uscfsales.com/blogs/chess-openings/counter-the-sicilian-defense)
- **Colovic's case for the Alapin (Mar 19, 2025).** GM Colovic argues it rewards structural understanding over memorization. The recurring plans are a queenside 3-vs-2 majority, piece trades and endgame conversion. He says "equal" engine positions can still be hard for Black to defend in practice (asserted, not demonstrated). — [Chess.com, Colovic: Tiviakov's Alapin](https://chess.com/blog/gmalexcolovic/tiviakovs-alapin-sicilian-a-practical-choice-for-white)
- **Rossolimo at club level.** A publisher blurb for Bologan's *The Rossolimo for Club Players* calls the Rossolimo "by far the most popular" anti-Sicilian with club players. This is marketing copy. — [Simon & Schuster listing](https://www.simonandschuster.ca/books/The-Rossolimo-for-Club-Players/Victor-Bologan/9789493257276)
- **Closed Sicilian (2.Nc3).** It is White's second most common reply to 1...c5. Main line: 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6, then 6.Be3 (with Qd2) or 6.f4. Early-Nge2 lines are "not very challenging for Black". 2...e5 transposes to a Vienna. The Grand Prix runs 2...Nc6 3.f4. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **Grand Prix as described in general guides.** It is "not for the faint-hearted" and suits tactically sharp players. These are generic guide claims. — search summaries of [chessbio glossary](https://chessbio.com/term/anti-sicilian) and [USCF Sales blog](https://www.uscfsales.com/blogs/chess-openings/counter-the-sicilian-defense) (low authority)
- **2.Nc3 Nc6 3.Bb5 (GM Bryan Smith, 2015).**
  - Like a Rossolimo but with the f-pawn free for f4. Effective against players who know Open Sicilian theory but lack positional understanding.
  - Black avoids it with 2...d6, 2...e6, 2...g6 or 2...a6. After 2...d6, White can choose 3.f4 (an "improved" Grand Prix) or 3.Nge2 and 4.d4.
  - Older article (2015); still a recognized system.
  - — [Chess.com: The Anti-Sicilian Without A Name](https://www.chess.com/article/view/the-anti-sicilian-without-a-name)
- **Smith-Morra Gambit.**
  - The declined lines feed into the Alapin: 1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 is an Alapin position. — [Wikipedia: Alapin Variation](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
  - Soundness is disputed (there is no definitive refutation; forum claims go both ways). Acceptance is anecdotally ~50% at master level and ~75% around 1600. — [Lichess blog, TonyRo](https://lichess.org/@/TonyRo/blog/a-practical-way-to-challenge-the-smith-morra-gambit/tEHkhzmE); [Chess.com forum](https://www.chess.com/forum/view/chess-openings/any-smith-morra-gambit-experts-here-sound?page=2) (anecdotal)
- **Open Sicilian frequency.** About 80% of master games after 1.e4 c5 continue 2.Nf3. 2...d6 is "Black's most common move after 2.Nf3". — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)

### Inferences
- **Comparison table.** My synthesis. Theory load and reply counts come from the cited structure of each system. SF evals come from my engine checks (see Q2).

| System | Black 2nd moves you must handle | Where theory concentrates | Blitz/bullet suitability | Overlap with Advance French/Caro (c3/d4/e5 chains, IQPs) |
|---|---|---|---|---|
| **2.Nf3 hybrid** (Bb5/Bb5+/c3) | 2...Nc6, d6, e6, a6, g6, Nf6, plus rare moves (e5, b6, Qc7) ≈ 7-9 buckets | Shallow. Rossolimo/Moscow are "system" setups. Alapin-type theory appears only via 2...e6 3.c3 Nf6/d5 and 2...Nf6 | Very good. Bxc6 or Bxd7 trades simplify; the same plans recur (d3/h3/Nc3/Be3/Qd2 or O-O/Re1/c3/d4) | Moderate. 2...e6 3.c3 and 2...a6 3.c3 give Advance French/IQP; Moscow 3...Bd7 main line gives an Advance-French chain (SF +0.12) |
| **Alapin 2.c3** | 2...Nf6, d5, e6, d6, g6, Nc6, e5, a6, Qa5, b6 ≈ 8-10, but only 2 (Nf6, d5) are theory-dense | 2...Nf6 3.e5 Nd5 (5...Nc6/e6/d6 lines; ...c4/...g5 tricks) and 2...d5 3.exd5 Qxd5 (Bg4 pins, IQP) | Good. Black has well-known equalizing recipes and Alapin is the anti-Sicilian Black is most likely to have prepared | Best. 2...e6 3.d4 d5 4.e5 is a straight Advance French; IQP positions are like the Caro-Kann Panov |
| Grand Prix / Closed 2.Nc3 | Few concrete lines; Black chooses the structure | Low theory, but Black has easy ...d5 / ...e6 / ...Nge7 antidotes; SF ≈ −0.1 to −0.2 in my checks | Good for attackers in blitz | None (closed or kingside-attack structures) |
| Smith-Morra | Accepted lines need concrete knowledge; declined 3...Nf6/3...d5 go into the Alapin | Moderate-high (gambit lines plus the Alapin anyway) | Fun in bullet; the pawn deficit hurts in longer blitz | Via Alapin transpositions only |
| Open Sicilian | Najdorf, Dragon, Sveshnikov, Taimanov, Kan, Classical, Accelerated Dragon … | Very high (cited Sielecki quote) | Poor for low memorization | None |

- **Fit with the user's current repertoire.** The user already plays 2.Nf3 and 2...d6 3.c3. So the 2.Nf3 hybrid costs the least new work: add 3.Bb5 vs 2...Nc6, keep or replace 3.c3 vs 2...d6 with 3.Bb5+, and play 3.c3 vs 2...e6 and 2...a6. Choosing the pure Alapin would mean discarding the 2.Nf3 tree.
- **If the user adopts the Advance vs both the French and the Caro-Kann,** the pure Alapin gives more structural reuse. Examples: 2...e6 3.d4 d5 4.e5 is literally an Advance French, and the IQP lines after 2...d5 match Caro/Panov-type IQPs. The hybrid still reaches the same Advance French via 2.Nf3 e6 3.c3 Nc6 4.d4 d5 5.e5, but less often.
- **Recommendation:** primary = 2.Nf3 hybrid (Sielecki model); alternative = pure Alapin. Both can be drilled from about 25 lines (see Q2).
- **Grand Prix and Closed** are fine "system" choices for pure attackers. In my engine checks, though, standard Black setups were already equal or slightly better for Black: 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7 5.Bb5 Nd4 6.O-O was SF −0.11, and 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6 6.f4 e6 7.Nf3 Nge7 8.O-O O-O was SF −0.19. They also share no structure with the user's c3 Italian or a possible Advance French.
- **Smith-Morra:** the accepted line 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1 e5 was SF +0.15. So the compensation is real, but you still need the Alapin for the declines.

### Gaps
- **Club-level frequencies and scores.** I could not get Lichess or Chess.com frequencies or score percentages by rating band (1200-2000, blitz/bullet) for Black's 2nd moves or for each anti-Sicilian. The Lichess explorer API requires a token (401); opening pages returned 403. The user's backend has a token-based explorer proxy, but only for the masters database. Querying `explorer.lichess.ovh/lichess?speeds=blitz,bullet&ratings=1600,1800` with the user's token would fill this gap.
- **No verified source for named streamer/GM choices.** I found nothing reliable on Naroditsky's, Gotham's or Shankland's current anti-Sicilian recommendations for club players. One search snippet (an unverified, user-made Lichess blog that returned 403) claims the Alapin is a common blitz weapon of Naroditsky, Bortnyk and Zhigalko.
- **KIS 1.e4 2.0 (Nov 2023).** I could not confirm whether it keeps the 2018 anti-Sicilian choice (publisher page 403; only the top-level TOC is visible).

---

## Q2. Concrete sequences for the two most suitable anti-Sicilian systems (8-14 moves, with plans and pitfalls)

### Takeaway
Below are about 30 lines for the 2.Nf3 hybrid and about 25 for the pure Alapin. All are legality-checked and end in healthy positions per Stockfish 19 lite, roughly −0.1 to +0.8, apart from deliberately included trap lines. Three practical pitfalls the engine flagged:
- With Black's queen on c7, Bc4?? or an unprotected c3 loses material.
- 6.Bd3?! in the Advance French (Milner-Barry-type) is −0.76.
- In the Rossolimo with ...e6/...Nge7-g6, an early ...d5 can drop a pawn because the e6-pawn is pinned against the king by Re1.

### Cited Findings
- **KIS 1.e4 anti-Sicilian structure.** Ch. 9-12: Rossolimo (3...g6, 3...e6, 3...d6 and sidelines). Ch. 13-14: Moscow (3...Bd7, 3...Nd7). Ch. 15: 2...e6 3.c3. Ch. 16: other 2nd moves. 2...a6 3.c3 is also covered. — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **KIS line fragments for 2...e6 3.c3.** "I suggest to take on d5" (4.exd5). The excerpt shows lines with "7.dxc5 Bxc5 8.0-0 Nge7" and IQP play after 4...Qxd5. 4.e5 is mentioned as the alternative. — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Rossolimo 3...g6:** White castles on move 4 while Black's king stays in the centre for a while (in Sielecki's main approach). The 3...e6 idea is ...Nge7 so Black can recapture on c6 with a knight and support ...d5. — [NIC excerpt](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **Moscow after 3...Bd7:** 5.O-O plus c3/d4, or 5.c4 Maroczy. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
- **Alapin 2...d5 3.exd5 Qxd5:** main options are 4.d4 Nc6 (5.dxc5 or 5.Nf3) and 4.d4 Nf6 5.Nf3 (5...e6 or 5...Bg4). 3...Nf6 is a pawn sacrifice of unclear value. — [Wikipedia: Alapin](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
- **Alapin 2...Nf6 3.e5 Nd5:** White's options include 4.d4, 4.Nf3, 4.g3 and 4.Bc4. — [Wikipedia: Alapin](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
- **Tiviakov model:** 1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.Bc4 Nb6 5.Bb3 Nc6 6.Nf3 d5, won as an endgame by queenside-majority play. — [Colovic, Chess.com 2025](https://chess.com/blog/gmalexcolovic/tiviakovs-alapin-sicilian-a-practical-choice-for-white)
- **Traps confirmed by sources:**
  - Alapin 2...d6 3.d4 Nf6 4.dxc5 Nxe4?? 5.Qa4+. — [Wikipedia: Alapin](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
  - Delayed Alapin 2.Nf3 d6 3.c3 Nf6 4.Be2 Nxe4?? 5.Qa4+. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)

### Inferences
All lines below are my own constructions from standard theory. Each is legality-checked with chess.js, and "SF" is the Stockfish 19 lite evaluation from White's view at the end of the line (about 2M nodes). Treat move-order details as "verify in your tool", not gospel.

**System A — 2.Nf3 hybrid (recommended primary; extends the user's existing 2.Nf3 tree)**

*2...Nc6 3.Bb5 (Rossolimo).* Core plan vs ...g6: Bxc6, d3, h3, Nc3, Be3, Qd2, then Bh6 to trade Black's dark bishop. Black's doubled c-pawns fix the structure.
1. 1.e4 c5 2.Nf3 Nc6 3.Bb5 g6 4.Bxc6 dxc6 5.d3 Bg7 6.h3 Nf6 7.Nc3 O-O 8.Be3 b6 9.Qd2 e5 10.Bh6 — SF +0.49. Plan: trade bishops, then Nh2/f4 or Ne2-g3; never let ...Bg4 pin (that is why h3 comes early).
2. … 6...e5 7.Be3 b6 8.Nc3 Qe7 9.Qd2 Nf6 — SF +0.41 (engine's next move: 10.Bh6). Plan: same Bh6 setup; a later a4-a5 can pry at b6.
3. … 6...Nf6 7.Nc3 Nd7 8.Be3 e5 9.Qd2 h6 — SF +0.38 (engine's next move: 10.a4). Plan: ...h6 stops Bh6, so play a4-a5 and Nh2-g4 or O-O with f4 ideas.
4. … 4...bxc6 5.O-O Bg7 6.Re1 Nf6 7.e5 Nd5 8.c4 Nc7 9.d4 cxd4 10.Qxd4 — SF +0.22. Plan: space with e5, Qh4 and Bh6 attack; the d6 hole.
5. 3...e6 4.O-O Nge7 5.Re1 a6 6.Bf1 d5 7.exd5 Nxd5 8.d4 cxd4 9.Nxd4 — SF +0.28. Plan: open centre, lead in development, Re1 pressure on e6.
6. … 7...exd5 8.d4 cxd4 9.Nxd4 — SF +1.46. Pitfall for Black: the e7-knight is pinned on the e-file; 8...Bg4? 9.dxc5 is already SF +3.56.
7. … 5...Ng6 6.c3 Be7 7.d4 cxd4 8.cxd4 O-O 9.Nc3 — SF +0.46. Big centre.
   - **Trap:** 6...a6 7.Bf1 d5? 8.exd5. Now 8...exd5 is illegal, because the e6-pawn is pinned to e8 by Re1. 8...Qxd5 9.d4 gives SF +0.69.
8. 3...d6 4.O-O Bd7 5.Re1 Nf6 6.c3 a6 7.Bf1 Bg4 8.h3 Bh5 9.d3 e6 10.Nbd2 — SF +0.14. Ruy-like slow play: Nf1-g3, d4 later.
9. … 7...e5 8.d4 cxd4 9.cxd4 Bg4 10.d5 — SF +0.74. Space; Black's light bishop is passive.
10. 3...Nf6 4.Nc3 Nd4 5.e5 Nxb5 6.Nxb5 Nd5 7.O-O a6 8.Nc3 Nxc3 9.dxc3 — SF +0.04. Simple development and d3/Bf4 play; equal but easy.
11. 3...Qb6 4.Nc3 e6 5.O-O a6 6.Bxc6 Qxc6 7.d4 cxd4 8.Nxd4 — SF +0.73. Open Sicilian-style lead in development without the theory.
12. 3...Nd4 4.Nxd4 cxd4 5.O-O g6 6.c3 Bg7 7.cxd4 Bxd4 8.Nc3 — SF +0.76. Development lead plus d4 targets.
13. 3...a6 4.Bxc6 dxc6 5.d3 g6 6.h3 Bg7 7.Nc3 Nf6 8.Be3 — SF +0.65. Same scheme as lines 1-3.

*2...d6 3.Bb5+ (Moscow).*

14. 3...Bd7 4.Bxd7+ Qxd7 5.O-O Nc6 6.c3 Nf6 7.Re1 e6 8.d4 cxd4 9.cxd4 d5 10.e5 Ne4 11.Nbd2 — SF +0.12. Advance-French chain (d4/e5): Nf1-g3/e3, kingside space.
    - Alternative: 5.c4 Maroczy, e.g. 5.c4 Nc6 6.Nc3 Nf6 7.d4 cxd4 8.Nxd4 g6 9.f3 Bg7 10.Be3 O-O 11.O-O — SF +0.21, more space but more pieces to handle.
15. … 4...Nxd7 5.O-O Ngf6 6.Qe2 e6 7.c3 Be7 8.d4 cxd4 9.cxd4 — SF +0.34. Centre; Nc3, Bf4/Rd1.
16. 3...Nd7 4.O-O Nf6 5.Re1 a6 6.Bf1 e5 7.c3 Be7 8.d4 — SF +0.65. Ruy-type centre; Black's knight on d7 is clumsy. (The sharper 4.d4 Nf6 5.Nc3 cxd4 6.Qxd4 e5 7.Qd3 h6 8.Be3 Be7 9.O-O-O is SF +0.08 and needs more knowledge.)
17. 3...Nc6 4.O-O Bd7 5.Re1 Nf6 6.c3 a6 7.Bf1 — SF +0.62. Transposes to lines 8-9.

*Keeping the user's 3.c3 vs 2...d6 (Delayed Alapin) as an alternative:*

18. 2...d6 3.c3 Nf6 4.Be2 Nc6 5.d4 cxd4 6.cxd4 Nxe4 7.d5 Qa5+ 8.Nc3 Nxc3 9.bxc3 Ne5 10.Nxe5 dxe5 — SF +0.79. Concrete line worth knowing; the trap is 4...Nxe4?? 5.Qa4+ (SF +3.99). Also 4...g6 5.O-O Bg7 6.Re1 O-O 7.Bf1 is SF −0.06, equal and slow.

*2...e6 3.c3 (Alapin-style; KIS choice).*

19. 3...d5 4.exd5 exd5 5.d4 Nc6 6.Bb5 Bd6 7.dxc5 Bxc5 8.O-O Ne7 9.Nbd2 O-O 10.Nb3 Bb6 — SF +0.32. Play against Black's IQP: Nbd4, Be3, blockade d4. This matches the KIS fragments.
20. … 4...Qxd5 5.d4 Nf6 6.Be3 cxd4 7.cxd4 Nc6 8.Nc3 Qd6 9.Bd3 Be7 10.O-O — SF +0.32. White IQP: active pieces, Rc1, Qe2, d5 or Ne5 ideas.
21. 3...Nf6 4.e5 Nd5 5.d4 cxd4 6.cxd4 d6 7.Bc4 Nc6 8.O-O Be7 9.Qe2 O-O 10.Nc3 Nxc3 11.bxc3 dxe5 12.dxe5 — SF +0.23. e5 wedge, kingside play with Bd3, Qe4, Ng5.
22. 3...Nc6 4.d4 d5 5.e5 Qb6 6.a3 c4 7.Nbd2 Bd7 8.Be2 Na5 9.O-O — SF +0.14. Advance French.
    - **Pitfall:** 6.Bd3?! cxd4 7.cxd4 Bd7 8.O-O Nxd4 9.Nxd4 Qxd4 10.Nc3 is a Milner-Barry-type gambit, SF −0.76. Avoid it unless you know it.
    - 6.Be2 cxd4 7.cxd4 Nh6 8.Nc3 Nf5 9.Na4 Qa5+ 10.Bd2 is about equal (SF −0.20).

*2...a6 3.c3.*

23. 3...d5 4.exd5 Qxd5 5.d4 Nf6 6.Be2 e6 7.O-O Nc6 8.Be3 cxd4 9.cxd4 Be7 10.Nc3 Qd6 — SF +0.34. IQP (White).
24. 3...e6 4.d4 d5 5.e5 Nc6 6.Bd3 cxd4 7.cxd4 Qb6 8.O-O — SF +0.21. Advance French; here ...a6 is a slow tempo, so the d4-pawn sacrifice is fine.

*2...g6 3.c3.*

25. 3...d5 4.exd5 Qxd5 5.d4 Bg7 6.Be2 cxd4 7.cxd4 Nf6 8.Nc3 Qa5 9.O-O O-O — SF +0.09. IQP with tempo on the queen.
26. 3...Bg7 4.d4 cxd4 5.cxd4 d5 6.e5 Nc6 7.Nc3 Bg4 8.Be2 e6 9.Be3 — SF −0.09. Equal, but it is a familiar Advance structure.

*2...Nf6 3.e5 Nd5.*

27. 4.Nc3 Nxc3 5.dxc3 Nc6 6.Bf4 e6 7.Qd2 Qc7 8.O-O-O — SF +0.74. Easy development plus a cramping e5; good in blitz.
28. 4.Nc3 e6 5.Nxd5 exd5 6.d4 Nc6 7.dxc5 Bxc5 8.Qxd5 Qb6 9.Bc4 Bxf2+ 10.Ke2 O-O 11.Rf1 — SF +0.77. Sharp, memorization needed. If you dislike it, use 4.c3 instead (line 29).
29. 4.c3 Nc6 5.d4 cxd4 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3 e6 12.O-O Be7 — SF +0.27. Alapin transposition; plan Qg4 and d5 break.

*Rare 2nd moves.*

30. 2...e5 3.Bc4 Be7 4.c3 Nf6 5.d3 d6 6.O-O O-O 7.Re1 — SF +0.08. Italian-like.
31. 2...b6 3.c3 Bb7 4.Bd3 Nf6 5.Qe2 Nc6 6.O-O — SF +0.17.
32. 2...Qc7 3.c3 Nf6 4.e5 Nd5 5.d4 cxd4 6.cxd4 e6 7.Bd3 d6 8.O-O — SF +0.63.
    - **Pitfalls found by engine:** 7.Bc4?? Qxc4 (SF −6.6). 7.Nc3 Nxc3 8.bxc3 d6 9.Bd3? Qxc3+ (SF −0.57). Rule of thumb: when Black's queen sits on c7 and the c-file is open, check c4 and c3 before every move.

**System B — Pure Alapin 2.c3 (alternative; maximum Advance-French and IQP overlap)**

*2...d5 3.exd5 Qxd5 4.d4.* Core plan: IQP or c3/d4 centre, Be2/Bd3, O-O, Be3, Nc3 with tempo on the queen, h3 vs ...Bg4.

1. 4...Nf6 5.Nf3 e6 6.Bd3 Be7 7.O-O O-O 8.Be3 cxd4 9.cxd4 Nc6 10.Nc3 Qd6 — SF +0.27. IQP: Rc1, Qe2, Ne5, d5 break.
2. 4...Nf6 5.Nf3 Bg4 6.Be2 e6 7.h3 Bh5 8.O-O Nc6 9.Be3 cxd4 10.cxd4 Be7 11.Nc3 Qd6 — SF +0.05. Engine next: Qb3, hitting b7.
3. 4...Nc6 5.Nf3 Bg4 6.Be2 cxd4 7.cxd4 e6 8.h3 Bh5 9.Nc3 Qd6 10.O-O Nf6 — SF +0.21.
4. 4...e6 5.Nf3 Nf6 6.Bd3 Nc6 7.O-O cxd4 8.cxd4 Be7 9.Nc3 Qd6 — SF +0.32.
5. 4...g6 5.Nf3 Bg7 6.Na3 cxd4 7.Nb5 Na6 8.Nbxd4 — SF +0.11.
6. 3...Nf6 4.Bb5+ Bd7 5.Bc4 b5 6.Be2 Nxd5 7.d4 — SF −0.05. Give the pawn back and develop.

*2...Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3.* Core plan: recapture cxd4, Bc4/Bb5, O-O, Nc3, Qe2. The e5 wedge gives kingside chances.

7. 5...Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3 e6 12.O-O Be7 — SF +0.19.
8. 5...e6 6.cxd4 d6 7.Bc4 Nc6 8.O-O Be7 9.Qe2 O-O 10.Nc3 Nxc3 11.bxc3 dxe5 12.dxe5 — SF +0.27.
9. 5...d6 6.Bc4 Nb6 7.Bb3 dxe5 8.Nxe5 e6 9.O-O Nc6 10.Nxc6 bxc6 11.cxd4 — SF +0.16.
10. 5...Nc6 6.Bc4 Nb6 7.Bb3 d5 8.exd6 Qxd6 9.O-O Be6 10.Bxe6 Qxe6 11.Nxd4 Nxd4 12.Qxd4 — SF −0.07. A simplifying alternative to line 7.
11. 4...d6 5.Nf3 Nc6 6.Bc4 Nb6 7.Bb5 dxe5 8.Nxe5 Bd7 9.Nxd7 Qxd7 10.dxc5 Nd5 11.O-O — SF +1.69. Black's 4...d6 without ...cxd4 is a mistake here.
12. **Pitfall in the 4.Nf3 / 5.Bc4 move order:** 2...Nf6 3.e5 Nd5 4.Nf3 Nc6 5.Bc4 Nb6 6.Bb3 c4 7.Bc2 Qc7 8.Qe2 g5 — SF +0.10 (9.h3 Bg7 10.O-O ≈ +0.40). Black's ...c4/...g5 counterattack on e5 is a known practical weapon. The 4.d4 cxd4 5.Nf3 order above sidesteps it.

*2...e6.*

13. 3.d4 d5 4.e5 Nc6 5.Nf3 Qb6 6.a3 c4 7.Nbd2 Bd7 8.Be2 Na5 9.O-O — SF +0.13. This is the Advance French with a3 and b4 ideas.
14. 3.d4 d5 4.exd5 exd5 5.Be3 c4 6.b3 cxb3 7.axb3 Nc6 8.Nf3 — SF +0.04 (Wikipedia's "slight edge" try).

*2...d6.*

15. 3.d4 Nf6 4.Bd3 cxd4 5.cxd4 g6 6.Nc3 Bg7 7.h3 O-O 8.Nf3 Nc6 9.O-O — SF +0.74. Big centre.
16. … 4...Nc6 5.Ne2 g6 6.O-O Bg7 7.h3 O-O 8.Nd2 — SF +0.42.
    - **Trap:** 4.dxc5 Nxe4?? 5.Qa4+ (SF +4.51).

*2...g6.*

17. 3.d4 cxd4 4.cxd4 d5 5.exd5 Nf6 6.Nc3 Nxd5 7.Nf3 Bg7 8.Bc4 Nxc3 9.bxc3 O-O 10.O-O — SF +0.15.
18. … 5.e5 Nc6 6.Nc3 Bg7 7.Bb5 Bg4 8.Nge2 e6 9.O-O — SF +0.61.

*2...Nc6.*

19. 3.d4 cxd4 4.cxd4 d5 5.exd5 Qxd5 6.Nf3 e5 7.Nc3 Bb4 8.Bd2 Bxc3 9.Bxc3 e4 10.Ne5 Nxe5 11.dxe5 Ne7 — SF +0.29. Bishop pair.
20. 3.d4 d5 4.exd5 Qxd5 5.Nf3 Bg4 6.Be2 cxd4 7.cxd4 e6 8.h3 Bh5 9.Nc3 Qd6 10.O-O Nf6 — SF +0.19.

*Rare moves.*

21. 2...e5 3.Nf3 Nc6 4.Bc4 Be7 5.d3 Nf6 6.O-O d6 7.Nbd2 O-O 8.a4 — SF +0.04. Italian-c3/d3 structure, the same as the user's 1...e5 repertoire.
22. 2...Qa5 3.Nf3 Nf6 4.Bd3 Nc6 5.O-O d6 6.Na3 g6 7.Nc4 Qc7 8.Re1 — SF −0.07.
23. 2...b6 3.d4 cxd4 4.cxd4 Bb7 5.Nc3 e6 6.Nf3 Bb4 7.Bd3 Nf6 8.Qe2 — SF +1.17.
24. 2...a6 3.d4 cxd4 4.cxd4 d5 5.exd5 Nf6 6.Nc3 Nxd5 7.Nf3 e6 8.Bd3 Be7 9.O-O O-O — SF +0.48.
25. Morra-declined transposition: 1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 5.cxd4 d6 6.Nf3 Nc6 7.Bc4 Nb6 8.Bb5 — SF +0.07.

**Reference (not recommended for low memorization):** Najdorf English Attack, 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5 7.Nb3 Be6 8.f3 Be7 9.Qd2 O-O 10.O-O-O — SF +0.43. It is just one of dozens of Open Sicilian branches you would have to know.

### Gaps
- **Not verified against a database or course:** none of these exact sequences were checked against a Chessable/ChessBase course's move-by-move recommendations or against Lichess club-level popularity. The KIS excerpt gives only chapter headings and fragments.
- **Engine evals are fast and shallow:** about 2M nodes with the lite WASM build. Lines with small edges (±0.2) should be read as "equal/playable", not as proven advantages.
- **No data on which Black replies are most common for 1200-2000 blitz on Lichess or Chess.com** (see Q1 Gaps). I could not measure the relative weight of 2...Nf6 vs 2...d5 in the Alapin, or of 3...g6/e6/d6 in the Rossolimo, at club level.

---

## Q3. Vs 1...e5: Italian Pianissimo (c3/d3) vs c3+d4, Scotch, Ruy d3, Vienna/Bishop's; plus sidelines

### Takeaway
Keep the user's existing **Italian with c3/d3 (Giuoco Pianissimo)** and 4.d3 vs the Two Knights. It is the mainstream modern treatment, avoids the forcing 4.c3/5.d4 Bb4+ and Møller theory, sidesteps Fried Liver and Traxler entirely, and reuses one maneuvering plan: a4, Re1, h3, Nbd2-f1-g3, Ba2, and d4 only when prepared.

The sidelines worth preparing are:
- the Petroff: switch 5.d4 for the simpler 5.Nc3 Nimzowitsch Attack in blitz;
- the Philidor: 3.d4 with Nc3/Bc4/long castling;
- the Latvian, Elephant and Damiano gambits: take the pawn or punish via Qh5+/Qe2 tricks;
- 3...Nd4: do not grab e5.

Scotch, Vienna and Bishop's Opening are viable but offer no clear advantage over a repertoire the user already plays.

### Cited Findings
- **Giuoco Piano history.** The modern plan is "playing 4.d3 or 5.d3, intending to play d4 only after adequate preparation". c3+d3 lines became "a new dominant variation" from the 1980s and "have continued to see frequent high-level play"; 5.d3 "became more common than the traditional 5.d4". — [Wikipedia: Giuoco Piano](https://en.wikipedia.org/wiki/Giuoco_Piano)
- **c3+d4 main line:** 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Bd2 Bxd2+ 8.Nbxd2 d5 9.exd5 Nxd5 10.Qb3 Nce7 11.O-O O-O 12.Rfe1 c6. White has more freedom, but the IQP can be weak. 7.Nc3 is the Møller pawn sacrifice (9.d5 Bf6 10.Re1 Ne7 11.Rxe4 d6 12.Bg5 …), which is concrete theory. Greco's trap: 8...Nxc3 9.bxc3 Bxc3?! 10.Qb3 Bxa1? 11.Bxf7+. — [Wikipedia: Giuoco Piano](https://en.wikipedia.org/wiki/Giuoco_Piano)
- **Two Knights:**
  - 4.d3 is "a more positional continuation", "often transposing to the Giuoco Pianissimo".
  - After 4.Ng5 d5 5.exd5, White "practically wins a pawn by force", but after 5...Na5 (6.Bb5+ c6 7.dxc6 bxc6) Black gets compensation.
  - 5...Nxd5 "is considered too risky… although it has not been definitively refuted".
  - The Traxler 4...Bc5 "leads to wild complications".
  - — [Wikipedia: Two Knights Defense](https://en.wikipedia.org/wiki/Two_Knights_Defense)
- **Petroff:**
  - 3.Nxe5 and 3.d4 are the main tries. 3.Nc3 can transpose to the Four Knights.
  - Main line 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3, reached in thousands of top-level games.
  - 5.Nc3 Nxc3 6.dxc3 Be7 7.Be3 (Nimzowitsch Attack) gives quick development and queenside castling.
  - The Petroff "has a drawish reputation".
  - Trap: 3...Nxe4? 4.Qe2, where 4...Nf6?? 5.Nc6+ wins the queen. The best defence, 4...Qe7 5.Qxe4 d6 6.d4 dxe5 7.dxe5 Nc6 8.Nc3 Qxe5 9.Qxe5+ Nxe5 10.Nb5, still leaves White a moderate advantage.
  - — [Wikipedia: Petrov's Defence](https://en.wikipedia.org/wiki/Petrov%27s_Defence)
- **Sielecki's own low-theory 1...e5 choice in KIS 1.e4 (2018)** was not the Italian. It was 2.Nf3 Nc6 3.Nc3, the Three Knights and Scotch Four Knights (3...Nf6 4.d4 exd4 5.Nxd4, with the main line 5...Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.exd5 cxd5 9.O-O O-O 10.h3), plus separate chapters on the Philidor and Petroff. — [NIC excerpt TOC](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf). Whether the 2023 "2.0" edition changed this is unconfirmed (see Gaps).
- **Vienna (2.Nc3).** Club-oriented guides call it low theory ("not a lot of theory"; the typical club player is "on their own from move 3 or 4"). The Vienna Gambit (3.f4) branch "requires lots of memorization". The Bishop's Opening (2.Bc4) is flexible and transposes to the Vienna, Italian and other systems. These are low-authority blogs. — search summaries of [Chessiverse Vienna guide](https://chessiverse.com/blog/vienna-opening-guide-for-club-players), [Chessklub](https://chessklub.com/?p=25405), [Wikibooks: Bishop's Opening](https://en.wikibooks.org/wiki/Chess/Bishop%27s_Opening)

### Inferences
**Comparison (my synthesis):**
- **Italian c3/d3 (current).** Lowest forcing theory. One maneuvering plan covers 3...Bc5, 3...Nf6 (via 4.d3), 3...Be7, 3...d6 and others. The Two Knights "danger zone" (Fried Liver, Traxler, Max Lange) only exists if White plays 4.Ng5 or 4.d4, so 4.d3 removes it.
  - Downside: slow, and Black equalizes easily (SF +0.05 to +0.30 in all my lines).
  - In bullet, the "same setup every game" benefit dominates.
- **Italian c3+d4.** More forcing (5...exd4 6.cxd4 Bb4+, plus the 7.Nc3 Møller complex) and IQP play. It needs real memorization, so it is not recommended for a low-theory goal (main-line check: SF +0.25).
- **Scotch / Scotch Four Knights.** Open, forcing, but the theory is compact. It is Sielecki's 2018 KIS choice. Switching would mean discarding the existing Italian work and gives no structural overlap with c3/d4 Alapin systems.
- **Ruy Lopez with d3.** You still have to handle the Berlin, Schliemann, Open, Marshall avoidance and so on. More theory than the Italian; no reason to switch.
- **Vienna / Bishop's.** Low theory, but you face 2...Nf6 ideas (...d5) and a different structure. Viable as a surprise weapon only.

**Concrete Italian lines (legality-checked; SF from White's view, about 2M nodes):**

1. 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 O-O 8.Re1 Ba7 9.h3 h6 10.Nbd2 Re8 11.Nf1 — SF +0.13.
   - Plan: Ng3, Be3 to trade the a7-bishop, then d4 when ready. Ba2 if ...Na5. Keep h3 vs ...Bg4/...Ng4.
2. … 5...O-O 6.O-O d5 7.exd5 Nxd5 8.a4 a5 9.Re1 h6 10.Nbd2 — SF +0.32. The engine's next moves show e5 becoming a target (10...Nb6 11.Nxe5).
3. … 5...a6 6.O-O d6 7.a4 Ba7 8.h3 O-O 9.Re1 h6 10.Nbd2 — SF +0.16.
4. 4...d6 5.d3 Nf6 6.O-O O-O 7.Re1 a6 8.a4 Ba7 9.h3 h6 10.Nbd2 — SF +0.09.
5. 4...Qe7 5.d4 Bb6 6.O-O Nf6 7.Re1 d6 8.h3 O-O 9.Na3 — SF +0.68. Vs ...Qe7 the immediate d4 is good.
6. 4...Bb6 5.d3 Nf6 6.O-O d6 7.Re1 O-O 8.Nbd2 Ne7 9.Nf1 — SF +0.08.
7. Two Knights: 3...Nf6 4.d3 Be7 5.O-O O-O 6.Re1 d6 7.a4 Na5 8.Ba2 c5 9.c3 — SF +0.10.
8. … 4...h6 5.O-O d6 6.c3 g6 7.Re1 Bg7 8.Nbd2 O-O 9.h3 — SF +0.05.
9. … 4...d5?! 5.exd5 Nxd5 6.O-O Be7 7.Re1 O-O 8.Nxe5 Nxe5 9.Rxe5 — SF +0.95. The e5-pawn falls.
   - 4...Bc5 5.c3 transposes to lines 1-3.
10. Hungarian 3...Be7 4.d3 Nf6 5.O-O O-O 6.Re1 d6 7.c3 Na5 8.Bb5 a6 9.Ba4 b5 10.Bc2 — SF +0.10. Ruy-like retreat to c2; d4 later.
11. 3...d6 4.c3 Nf6 5.d3 Be7 6.O-O O-O 7.Re1 a6 8.a4 h6 9.Nbd2 — SF +0.24.
12. 3...g6 4.d4 exd4 5.Nxd4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.O-O — SF +0.14. An open position punishes the slow fianchetto.
13. Blackburne Shilling 3...Nd4 4.Nxd4 exd4 5.O-O Bc5 6.c3 d6 7.cxd4 Bxd4 8.Nc3 — SF +0.36.
    - **Trap to avoid:** 4.Nxe5? Qg5 5.Nxf7?? Qxg2 6.Rf1 Qxe4+ 7.Be2 Nf3# (mate verified with chess.js).
14. Two Knights reference, only if the user ever wants 4.Ng5:
    - Traxler 4...Bc5 5.Bxf7+ Ke7 6.Bd5 — SF +0.86.
    - 4...d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4 10.Ne5 — SF −0.18: the compensation the sources mention is real.
    - 5...Nxd5 6.d4 — SF +0.95.
    - Conclusion: 4.d3 keeps it simple.

**Sidelines:**

15. Petroff, recommended blitz line: 2...Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Nc3 Nxc3 6.dxc3 Be7 7.Be3 O-O 8.Qd2 Nd7 9.O-O-O — SF +0.30. Opposite-side castling with a simple attack (h4-h5, g4).
    - The user's current 5.d4 d5 6.Bd3 is the main line, more theory and drawish.
    - **Trap line:** 3...Nxe4? 4.Qe2 Qe7 5.Qxe4 d6 6.d4 dxe5 7.dxe5 Nc6 8.Nc3 Qxe5 9.Qxe5+ Nxe5 10.Nb5 — SF +0.62.
16. Philidor (I): 2...d6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Be7 6.Bf4 O-O 7.Qd2 a6 8.O-O-O — SF +0.78. Long castling plus a pawn storm.
17. Philidor (II): 3...Nf6 4.Nc3 Nbd7 5.Bc4 Be7 6.O-O O-O 7.Re1 c6 8.a4 — SF +0.37. Space; Bc4 eyes f7.
    - **Trap:** 3...Nd7 4.Bc4 Be7? 5.dxe5 Nxe5 6.Nxe5 dxe5 7.Qh5 hits f7 and e5 (SF +2.80).
18. Latvian: 2...f5 3.Nxe5 Qf6 4.d4 d6 5.Nc4 fxe4 6.Nc3 Qg6 7.f3 exf3 8.Qxf3 — SF +1.73.
    - **Rejected draft:** 4.Nc4 fxe4 5.Nc3 Qg6 6.d3 exd3 7.Bxd3 Qxg2 8.Qh5+ Kd8 9.Rg1?? is SF −4.41. My move order was wrong there. Do not use it.
19. Elephant: 2...d5 3.exd5 e4 4.Qe2 Nf6 5.d3 Be7 6.dxe4 O-O 7.Nc3 — SF +2.45.
    - 3...Qxd5 4.Nc3 Qe6 5.Bb5+ c6 6.Ba4 — SF +1.39.
20. Damiano: 2...f6 3.Nxe5 Qe7 4.Nf3 Qxe4+ 5.Be2 Nc6 6.O-O — SF +2.70.
    - **Trap:** 3...fxe5? 4.Qh5+ g6 5.Qxe5+ Qe7 6.Qxh8 (SF +4.44).
    - 4...Ke7 5.Qxe5+ Kf7 6.Bc4+ d5 7.Bxd5+ Kg6 8.h4 (SF +3.00).

**Count:** the above gives roughly 14-15 core lines vs 1...e5 (lines 1-13 and 15-20, with 14 as optional reference). That fits the ~12-15 target.

### Gaps
- **No club-level scores or frequencies (Lichess or Chess.com)** for 1...e5 sidelines (Petroff, Philidor, 3...Nf6 vs 3...Bc5 split) were retrieved; the explorer needs auth.
- **Ruy Lopez d3 setups:** I found no current, sourced theory-load comparison against the Italian for club players. The comparison above is my inference.
- **Weak evidence on 4.d3:** the claim that club players score better with 4.d3 than 4.Ng5 appeared only in an unattributed search summary. I could not verify it, so it is excluded from the findings.
- **Vienna/Bishop's evidence is thin:** the only sources are low-authority blogs; no course-level source was read.

---

## Q4. What books, courses and strong players recommend for low-theory 1.e4

### Takeaway
The best-documented low-theory 1.e4 repertoire, Sielecki's *Keep It Simple: 1.e4* (2018; revised "2.0" Nov 2023), uses:
- vs the Sicilian: 2.Nf3 with Rossolimo/Moscow and a delayed c3, and no Open Sicilian;
- vs 1...e5: 3.Nc3 Three/Scotch Four Knights.

Dedicated Alapin video courses exist on ChessBase (Demchenko) and Chessmood (Gabuzyan). Strong-player opinion favours the Alapin as a solid, practical anti-Sicilian (Colovic/Tiviakov 2025; Carlsen used it in 2023). I could not verify the specific "Lifetime Repertoires Alapin", "Short & Sweet" or "1.e4 Simplified" titles, or exact Naroditsky, Gotham or Shankland recommendations.

### Cited Findings
- **KIS 1.e4 (2018).** Table of contents:
  - Part I (Open Games): 2.Nf3 rare lines, Philidor, Petroff, Three Knights 3.Nc3, Scotch Four Knights 4.d4 lines.
  - Part II (Sicilian): Rossolimo (sidelines, 3...g6, 3...e6, 3...d6), Moscow (3...Bd7, 3...Nd7), 2...e6 3.c3, other lines.
  - Also covered: Caro-Kann 2.Nc3 Two Knights, French Exchange, etc.
  - — [NIC excerpt PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- **KIS 1.e4 reception.**
  - Goodreads readers describe it as a "very reasonable 1.e4 rep" with a positional approach that doesn't go deep into variations. — [Goodreads](https://www.goodreads.com/book/show/43524380)
  - One forum reader would adopt all of it "with the possible exception of some of his lines against the Sicilian". — [Chess.com forum](https://www.chess.com/forum/view/chess-openings/keep-it-simple-1-e4)
- **KIS 1.e4 2.0 ("A Rich and Dynamic Chess Opening Repertoire for White").**
  - Released 30 Nov 2023, hardcover, 632 pages (listings conflict: one says 500 pp, 2 Nov 2023).
  - Sections: A Open Games, B Sicilian, C French, D Caro-Kann, E Scandinavian, F 1...d6/1...g6, G other.
  - Described as "thoroughly revised and updated"; variations "easy to remember and require little or no maintenance"; aimed at players rated 1500+.
  - — [The Nile listing](https://www.thenile.co.nz/books/christof-sielecki/keep-it-simple-1e4-edition-20/9789083328447); [Perlego TOC](https://www.perlego.com/book/5299125/keep-it-simple-1e4-20-a-rich-and-dynamic-chess-opening-repertoire-for-white-pdf)
  - A bookseller listing quotes GM Matthew Sadler (New In Chess) calling it invaluable for players rated 1800-2300 (secondhand quote). — [Blackwell's listing](https://bookshop.blackwell.co.uk/bookshop/product/Keep-It-Simple-1-E4-Edition-2-0-by-Christof-Sielecki/9789083328447)
- **Alapin courses:**
  - ChessBase *Silence the Sicilian – Win with the Alapin Variation (2.c3)* by Svitlana Demchenko (€39.90), covering 2...d5 and 2...Nf6 in depth. — [ChessBase news](https://en.chessbase.com/post/svitlana-demchenko-silence-the-sicilian-win-with-the-alapin-variation-2-c3)
  - Chessmood Alapin course by GM Hovhannes Gabuzyan (65 episodes, about 1h51m, $100), including how to sidestep the Smith-Morra. — [Chessmood](https://chessmood.com/course/counter-sicilian-alapin)
- **Other anti-Sicilian material:**
  - ChessBase sells Rossolimo/Moscow-based anti-Sicilian video courses (e.g. *A modern approach against the Sicilian Vol. 1: The Rossolimo & Moscow Variations*). — [ChessBase news](https://en.chessbase.com/post/new-a-modern-approach-against-the-sicilian-vol-1-the-rossolimo-variation)
  - Luis Engel, *Uncovering the Anti-Sicilians* (2.Nc3/Grand Prix-style and Alapin), at a GM-level depth. — [ChessBase news](https://en.chessbase.com/newsroom/post/luis-engel-uncovering-the-anti-sicilians?page=0)
  - Colovic's Chessable anti-Sicilians course is written for Black and covers the Morra, Closed, Grand Prix and Alapin. It is useful for seeing what prepared opponents do. — [Colovic blog](https://www.chess.com/blog/alexcolovic/anti-sicilians)
- **Club-oriented Rossolimo book:** Victor Bologan, *The Rossolimo for Club Players* (New in Chess). — [Simon & Schuster listing](https://www.simonandschuster.ca/books/The-Rossolimo-for-Club-Players/Victor-Bologan/9789493257276)
- **Strong-player usage:**
  - Alapin: Sveshnikov, Rozentalis, Tiviakov as specialists; Carlsen (2023 World Cup tiebreak). — [Wikipedia: Alapin](https://en.wikipedia.org/wiki/Sicilian_Defence,_Alapin_Variation)
  - Rossolimo: Caruana (2018 WCh); Moscow used by Carlsen. — [Wikipedia: Sicilian Defence](https://en.wikipedia.org/wiki/Sicilian_Defence)
  - Colovic (GM) recommends the Alapin as "a practical choice for White" via Tiviakov's games (2025). — [Chess.com](https://chess.com/blog/gmalexcolovic/tiviakovs-alapin-sicilian-a-practical-choice-for-white)
- **GothamChess:** a secondhand Lichess blog attributes to Levy Rozman the advice "If you're under 1500, stop playing the Sicilian" (advice for Black, not a White anti-Sicilian recommendation). — [Lichess blog VS99](https://www.lichess.org/@/VS99/blog/why-gothamchess-hates-the-sicilian/t81hJZmc) (unverified, secondhand)

### Inferences
- **Two "authority-backed" packages fit the brief:**
  1. Sielecki-style: 2.Nf3 with Bb5/Bb5+/c3, plus a 1...e5 choice of your own (the user's Italian c3/d3 instead of Sielecki's Scotch Four Knights is a reasonable swap, given the Giuoco Piano sources above).
  2. Alapin specialist: Demchenko, Gabuzyan, Tiviakov-style endgame grinding.
- **Durability:** both are still considered sound in 2025-2026. Colovic in 2025 and Carlsen's 2023 use support the Alapin; Caruana and Carlsen practice supports the Rossolimo/Moscow. Nothing I found suggests either has been "refuted".
- **Older material:** Sielecki's 2018 lines and Bryan Smith's 2015 2.Nc3 Nc6 3.Bb5 article are older but concern structural systems, not forcing theory, so they age well. Still, cross-check move orders against the 2023 2.0 edition if available.

### Gaps
- **Unverified course titles:** I could not confirm the existence or contents of a Chessable "Lifetime Repertoires" Alapin course, "Short & Sweet" 1.e4 anti-Sicilian courses, or "1.e4 Simplified". Searches did not surface them, and Chessable pages were not retrieved.
- **No primary sources for named recommenders:** I found no primary source for the current club-level recommendations of Naroditsky, Shankland or Gotham vs the Sicilian or 1...e5. The Naroditsky blog and Lichess study pages returned 403.
- **KIS 1.e4 2.0 contents:** the exact Section A/B choices are unconfirmed (it may have changed from the Scotch Four Knights to the Italian, or added Open Sicilian lines; unknown).
