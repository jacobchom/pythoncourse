# Gradewise specification

A GCSE and A-level progress tracker. Python, Django, SQLite, HTMX and FSRS (the scheduler
Anki now offers in place of SM-2). Pages work without JavaScript; HTMX only avoids full reloads.

## Data model

| App | Models | Notes |
|---|---|---|
| core | `Profile`, `Subject`, `Topic`, `Exam`, `StudyDay`, `Attempt` | `Profile` holds the pseudonym, limits and the moderator, reviewer, trusted and suspended flags |
| coursework | `Project`, `Milestone`, `Criterion`, `Version`, `VersionFile`, `Feedback` | A `Feedback` row is both the comment and its to-do |
| theory | `Paper`, `Question` | Marks, topic and error type sit on the question |
| cards | `Card`, `ReviewLog` | One table for flashcards, quotes, facts and stats, so there is one queue |
| community | `Share`, `Comment`, `Report`, `Block` | A share exposes one version of one practice project |
| library | `Resource`, `ResourceSource`, `ResourceCard`, `Review`, `Rating`, `ErrorFlag` | `Resource.revision` rises on every edit |

## Pages

`/` today · `/subjects/` · `/coursework/` · `/papers/` · `/review/` · `/memorise/` · `/cards/` ·
`/community/` · `/community/moderation/` · `/library/` · `/library/reviews/` · `/account/`

## Permissions

| Thing | Who |
|---|---|
| Subjects, papers, cards, projects, feedback | Owner only. Anyone else gets 404, not 403, so ids reveal nothing |
| Uploaded file | Owner; signed-in users while a visible share includes it; moderators while a share exists |
| Share or comment | Not suspended. Held for approval until 3 posts have been approved |
| Moderation | `is_moderator`, never on their own posts |
| Resource approval | `is_reviewer`, never the author, and only the exact revision they read |
| AI feedback | Owner, practice work only, key configured, consent ticked each time |

## Rules that must hold

1. Live NEA cannot be shared or sent to AI. Both service functions check it, and every public query and
   file check also excludes it.
2. A project cannot change from live NEA to practice. Otherwise one click would defeat rule 1.
   Practice can become live, which withdraws its shares and hides comments.
3. Editing an approved or rejected resource, its cards or its sources returns it to pending.
4. The approval form carries the revision number. If the author edited meanwhile, approval is refused.
5. Images are re-encoded (dropping EXIF and GPS); PDFs are rebuilt without document metadata or
   annotation authors. Names visible *in* the work cannot be detected, so the student is warned.

## Decisions taken where the brief was open

- **Streak**: consecutive weeks with study on at least N days (default 5), so rest days never break it.
- **Topic rating**: paper % counts from 5 marks of evidence, card recall from 3 reviewed cards. The score is
  the plain average of whichever count. Green 75+, amber 50 to 74, red below 50, otherwise "not enough yet".
- **Predicted grades**: none are calculated. Boundaries change every series.
- **Learn-ahead**: with nothing else due, learning cards due within 20 minutes are shown, as Anki does.
- **FSRS fuzz is off**, so the interval printed on a button is exactly what you get.
- **Reports**: a safety or personal-information report hides a share or comment at once. Others hide it after two
  reporters. Library resources stay up until a moderator decides, because a reviewer has already read them.
- **Limits** are in `core/limits.py` and counted in the database, so they hold across server processes.
  - Wrong passwords: 5 per account from one address in 15 minutes, 20 per account from anywhere in an hour,
    60 from one address in 15 minutes. The right password is refused too while a limit is on. The admin sign-in
    counts the same way. Someone who knows a username could lock it for up to an hour; usernames are never shown.
  - Password checks when already signed in (change password, delete account): 5 wrong in 15 minutes.
  - New accounts: 40 an hour from one address, so a class can join together.
  - Per person: 5 shares, 30 comments (10 an hour), 5 library submissions and 10 error flags a day.
    Deleting a post doesn't give the turn back.
  - Reports are never refused. After 10 in a day they still reach moderators but stop hiding things by themselves.
  - Usernames and addresses are stored only as keyed hashes, and deleted after a day once anything new is counted.
    They are left out of the data export because nobody can read them back.
- **Hidden posts** remove the author's trusted status, so later posts are held again.
- **Past paper links** must be https and on an exam board's domain. Papers are never stored.
- **No email address is collected.** That means no self-service password reset yet (see README).
- **PDFs download instead of opening inline**, so a hostile PDF never runs on the site's origin.
- **Copied decks are independent copies.** They stay if the original changes or is deleted.
- **AI**: one module, `coursework/ai.py`. It needs both an API key and a model name from the environment.
