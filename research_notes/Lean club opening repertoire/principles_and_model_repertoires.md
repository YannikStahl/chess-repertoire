# Lean club opening repertoire: principles and model repertoires (1.e4 / Sicilian / KID, bullet-blitz, 1200-2000)

Research date: 2026-12-16. Many key sources are older (2007-2025); ages are flagged inline. Several Lichess blog pages (Gordima's Naroditsky/Hikaru repertoire posts, Craze's "below 1600" post, lichess.org/opening pages) returned HTTP 403 to the fetcher. Claims drawn from them come from search-result excerpts only and are marked "(snippet)".

---

## 1. Principles: how deep lines should go, when to stop, frequency vs theory, retention, and bullet/blitz specifics

### Takeaway
The best hard data (Chassy & Gobet 2011, 76,562 rated OTB games from 2008) shows that the first player to leave theory does so, on average, at ply 14.3 (about move 7) for Class B (Elo ~1720) and at ply 15.6 (about move 8) for Class A (~1915). Masters (~2290) leave at ply 18 (about move 9). So for a 1200-2000 player, anything memorised past roughly move 8-10 is rarely reached. Coaches and Chessable authors agree on the practical rule: keep the repertoire compact, stop where the position is playable and you know the plan, choose lines where "you can find your way if you forget", and weight lines by how often they really occur, not by theoretical importance. For speed chess, sources agree on systems and recurring structures and on avoiding forcing, sharp main lines, but almost all of that evidence is blogs and anecdote, not data.

### Cited Findings

**Hard data on how deep players at each level actually stay in theory**
- Chassy & Gobet, "Measuring Chess Experts' Single-Use Sequence Knowledge: An Archival Study of Departure from 'Theoretical' Openings", PLoS ONE 6(11): e26692, 2011. Sample: 76,562 games played in 2008 by players rated 1600-2399, from the Fritz 12 database. "Theory" was judged with Fritz 12's opening tree, and the measure is the ply at which the first player departed from it. (Older study, OTB Elo; not online blitz.) — [Brunel full text](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf); [DOI](https://doi.org/10.1371/journal.pone.0026692)
- Mean depth of theory reached, in ply (median in brackets) — [Chassy & Gobet, Table 3](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf):
  - Class B (mean Elo 1721): 14.26 (14)
  - Class A (1915): 15.58 (15)
  - Candidate Masters (2103): 16.71 (16)
  - Masters (2291): 18.01 (18)
  - The standard deviation is about 5.7-7.0 ply in each class, so the spread is wide.
- Regression: theoretical knowledge (ply) = 0.0065 × Elo + 3.0446. It explains 99% of the variance across the four class means. — [Chassy & Gobet](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf)
- On average, 16.76 ply of a 78.73-ply game (21.29% of moves) were "theory" for players rated 1600-2399. — [Chassy & Gobet](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf)
- The player who departs from theory first is more often the weaker player of the pair (53.4% vs 46.6%) and slightly more often Black (50.7%). — [Chassy & Gobet, Table 2](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf)
- Estimated size of a one-move-per-position repertoire for White plus Black (Table 4, Model 1) — [Chassy & Gobet](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf):
  - With 2 opponent replies prepared per node:
    - Class B: 889 own moves (381 White + 508 Black)
    - Class A: 2,297
    - Masters: 3,577
  - With 3 replies per node:
    - Class B: 10,930
    - Class A: 32,800
    - Masters: 98,410, which is the source of the "masters memorise ~100,000 opening moves" estimate.
- The paper cites earlier advice that players should devote 25-50% of training time to the opening repertoire (secondary citation inside the paper). — [Chassy & Gobet](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf)

**Coach and author principles on depth and stopping**
- Christof Sielecki (IM, Chessable author) states his "Keep It Simple" guidelines in Keep It Simple: 1.e4 (New in Chess, 2018; Chessable version March 2018) — [KIS 1.e4 sample/preface PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf):
  - "The chosen lines are simple to learn."
  - "It must be possible to find your way if you forget your lines."
  - "Choose lines that may not be most critical, but uncomfortable for the opponent."
  - His slogan is "Keep It Simple for you, make it difficult for your opponents!"
  - He argues that multi-volume, 1000+ page repertoires suit very strong players, "not so much amateur players", and that "against the main-line defences White does not get an advantage anyway".
- Sielecki's reason for excluding the Open Sicilian: Black has "a very wide range of subvariations… most of them require very precise move-by-move knowledge", and "one inaccurate move leads to severe trouble". By contrast, the Rossolimo positions "are usually more strategic… possible to find them over the board in case you have forgotten", and "you will be OK with common-sense moves". — [KIS 1.e4 PDF, Part II intro](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Sielecki's expansion principle: start with a move order (2.Nf3) that lets you later add an Open Sicilian against just one Black second move. For example, 3.d4 against 2...e6 allows only Taimanov/Kan/Scheveningen, not the Najdorf, Dragon or Sveshnikov. This keeps the repertoire "easily modifiable". — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Junta Ikeda (Feb 2023; the page does not state his title) on frequency vs importance — [Ikeda, "10 Pitfalls… Chessable"](https://juntaikeda.substack.com/p/3-lifetime-repertoires-the-10-pitfalls):
  - Spaced repetition gives rare engine lines the same weight as common ones, which he calls impractical.
  - Prioritise the lines that appear most in practice and in databases, and test openings in real games.
  - "Memorising opening moves doesn't help you find better moves"; understand why each move is played.
  - Many courses are built for GM-level play, which may not suit the opponents a club player actually meets.
- Nate Solon (Zwischenzug, formerly worked at Chessable; May 2023): "make your repertoire as compact as possible", then memorise the key lines. He names "memorizing excessive or irrelevant lines" as the core failure, and suggests testing recall by writing out lines from a blank file. He gives no numeric thresholds. — [Zwischenzug, "Spaced repetition"](https://www.zwischenzug.gg/p/spaced-repetition)
- A Chess.com club-player repertoire guide says club players should aim to reach a good, developed position by roughly move 12-15. (Snippet; not fetched.) — [Chess.com blog, paulchuxin](https://www.chess.com/blog/paulchuxin/crafting-your-ultimate-opening-repertoire-a-guide-for-club-players)
- A low-authority guide suggests 3-5 moves deep for 1000-1400 players, or 8-10 moves with a plan-based focus. Treat these as rough numbers. — [ChessHotel guide](https://www.chesshotel.com/guides/openings/how-deep-should-you-learn-openings)
- IM John Bartholomew (Chessable co-founder) says openings "become appreciably more important" at intermediate club ratings and recommends building "a coherent repertoire". I found no specific Bartholomew line list. — [johnbartholomewchess.com](https://johnbartholomewchess.com/?p=1945); [Wikipedia](https://en.wikipedia.org/wiki/John_Bartholomew_(chess_player))

**Retention and spaced repetition**
- No controlled study or Chessable-published figure for "how many lines a club player retains" turned up. The evidence is anecdotal. Chessable markets MoveTrainer as "science-backed", and users report that covering a lot of ground in MoveTrainer is "difficult and time consuming… without getting way behind in the review prompts". — [Chess.com forum: MoveTrainer vs video](https://www.chess.com/forum/view/chess-openings/learning-with-movetrainer-vs-a-video-series)
- Chassy & Gobet's lower-bound estimate is 889 memorised own-moves for Class B. It is the only quantitative anchor found for what ~1700-rated players actually carry. — [Chassy & Gobet](https://bura.brunel.ac.uk/bitstream/2438/6145/2/Fulltext.pdf)

**Bullet/blitz specifics**
- GM Maxim Dlugy (Chess.com/TigerChess "Best Blitz Openings", last updated Aug 2016, so old):
  - Principles: take "the most efficient route to a better or at least playable position", prefer lines that force the opponent to spend time calculating, use solid flexible systems, and avoid the most heavily analysed main lines.
  - His picks for White: Vienna, London, and the Bb5 Sicilian (Rossolimo/Moscow).
  - His picks for Black: Leningrad Dutch and Alekhine.
  - [Chess.com "Best Blitz Openings"](https://www.chess.com/article/view/best-blitz-openings)
- A bullet guide (World Chess shop blog, Paul Chessini) recommends "one or two systems with clear plans and familiar structures you can play on autopilot". — [World Chess, "How to play bullet chess"](https://shop.worldchess.com/blogs/news/how-to-play-bullet-chess)
- A blitz guide argues that rehearsed theory "gives you confidence for the first eight moves, then leaves you thinking from scratch — with a depleted clock". It advises accepting good-enough structures to keep the clock healthy. (Lower-authority site.) — [ChessHotel, opening principles in blitz](https://www.chesshotel.com/guides/openings/opening-principles-in-blitz)
- A Chess.com blitz/bullet tips blog advises sticking to familiar setups (London, King's Indian Attack) and avoiding sharp theoretical lines unless deeply memorised. (Snippet; the attribution to this specific blog comes from search ranking.) — [Chess.com blog, Woobin_Myong](https://www.chess.com/blog/Woobin_Myong/how-to-thrive-in-blitz-and-bullet-chess)
- A 2370-blitz Chess.com author (Apr 2025; byline ambiguous, "Pawn_to_Glory1" on "GM_TANESKI's Blog") says the goal is to "reach good positions quickly, and save clock time". He prefers understanding plans to memorising and wants openings "natural, not forced". — [Chess.com blog](https://chess.com/blog/GM_TANESKI/opening-prep-for-blitz-how-i-stay-sharp-at-2370)
- Top players run narrow repertoires in blitz and repeat the same lines, unlike in classical (Lichess forum opinion, snippet). Hikaru's Vienna was studied from 1600+ of his blitz games. — [Gordima, Hikaru's Blitz Repertoire 2023](https://lichess.org/@/Gordima/blog/hikarus-blitz-repertoire-2023/uxVFPiEc) (snippet)
- Not unanimous: some blitz advice recommends sharp, sacrificial repertoires as long as you know them. — [Chess.com, "What are the best openings for bullet?"](https://www.chess.com/blog/AFLyeah/what-are-the-best-openings-for-bullet) (snippet)

### Inferences
- Depth rule backed by data: plugging ratings into the Chassy-Gobet regression gives expected depth reached (theory exits):
  - ~10.9 ply at 1200 (about move 5-6)
  - ~12.8 ply at 1500 (about move 6-7)
  - ~14.7 ply at 1800 (about move 7)
  - ~16.0 ply at 2000 (about move 8)

  Ratings below 1600 are extrapolated outside the study's range. Online blitz probably departs even earlier.

  So a club repertoire's own moves should mostly end around moves 8-12, with deeper lines only where the play is forcing (gambits, sharp Dragon/Yugoslav-type lines, poisoned pawns) and a mistake loses at once. This matches the coaches' "stop at a playable position with a known plan" rule.
- Sizing benchmark: about 150 lines, if each runs 8-12 own moves with shared trunks, is probably several hundred to about 1,000 unique own moves. That is close to Chassy & Gobet's lower-bound estimate for Class B (889) and well under Class A (2,297). So ~150 lines is in a realistic range for a 1500-2000 player, provided the lines are pruned by frequency rather than extended deeper.
- Applying Sielecki's and Ikeda's principles to line allocation: give extra depth only where forgetting a move is fatal. In "structure" lines (Rossolimo, Advance French/Caro, Giuoco Pianissimo, KID vs London) a shorter line plus a written plan is worth more than extra moves.

### Gaps
- No published Chessable or academic figure on how many lines club players retain long-term under spaced repetition. No published retention or decay curve for chess openings was found.
- No source gives a numeric "opponent move frequency below X%, stop the line" threshold. Coaches state the idea qualitatively. A common practitioner heuristic is roughly 5-10% of games at the node, but I found no authoritative source for it.
- No data on how deep online blitz/bullet players at 1200-2000 stay in book. Chassy & Gobet is 2008 OTB.

---

## 2. Documented complete or near-complete repertoires by titled players and coaches, and which match "1.e4 / Sicilian / KID"

### Takeaway
The closest public match to the target shape (1.e4 for White; Sicilian plus KID for Black) is GM Daniel Naroditsky's speedrun repertoire as remembered by viewers:
- Black: Accelerated Dragon vs 1.e4, and KID (sometimes Grünfeld) vs 1.d4/2.c4/2.Nf3.
- White: 1.e4 with the Alapin (sometimes the Open Sicilian or Smith-Morra), Scotch Four Knights, Ruy Lopez or Vienna vs 1...e5, and the Fantasy Variation vs the Caro-Kann.

This is only partly documented and comes mostly from forum recollection and video titles. The best-documented low-theory White 1.e4 repertoire is IM Christof Sielecki's Keep It Simple: 1.e4 (2018):
- vs 1...e5: Scotch Four Knights
- vs the Sicilian: Rossolimo/Moscow, plus a delayed Alapin against 2...e6
- vs the Caro-Kann: Two Knights
- vs the French: Exchange French

It deliberately avoids the Open Sicilian, Ruy Lopez and Advance lines. GM Gawain Jones is a professional who plays both the Dragon (classical, 2...d6) and the KID and has published complete repertoires for each.

### Cited Findings

**Daniel Naroditsky (GM; speedrun series 2020-2025)**
- Chess.com forum recollections (March 2023, by "tlay80", hedged "from what I recall") — [Chess.com forum thread](https://www.chess.com/forum/view/chess-openings/fans-of-gm-naroditsky-what-are-the-openings-he-recommends-in-his-opening-speedruns):
  - White: 1.e4; Danish Gambit at low levels, later Scotch Four Knights and Ruy Lopez.
  - vs 1...c5: "Alapin for a while", sometimes the Open Sicilian.
  - vs the Scandinavian: a fianchetto setup.
  - Black vs 1.e4: "mostly the Accelerated Dragon".
  - Black vs 1.d4: KID against 2.Nf3 or 2.c4, with at least one QGD.
- A second poster (March 2023, lower/mid ratings) recalls: White uses the Vienna and Scotch Four Knights; vs 1...c5 the Alapin or Smith-Morra; vs the Caro-Kann the Fantasy Variation; Black uses the Accelerated Dragon vs 1.e4 and the Grünfeld vs 1.d4. — [same thread](https://www.chess.com/forum/view/chess-openings/fans-of-gm-naroditsky-what-are-the-openings-he-recommends-in-his-opening-speedruns)
- Video titles include "Beginner To Master | Chess Speedrun | King's Indian Defense" and "Mastering the King's Indian Defense | Develop Your Instincts | GM Naroditsky's DYI Speedrun" (aggregator listing). — [video listing aggregator](https://www.avitmarine.com/beginner-to-master-chess-speedrun-king-s-indian-defense-grandmaster-naroditsky.html)
- Grünfeld appears in the Sensei Speedrun, and a Grünfeld Fianchetto System episode appears in the "Top Theory Speedrun". He also has a "Learn the London" master class. — [Lichess video: Grünfeld, Sensei Speedrun](https://lichess.org/uk/video/6JsSbmpj7UQ); [Lichess video: Top Theory, Grünfeld Fianchetto](https://lichess.org/pl/video/55gXMP9N5sM); [Lichess video: Learn the London](https://en.lichess.org/video/TSM7CFcJ1L0)
- A community training study exists: "Accelerated Dragon - Daniel Naroditsky". — [Listudy](https://listudy.org/en/studies/r8tyl0-accelerated-dragon-daniel-naroditsky-jm1)
- His game record (chessgames.com) shows the King's Indian as his most common opening family (E94, E67), plus many Sicilians. A 2025 Chess.com game log shows him playing the Alapin and the Canal Attack (3.Bb5+) against the Sicilian. (Snippet.) — [chessgames.com](https://chessgames.com/perl/chessplayer?pid=114502); [Chess.com games](https://www.chess.com/games/daniel-naroditsky)
- Community Lichess studies claim to cover his "ENTIRE main 1.e4 repertoire" and his blitz repertoire. Both returned 403 to the fetcher, so contents are unverified. — [Dsoul20 "Play 1.e4 like GM Daniel Naroditsky"](https://lichess.org/@/Dsoul20/blog/play-1-e4-like-gm-daniel-naroditsky-blitz-repertoire-series-danya-edition/XeRWln3E); [Gordima "Naroditsky's Blitz Repertoire"](https://lichess.org/@/Gordima/blog/naroditskys-blitz-repertoire/O0IqPlQR)
- ChessBase has published memorial pieces ("In memory of Danya"; "Zachary Saine pays tribute to Daniel Naroditsky"), so this content is now archival. — [ChessBase, In memory of Danya](https://en.chessbase.com/newsroom/post/svitlana-s-smart-moves-in-memory-of-danya?page=0); [ChessBase, Saine tribute](https://en.chessbase.com/newsroom/post/zachary-saine-daniel-naroditsky)

**Christof Sielecki, Keep It Simple: 1.e4 (IM; Chessable March 2018, New in Chess book 2018). Exact system choices from the table of contents:**
- vs 1...e5: 2.Nf3 and the Scotch Four Knights (2...Nc6 3.Nc3 Nf6 4.d4). Sidelines covered: Three Knights after 3...other, Philidor (2...d6) and Petroff (2...Nf6). The main line is 4...exd4 5.Nxd4 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.exd5 cxd5 9.0-0 0-0 10.h3. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- vs the Sicilian — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf):
  - 2.Nf3 Nc6 3.Bb5, the Rossolimo. He covers 3...g6 (the most popular reply), 3...e6 (second) and 3...d6.
  - 2.Nf3 d6 3.Bb5+, the Moscow. Against 3...Bd7 White trades on d7 and usually sets up a Maroczy Bind; he also covers 3...Nd7.
  - 2.Nf3 e6 3.c3, a delayed Alapin.
  - A chapter on rare second moves.
  - After 2.Nf3, Black's most popular moves are 2...Nc6, 2...d6 and 2...e6.
- vs the Caro-Kann: 2.Nc3 d5 3.Nf3, the Two Knights, covering 3...Bg4 and 3...Nf6 plus 2.Nc3 sidelines. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- vs the French: Exchange Variation 3.exd5 exd5 4.Nf3, covering 4...Bd6, 4...Nf6 and 4...Bg4/4...Nc6. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Other replies get their own chapters: Pirc (3...g6), Modern (1...g6), Philidor/1...d6 sidelines, Scandinavian (2...Qxd5 3.Nc3 Qd8 / Qa5), Alekhine, and rare first moves. In total the book has 32 chapters and about 360 pages for White alone. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Keep It Simple 1.e4 2.0 ("A Rich and Dynamic Chess Opening Repertoire for White") is a thoroughly revised hardcover (New in Chess/Chessable, late 2023, listed at 632 pages). The specific line changes from 2018 could not be verified, and the "Rich and Dynamic" subtitle suggests a more ambitious selection. — [The Nile](https://www.thenile.co.nz/books/christof-sielecki/keep-it-simple-1e4-edition-20/9789083328447); [Barnes & Noble](https://www.barnesandnoble.com/w/keep-it-simple-1e4-20-christof-sielecki-christof-sielecki/1144292469)

**GM Gawain Jones (Dragon plus KID professional)**
- Author of The Dragon, two volumes (Quality Chess Grandmaster Repertoire, 2015), described as the Black repertoire he played against world-class opposition. — [Simon & Schuster, The Dragon](https://www.simonandschuster.ca/books/Dragon/Gawain-Jones/Grandmaster-Repertoire/9781784830090)
- Also author of King's Indian 1 and 2 (Quality Chess), book versions of his Chessable KID course, with Volume 2 completing "a complete repertoire for Black". — [Simon & Schuster, King's Indian 2](https://www.simonandschuster.ca/books/Kings-Indian-2/Gawain-Jones/Grandmaster-Repertoire/9781784831752)
- These are GM-level, theory-heavy works, not lean club repertoires.

**Other Accelerated or Hyper-Accelerated Dragon and KID sources (no combined lean course found)**
- IM Robert Ris's ChessBase "Hyper-Accelerated Dragon" (1.e4 c5 2.Nf3 g6) is a complete Black repertoire. — [ChessBase](https://en.chessbase.com/post/robert-ris-hyper-accelerated-dragon-vol-1-2)
- Ris also has an "accelerated King's Indian" Fast and Furious course. — [ChessBase](https://en.chessbase.com/post/robert-ris-fast-and-furious-an-accelerated-king-s-indian)
- Nigel Davies, Opening Repertoire: Accelerated Dragon (Everyman/Simon & Schuster listing). — [Simon & Schuster](https://www.simonandschuster.ca/books/Opening-Repertoire-Accelerated-Dragon/Nigel-Davies/Opening-Repertoire/9781836840152)
- GM Matthias Wahls has a second Chessable KID course on the smaller lines. — [matthias-wahls.com](https://matthias-wahls.com/?p=8966)

**IM Levy Rozman (GothamChess)**
- His "GothamChess 1.e4 Repertoire" (Chessable) is described as attacking, "under the radar" lines taken from top players' recent games. — [Chessdom](https://www.chessdom.com/1-e4-by-gotham-chess-free-course/)
- A review column notes that Rozman "freely admits that with perfect play, many lines in his repertoire give no advantage". (Snippet; the PDF file name suggests a John Watson column.) — [chessjournalism.org PDF](https://chessjournalism.org/wp-content/uploads/pwh-dcfh-uploads/forms/11719afa-4b24-4869-a320-699ab7b19942/2024/06/watson-streamers-and-kings-paw-314710808-1719505902.pdf)
- Community studies document his blitz 1.e4, Trompowsky (1.d4 Nf6 2.Bg5), Caro-Kann and French choices. I could not verify their exact contents. — [Dsoul20, Levy 1.e4](https://lichess.org/@/Dsoul20/blog/play-1-e4-like-im-levy-rozman-gothamchess-blitz-repertoire-series-levy-ed/YhMi1mGN); [Dsoul20, Levy Trompowsky](https://lichess.org/@/Dsoul20/blog/play-the-trompowsky-attack-like-im-levy-rozman-blitz-repertoire-series/aNM2iUyf); [Dsoul20, Levy Caro-Kann](https://lichess.org/@/Dsoul20/blog/play-the-caro-kann-like-im-levy-rozman-stars-of-chess-series/uTiAuU8z)

**GM Hikaru Nakamura (blitz, 2023)**
- Gordima's analysis says he played the Modern (1...g6) consistently as Black, and as White 1.e4 with an early Nc3 (Vienna-type). (Snippet; the page returned 403.) — [Gordima 2023](https://lichess.org/@/Gordima/blog/hikarus-blitz-repertoire-2023/uxVFPiEc); [Part II](https://lichess.org/@/Gordima/blog/hikarus-blitz-repertoire-part-ii/Aa0qAic3)

**GM Maxim Dlugy (2016, blitz-specific)**
- White: Vienna, London, Bb5 Sicilian. Black: Leningrad Dutch, Alekhine. — [Chess.com](https://www.chess.com/article/view/best-blitz-openings)

### Inferences
- How the target repertoire compares with the models:
  - Black. "Accelerated Dragon + KID" is the Naroditsky pattern. It is the most coherent ...g6/...Bg7 pairing for a KID player and the closest documented speed-chess precedent.
  - White. A lean 1.e4 repertoire by the KIS standard would use Bb5 lines and/or the Alapin vs the Sicilian, simplifying lines vs the French/Caro (Exchange French, Two Knights Caro) or structure lines (Advance), and a quiet system vs 1...e5 (Scotch Four Knights or Giuoco Pianissimo).
- Coverage gap in the target repertoire: Sielecki's model spends 8 of 32 chapters on 1.e4 replies outside 1...e5/c5/e6/c6 (Pirc, Modern, Scandinavian, Alekhine, rare moves). The target's 50 White lines cover only four defences. A lean repertoire should still hold at least 1-3 short lines each against the Scandinavian, Pirc/Modern and Alekhine. See the frequency figures in section 4 (roughly 10-15% of 1.e4 games in general estimates).

### Gaps
- No primary statement (video description, course, or book) from Naroditsky himself fixing his exact speedrun repertoire was retrievable. The Lichess pages that compile it returned 403, so those details rest on forum memory.
- John Bartholomew, Eric Rosen and ChessNetwork: no sourced list of exact repertoire choices was found in this session. The searches returned nothing attributable to Rosen.
- I did not verify whether Sielecki's KIS 1.e4 2.0 (2023) changed the Sicilian or 1...e5 choices (for example, moving to the Italian or the Open Sicilian).
- No single published lean course combining "Accelerated Dragon + KID" for club or blitz players was found on Chessable or ChessBase.

---

## 3. Specific trade-offs: Dragon vs Accelerated Dragon for a KID player; Alapin vs Open Sicilian; Advance French plus Advance Caro-Kann; Giuoco Pianissimo; KID setup vs London/Trompowsky

### Takeaway
- Accelerated Dragon (2...Nc6/...g6) vs Dragon (2...d6): the Accelerated version allows the Maroczy Bind (5.c4), historically seen as its antidote though playable with active piece play. The Dragon avoids the Bind but invites sharp, forcing Yugoslav-type theory.
- Alapin vs Open Sicilian: the Alapin is consistently described as the theory-light, club-popular way past Sicilian theory, at some cost in development and ambition. Sielecki's Rossolimo/Moscow plus delayed-Alapin hybrid is the best-documented lean alternative.
- Advance French plus Advance Caro-Kann: they share the d4-e5 vs ...e6/...d5 chain and the c-file, but they are "different species" with differing bishop and tempo details.
- Giuoco Pianissimo (c3/d3): widely recommended for club players and scores well among non-professionals, but tends towards early equality.
- KID setup vs London: a KID-structure player meets the London with ...g6/...Bg7/...d6 and must choose between the ...c5 and ...e5 breaks, because the London aims to prevent ...e5/...f5.

### Cited Findings

**Accelerated Dragon vs Dragon**
- The Maroczy Bind (5.c4) is a popular and arguably the most critical White try against the Accelerated Dragon. It "was generally considered to be the antidote for (if not the refutation of)" it, but Black gets chances by playing actively (...Bg7, ...0-0, ...Bd7). — [Wikipedia, Accelerated Dragon](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon) (snippet); [Chess.com AD article](https://www.chess.com/article/view/accelerated-dragon)
- In the Dragon, 2...d6 prevents an early e4-e5, so Black can play ...Nf6 to force Nc3 before White can play c4, avoiding the Maroczy. (Snippet, from the Accelerated Dragon search results.) — [Wikipedia, Accelerated Dragon](https://en.wikipedia.org/wiki/Sicilian_Defence,_Accelerated_Dragon)
- Forum opinion: in the Maroczy, Black's winning chances drop considerably compared with the classical Dragon. (Low authority.) — [Chess.com club forum](https://www.chess.com/clubs/forum/view/hyper-accelerated-dragon-whites-death-by-simplification8)
- Chris Ward's 2026 ChessBase "Monthly Dragon" piece explains how Black meets the Maroczy and stresses that move-order details matter. (Current.) — [ChessBase, Ward](https://en.chessbase.com/post/accelerated-dragon-vs-maroczy-bind-the-monthly-dragon)
- Anti-Sicilian exposure depends on Black's second move. After 2...Nc6, Black must meet 3.Bb5, the Rossolimo, which Sielecki calls "possibly White's main try for an advantage" at professional level; 3...g6 is the most popular reply. After 2...d6, Black must meet 3.Bb5+, the Moscow, used "regularly by almost all elite players". In it, White often trades on d7 and sets up a Maroczy Bind. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)

**Alapin vs Open Sicilian (White, club level)**
- Chess.com calls the Alapin popular at club level and used by GMs, "a well-respected way of bypassing the extensive theory" of other Sicilian lines. Its lesson notes the risk of falling behind in development. — [Chess.com Alapin page](https://www.chess.com/openings/Alapin-Sicilian-Defense); [Chess.com lesson](https://chess.com/lessons/learn-the-sicilian-alapin-variation)
- Wikibooks frames 2.c3 as avoiding "the theory-dense open lines following 2.Nf3". — [Wikibooks 2.c3](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...c5/2._c3)
- Zwischenzug (Nate Solon) argues there is no meaningful mainline vs sideline difference for a club player, and "if you play the Alapin and you love it, don't let anyone tell you to stop". — [Zwischenzug, "Mainlines vs sidelines"](https://zwischenzug.substack.com/p/mainlines-vs-sidelines)
- Sielecki rejects the Open Sicilian for amateurs, citing the move-by-move precision it demands. He uses Bb5 against 2...Nc6/2...d6 and 3.c3 against 2...e6, noting that 2...e6 commits Black and "greatly reduces his choice of lines" compared with a 2.c3 Alapin. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Naroditsky reportedly used the Alapin in speedruns and has 2025 games with the Alapin and the Canal Attack. — [Chess.com forum](https://www.chess.com/forum/view/chess-openings/fans-of-gm-naroditsky-what-are-the-openings-he-recommends-in-his-opening-speedruns); [Chess.com games](https://www.chess.com/games/daniel-naroditsky)

**Advance French plus Advance Caro-Kann as a pair**
- Both produce the d4-e5 vs e6-d5 chain with an open c-file. The same structure also arises from the Sicilian (Alapin) and the Slav. — [ChessBase, Sam Collins, French Advance structure](https://en.chessbase.com/post/sam-collins-the-french-advance-structure-050613/8) (snippet)
- In the Caro-Kann, Black's light-squared bishop is free, unlike in the French. After ...c6-c5 the Caro player is a tempo behind the French version. French Advance plans include ...Nh6/...Nge7-f5 against d4. — [Chess.com Caro-Kann Advance](https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation); [Chess.com blog, French vs Caro Advance](https://www.chess.com/blog/ryanchen100/comparison-french-vs-caro-kann-part-1-advance-french)
- New in Chess excerpt: the two are "in fact different species", though closely related. — [New in Chess PDF 7819](https://www.newinchess.com/media/wysiwyg/product_pdf/7819.pdf) (snippet)
- The Advance is described as White's most challenging and most popular reply to the Caro-Kann on Lichess. Quiet 4.c3 / Botvinnik-Carls-type setups are presented as low-theory options. — [Lichess blog, The Advance Caro-Kann](https://lichess.org/@/njswift/blog/the-advance-caro-kann/XbHlmGz2) (snippet); [Chessbio 4.c3](https://chessbio.com/term/caro-kann:%20advance,%204.c3) (snippet)
- Contrast: Sielecki's KIS deliberately chose Exchange French and Two Knights Caro instead of the Advance in both. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)

**Italian Giuoco Pianissimo (c3/d3)**
- The key feature is d3, played early or after 0-0/Nc3, with a slow build-up and d4 deferred. A typical line is 4...Nf6 5.d3 d6 6.c3 a6 7.a4 Ba7 8.Re1. — [Wikipedia, Giuoco Piano](https://en.wikipedia.org/wiki/Giuoco_Piano); [Wikibooks, Italian Game](https://en.wikibooks.org/wiki/Chess/Italian_Game)
- It is described as easy to study, popular with beginners, and scoring "remarkably well among non-professional players". Chess.com cautions that it leads to equality quickly. — [Chess.com, Giuoco Pianissimo](https://www.chess.com/openings/Giuoco-Piano-Game-Giuoco-Pianissimo-Variation)
- Müller and Souleidis, Winning with the Slow (but Venomous!) Italian (New in Chess) is a complete White Italian repertoire aimed at average club players. The publisher notes the c3/d3 setup is popular at club level and used by many strong GMs. — [Simon & Schuster listing](https://www.simonandschuster.co.uk/books/Winning-with-the-Slow-(but-Venomous!)-Italian/Georgios-Souleidis/9789056916756)

**KID setup vs the London (and Trompowsky)**
- Against ...g6 setups, the London usually develops the bishop to e2 instead of d3. Illustrative line: 1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 0-0 5.Be2 d6 6.h3 c5 7.c3 Qb6 8.Qb3. — [365Chess, London System](https://www.365chess.com/eco/London-System)
- White's London aims to make Black's ...e5/...f5 KID plans impossible (Kamsky's games). — [TheChessWorld, Kamsky vs KID](https://thechessworld.com/articles/openings/kamsky-vs-the-kid-london-system/)
- Black must choose between ...e5 and ...c5. After ...c5, an exchange can open the c-file for queenside play. — [Chess.com blog, London vs KID](https://www.chess.com/blog/attilaturzo/london-system-against-the-kings-indian-defense)
- Video guides exist, for example Hanging Pawns, "London System against the King's Indian setup". — [Lichess video](https://lichess.org/de/video/8riYW7EC1lQ)
- Dlugy recommends the London as a blitz White weapon, which signals that club KID players will meet it often. — [Chess.com](https://www.chess.com/article/view/best-blitz-openings)

### Inferences
- For a KID player, the Accelerated Dragon maximises structural overlap:
  - The Maroczy Bind (white pawns c4/e4 vs ...g6/...d6) closely resembles KID structures where White has c4/e4/d4.
  - The Accelerated Dragon also skips the sharpest forcing Yugoslav-Attack theory that the classical Dragon requires. This last point is background knowledge, not verified in this session.
  - Trade-off: fewer winning chances in the Bind (forum opinion), and the Rossolimo (3.Bb5) must be prepared instead of the Moscow (3.Bb5+).
- For bullet/blitz, an Alapin or Rossolimo-style anti-Sicilian is consistent with every lean-repertoire source. An Open Sicilian is defensible only if the player accepts deeper, forcing preparation against Najdorf/Dragon/Sveshnikov/Taimanov etc. Sielecki's "expand later via 2.Nf3" path is a sensible middle route.
- Advance French plus Advance Caro-Kann is coherent for plans (same chain, same c-file and f5/f-file themes, same d4 defence), but the move-order details differ (bishop placement, tempo), so the lines cannot be fully shared. The Exchange French plus Two Knights Caro pair (Sielecki) is the alternative minimal-memory pairing.
- A KID setup vs the London is viable with a short dedicated sub-tree (...g6/...d6 with a ...c5 or ...e5 plan), not a "pure KID". The London is frequent enough in club online play that it deserves its own allocation within the ~50 KID lines (frequency not verified, see section 4).

### Gaps
- No primary source found on the KID player's best setup vs the Trompowsky (2.Bg5).
- No GM statement found that explicitly compares Dragon vs Accelerated Dragon specifically for KID players. The overlap argument above is an inference.
- No quantitative comparison found of how Advance vs Exchange vs Tarrasch French score for club White players.

---

## 4. Frequency data that should drive line allocation (replies to 1.e4; London frequency; anti-Sicilians)

### Takeaway
Free, rating-banded blitz statistics are not openly fetchable any more: the Lichess opening-explorer API now returns 401 to anonymous requests. Published figures disagree with each other because they mix ratings and time controls:
- General estimate (Wikibooks): 1...c5 ~39%, 1...e5 ~26%, 1...e6 ~12%, 1...c6 ~8%, others ~13%.
- One Lichess blog: below 1600, the Sicilian is only ~12% and the French ~8%, implying 1...e5 dominates at low ratings.
- 1...e5's share on Lichess fell from ~32% (2013) to ~27% (2025).

The rating-banded blitz numbers should be pulled directly from the Lichess explorer with a token.

### Cited Findings
- Wikibooks "estimated next move popularity" after 1.e4 (not Lichess- or blitz-specific): c5 39%, e5 26%, e6 12%, c6 8%, d5 4%, d6 4%, g6 3%, Nf6 2%, Nc6 1%, b6 1%. — [Wikibooks, 1.e4](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4) (snippet)
- A Lichess blog says that below 1600 the Sicilian (1...c5) is seen in only ~12% of games and the French in ~8%. It calls the Caro-Kann Black's best-scoring defence below 1600. (Snippet; the page returned 403.) — [Lichess blog, Craze, best 1.e4 openings below 1600](https://lichess.org/@/Craze/blog/the-best-1e4-openings-for-white-below-1600/KMQqfqWw)
- Another source says the average 1.e4 player faces the Caro-Kann in about 7% of games. (Snippet; source page unclear.) — [Lichess search results](https://lichess.org/opening/Caro-Kann_Defense)
- 1...e5 occurred in about 27% of Lichess games in 2025, down from 32% in 2013, using the Lichess explorer. The page's denominators are unclear. — [Chessiverse, Open Games](https://chessiverse.com/resources/openings/e5)
- Scores by rating (Julian Kern, Chess Engine Lab, Mar 2025, Lichess DB; the exact numbers are only in charts) — [Chess Engine Lab, Kern](https://chessenginelab.substack.com/p/scores-of-openings):
  - At lower ratings, White scores much better against 1...e5 than against other replies.
  - The Sicilian moves from good for Black at low ratings to second-best for White at higher ratings.
  - The Modern (1...g6) "does very well for Black, even at the highest Lichess ratings".
  - Against 1.d4, the QGA gives White more than 56% at lower ratings, and the Grünfeld scores well for Black at 1400-1800.
- Methodological caveat: Lichess explorer rating bands group games by the average rating of both players, which can create statistical illusions. — [Lichess blog, "Why opening statistics are wrong"](https://lichess.org/@/D2D4C2C4/blog/why-opening-statistics-are-wrong/VKNZ1oKw)
- Old baseline (2007, about 1M mixed-database games): 1.e4 ~70%, 1.d4 ~20%, 1.c4 ~5%, 1.Nf3 ~4%. Ranked replies to 1.e4: e5, c5, e6, c6, then Nf6/d5/d6. Replies to 1.d4: Nf6 ≈ d5, then f5, together over 90%. Too old to drive allocation. — [Chess.com, Bill Wall, Chess Opening Frequency](https://www.chess.com/article/view/chess-opening-frequency)
- Sicilian second moves at the higher level, from Sielecki's 2018 survey: after 2.Nf3 the most popular are 2...Nc6, 2...d6, 2...e6, in that order. Against the Rossolimo, 3...g6 is most popular and 3...e6 second. — [KIS 1.e4 PDF](https://www.newinchess.com/media/wysiwyg/product_pdf/9068.pdf)
- Direct test on 2026-12-16: an anonymous request to `explorer.lichess.ovh/lichess?...speeds=blitz&ratings=1600,1800` returned "401 Authorization Required". The project's own backend (`backend/server.js`, near line 27) already notes that anonymous explorer requests get 401 and reads an optional `LICHESS_TOKEN`. — direct test from this session

### Inferences
- Below ~1600, 1...e5 lines (Italian/Pianissimo plus the Two Knights and Fried Liver/Traxler responses, Petroff, Philidor) probably deserve a larger share of White's ~50 lines than a master-level split would suggest. Around 1800-2000, the Sicilian share rises towards the general ~35-40%.
- Applied to the ~50 White lines, the general Wikibooks split suggests roughly:

  | Reply | Lines |
  |---|---|
  | Sicilian | 18-20 |
  | 1...e5 | 13 |
  | French | 6 |
  | Caro-Kann | 4-5 |
  | Scandinavian, Pirc/Modern, Alekhine, other | 5-7 |

  This is an illustrative proportional allocation, not a sourced recommendation. It should then be corrected by the player's own opponents' frequencies in their rating band and time control.
- Within the Sicilian, a Black player's lines should be weighted towards anti-Sicilians (Alapin, Bb5 lines, Smith-Morra, Grand Prix/Closed), since club White players often avoid Open-Sicilian theory. This is supported qualitatively by the Alapin's described club popularity but not by numbers.
- The repertoire tool in this repository can produce authoritative allocation data itself. With a personal `LICHESS_TOKEN`, query `explorer.lichess.ovh/lichess` with `speeds=bullet,blitz` and `ratings=1600,1800,2000` at each repertoire node, and prune lines whose node share falls below a chosen threshold.

### Gaps
- No accessible, rating-banded (1200/1500/1800/2000), blitz- or bullet-only percentages for replies to 1.e4 were found. The explorer needs authentication and the blog pages with such data returned 403.
- No data found on London System frequency against 1...Nf6 at club online level, or on anti-Sicilian frequencies (2.c3, 2.Nc3, 2.d4 Smith-Morra, 3.Bb5) by rating band.
- The "12% Sicilian below 1600" figure conflicts strongly with the general ~39% estimate. The difference is plausibly rating-driven, but the snippet's methodology (time controls, rating grouping) could not be checked.
