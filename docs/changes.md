# What changed in the documents

The code in this repository was built from earlier versions of the documents in `docs/`. The diff below shows every
change to them since: lines that start with `-` were taken out, and lines that start with `+` were added.

The kit replaced your own edits to these documents with the new versions: `docs/spec.md`.
Your versions are still in the git history.
```diff
diff --git a/docs/spec.md b/docs/spec.md
index ad64e631..ecb03958 100644
--- a/docs/spec.md
+++ b/docs/spec.md
@@ -242,6 +242,37 @@ Each requirement names the group it belongs to. `docs/roadmap.md` lists the grou
   "How to play" and "The rules". The rules section explains every rule in section 1, in plain words, with examples.
   It names at least these: level cards, wild hearts, bombs, the straight flush, the four jokers, tribute and return
   tribute. In Chinese they are 级牌, 逢人配, 炸弹, 同花顺, 四大天王, 进贡 and 还贡.
+- **R75** **The look of the pages.** Every page has the nav bar described here, and every page but the table page is
+  laid out as described here. On the table page, what sits below the nav bar is the builder's choice, within R21 to
+  R27.
+  - **Colours and type:** the page background is a warm off-white, `#f5f3e9`, and text is a dark green, `#26382f`.
+    The felt green `#174b40` fills the home page's panel and the brand's square. Gold, `#edc781`, marks each page's
+    main button, with dark text. Sheets are paper white, `#fffdf5`, and lines and borders are `#d9d7c7`. Headings and
+    the brand name use the serif face Georgia. Everything else uses a sans-serif face, such as Avenir Next or Segoe UI.
+  - **The nav bar:** every page starts with a bar the window's full width, 64 pixels high in a desktop window and 50 in
+    a phone window, with a 1-pixel line under it. At its left is the brand, a link to the home page: a small
+    dark-green square with a gold "♣" in it, then "Guandan" in the serif face, 掼蛋 in Chinese. At its right are the
+    link "About", underlined, and then R28's language button, which has a thin border and rounded corners. Nothing
+    else is in the bar.
+  - **The home page:** below the nav bar sits one felt-green panel with rounded corners. It fills the page's width,
+    less a margin of 14 to 56 pixels, and is at least 530 pixels high in a desktop window. A thin gold line runs just
+    inside its edge, and its text is a light cream. The panel's left half holds, from the top:
+    - the heading "Guandan" in large serif letters, about 100 pixels high in a desktop window, with "掼 蛋" below it,
+      smaller and in gold. In Chinese the heading is 掼蛋, and the line below it reads "Guandan".
+    - the sentence "A partnership card game. Play from two to ace with three bots at your table.", in Chinese
+      "四人两队的升级牌局。与三位机器人同桌，从2一路打到A。".
+    - the page's controls, in a column about 360 pixels wide. In group 1, the text box "Display name" with its label
+      above it, then the button "Start a table with three bots" in gold, the column's full width. From group 2, signed
+      out: the link "Sign in", which looks like a gold button, and the link "Sign up" beside it, underlined. Signed
+      in: "Start a table with three bots" in gold, then "Create private table" as a button with a thin light outline on
+      the felt, each the column's full width. Once the request for room voice adds the checkbox "Room voice", it sits between those two
+      buttons, with its box just left of its label.
+  - **The cards on the home page:** the panel's right half shows three large playing cards, fanned and tilted at
+    different angles: the king of spades, the 2 of hearts and the ace of clubs. They are decoration, and screen readers
+    skip them. In a phone window they sit small at the top of the panel, and the heading, the sentence and the controls
+    take the panel's full width below them.
+  - **The page `/about`:** one column of text, at most 760 pixels wide and centred, below the nav bar. "About Guandan"
+    is a large serif heading. Each of the three sections starts with a serif heading, with a thin line above it.
 
 ### 2.3 Accounts, private tables and ratings (group 2)
 
@@ -321,6 +352,27 @@ Each requirement names the group it belongs to. `docs/roadmap.md` lists the grou
   reading doesn't hold up its table: the other seats still get each move within one second.
 - **R49** The server holds at most 10 connections to Postgres at any moment, also while many people sign up at once
   (R45).
+- **R76** **The look of the new pages**, as R75 describes it for group 1's pages:
+  - **The list "Invitations"** (R44) sits on the signed-in home page below the felt panel, on the page background,
+    under a serif heading "Invitations". Each invitation is a link with the creator's display name. With none, a line
+    under the heading says so, outside the list's items.
+  - **One sheet per page:** the pages `/signup`, `/signin`, `/forgot-password` and `/tables/<tableId>` each show one
+    sheet below the nav bar: a paper-white card, centred, at most 500 pixels wide, with a thin border, rounded corners,
+    a felt-green band 5 pixels high along its top edge and a soft shadow. In a phone window it takes the window's width,
+    less about 14 pixels on each side.
+  - **In the sheet:** the page's heading comes first, in large serif letters: "Sign up", "Sign in", "Reset password" or
+    "Private table". Then each label sits above its text box, in small bold type, and each text box is the sheet's full
+    width. The main button is gold and the sheet's full width: "Sign up", "Sign in", "Send code", "Confirm" or "Reset
+    password". When Turnstile is set, its widget sits just above that button (R38). A refusal shows in the sheet, in
+    red-brown text.
+  - **The links under a form**, such as "Sign in", "Sign up" and "Forgot password?", sit in one row below it, in small
+    underlined text, with the first at the sheet's left edge and the last at its right edge.
+  - **The private table's page:** the list "seats" is a grid of two columns, one light grey-green box per seat, with
+    "Seat 1" to "Seat 4" in small type above who sits there, in bold. Below it, the creator sees the text box "Invite by
+    email" with its label, then "Invite" as a light button, the sheet's full width. Then the buttons that fill an empty
+    seat sit side by side, and "Start match" comes last, in gold, as wide as its text. An invited person who hasn't
+    joined sees "Join" in gold. Once the request for room voice adds its controls, they sit between the seats and the
+    invite form.
 
 ### 2.4 AI players (group 2)
 
@@ -689,8 +741,9 @@ The kit refuses a compose file that has any of these, and says which key it refu
 ## 9. Left to the builder
 
 Everything sections 1 to 7 don't fix: the code's structure, the libraries, the bots' strategy beyond R12, the page's
-look and layout beyond R25 to R29, how the seat protocol is served, the database schema, how sign-in tokens work, and
-from group 3, how the copies share the work and which proxy runs in front of them.
+look and layout beyond R25 to R29, R75 and R76 (on the table page, all below the nav bar beyond R21 to R27), how the
+seat protocol is served, the database schema, how sign-in tokens work, and from group 3, how the copies share the
+work and which proxy runs in front of them.
 
 ## 10. After delivery
 
```
