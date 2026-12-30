# Le Cheng

[Academic homepage](https://banskyc.site/) · [Conference deadlines](https://banskyc.site/ddl/)

GitHub Pages publishes the root of `main`. Keep `CNAME` and `.nojekyll` in the root.
Edit the biography and profile links in `content.js`. Paperclock lives in `ddl/`
and uses paths relative to that directory.

## Maintaining Paperclock

1. Run `git pull --ff-only` to pick up any automated calendar changes.
2. Update the relevant edition in `ddl/catalog.json`. Include the official source
   and set `checked` to the day of review in China Standard Time. Leave unconfirmed
   dates and submission limits unset. Keep date-only announcements separate from
   deadlines with explicit time zones.
3. For a new series, also register its name, aliases, CCF category and fallback
   edition in `ddl/data.js`.
4. Run `node .github/scripts/test.mjs` with Node 24. Review the diff, commit
   the edited files and push to `main`. Preview locally with
   `python3 -m http.server 8741 --bind 127.0.0.1` and open `/ddl/`.

[Monthly sync](https://github.com/banskyc/banskyc.github.io/actions/workflows/paperclock.yml) runs on the first of the
month at 12:00 AoE, equivalent to 00:00 UTC on the second. It can also run on
demand. It checks CCFDDL, imports newer reviewed editions from the optional public
feed configured through `PAPERCLOCK_SOURCE`, and checks the ACM MM website for a
new call. New fees and submission limits need official confirmation.

The workflow keeps CCFDDL suggestions separate from the reviewed calendar.
The page checks CCFDDL again on load. No visitor login or access token is required.
