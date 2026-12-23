# Argue the text

Argue with an AI about *Macbeth*, *An Inspector Calls*, *Jekyll and Hyde* and the AQA
Worlds and Lives poems. Pick a claim (or write your own, or fight over one quotation), pick a
side, pick one of five opponents, and argue. The report then lists the quotations you could have
used, the best ideas from both sides with quotations to prove them, and how to argue better.

## Run it

```bash
pip install -r requirements.txt
ant auth login   # or set ANTHROPIC_API_KEY; ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
python server.py
```

Then open http://localhost:8000. Each argument uses your API credit. Without a key, the quote bank,
checker and drills still work.

The same `site/` folder also runs as a claude.ai artifact, where it uses the viewer's own Claude account.

## How quotations are kept accurate

* The AI is told never to type a quotation. It cites an id such as `[[macbeth-12]]` and the page puts in the
  checked words. Anything else it puts in quotation marks is checked, and removed if it fails.
* `tools/build.py` refuses to build if any quotation fails.
* *Macbeth* and *Jekyll and Hyde* are matched against the complete text and a second edition. Four poems
  (In a London Drawingroom, Shall earth no more inspire thee, Lines Written in Early Spring, England in 1819)
  are matched against the complete poem.
* *An Inspector Calls* and the other poems are in copyright, so the full text is not here. Each short
  quotation was found word for word on at least three study sites (`sources/crosscheck.json`). That is
  weaker than checking the book. Speaker and act labels for the play were written by hand.
* Editions of *Macbeth* differ slightly in spelling and punctuation, so your school copy may too.

The AI's *arguments* are not checked. It can be wrong about interpretation, and its scores are not real grades.

Quotations from the copyright texts are switched off until the student ticks them off against their own
book on the Quotes page, or chooses "Use them anyway" when setting up.

## Add a quotation

Add a line to a file in `bank/`, then run:

```bash
python tools/build.py
node tests/test_engine.js
python tests/test_server.py
```

A quotation from a copyright text also needs its sources in `sources/crosscheck.json`.
If your book proves one wrong, mark it in the app (Quotes page) and fix the line in `bank/`.
