# Gradewise

A GCSE and A-level progress tracker: coursework, past papers, FSRS flashcards, memorising, a moderated
community and a fact-checked library. How it works and why is in [SPEC.md](SPEC.md).

**It is ready to try on your own computer. It is not ready for other students** until the list at the bottom is done.

## Run it

You need Python 3.12 or newer. From this folder, on macOS or Linux:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export GRADEWISE_DEBUG=1
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

On Windows PowerShell, use `.venv\Scripts\Activate.ps1` and `$env:GRADEWISE_DEBUG = "1"` instead.

Open <http://127.0.0.1:8000>. Leave out `seed_demo` to start empty.

## Demo logins

The password for all of them is `demo-only-password`.

| Username | Shows |
|---|---|
| `demo_student` | Papers, cards and coursework already filled in |
| `demo_friend` | A second student, and the author of the demo decks |
| `demo_moderator` | The moderation queue |
| `demo_reviewer` | The fact-check queue |

Everything named "demo" is placeholder data. The marks and exam dates are made up.

To appoint real moderators and reviewers, run `python manage.py createsuperuser`, open `/admin/` and edit a profile.

## Test it

```bash
python manage.py test
```

## Settings

All come from the environment.

| Name | Use |
|---|---|
| `GRADEWISE_DEBUG` | `1` for development only |
| `GRADEWISE_SECRET_KEY` | A long random string. Required on a real server |
| `GRADEWISE_HOSTS` | Comma-separated domains |
| `GRADEWISE_PROXIES` | How many of your own proxies are in front of the app, usually `1`. Leave unset if none. If this is too low, all visitors share one sign-in limit. If it is too high, visitors can fake their address |
| `GRADEWISE_DB`, `GRADEWISE_UPLOADS`, `GRADEWISE_STATIC_ROOT` | Where data lives |
| `ANTHROPIC_API_KEY` and `GRADEWISE_AI_MODEL` | Both switch on AI feedback. Also run `pip install -r requirements-ai.txt` |

## Before real students use it

**People and law.** This site takes uploads and comments from under-18s. Get proper advice, because this list isn't it.

- An adult who is legally responsible for the site
- Online Safety Act: an illegal-content risk assessment and a children's access and risk assessment
- UK GDPR and the ICO Children's Code: a data protection impact assessment, a privacy notice children can
  understand, and a retention policy. "I am 13 or over" is a tick box, not an age check
- Trained adult moderators who check the queue every day, with a plan for passing on safeguarding concerns
- Reviewers who really know their subject. The site records a fact check, but it can't make one good
- Current JCQ and exam board rules on NEA, checked by a teacher
- For AI feedback: the provider's rules on under-18s, and consent that covers sending work to it

**Technical.**

- Set `GRADEWISE_PROXIES` to match your server, or the sign-in limits won't work properly. The limits slow
  attackers down but don't stop a flood of traffic, which needs your web host's protection. There is no CAPTCHA
- A limit on AI feedback requests and on total upload space. There are none yet
- A way to reset passwords. No email address is collected, so a forgotten password needs an administrator
- HTTPS, a real web server and static file hosting
- Backups that also honour deletion requests
- Malware scanning for PDFs. Files are rebuilt and always downloaded, but not scanned
- PostgreSQL in place of SQLite if many people will use it at once
- Testing with a screen reader and with real students

## Where each feature lives

| # | Feature | Code | Tests | Known gaps |
|---|---|---|---|---|
| 1 | Accounts, subjects, topics, exam dates, demo data | `core/` | `test_core.py` | No password reset. Topics are typed in, not imported from specifications |
| 2 | Coursework | `coursework/` | `test_coursework.py` | "Live NEA" relies on the student labelling it honestly |
| 3 | Past papers | `theory/` | `test_theory_cards.py` | Marks are typed in by hand. Links are checked by domain, not opened |
| 4 | FSRS flashcards | `cards/scheduling.py`, `cards/views.py` | `test_theory_cards.py` | Uses default FSRS settings, not tuned to each student |
| 5 | Memorise | `cards/memorise.py` | `test_theory_cards.py` | Units must match as typed, so other ways of writing a unit count as wrong |
| 6 | Dashboard | `core/progress.py`, `core/views.py` | `test_core.py` | Rating cut-offs are a design choice, not an exam board's |
| 7 | Community | `community/` | `test_community_library.py` | Names and faces in photos are only caught by people |
| 8 | Library | `library/` | `test_community_library.py` | A fact check is only as good as the reviewer |
| 9 | AI feedback | `coursework/ai.py` | `test_coursework.py` | Tested with a stand-in service, never a real one |
