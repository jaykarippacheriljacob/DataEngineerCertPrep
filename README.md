# Data engineer exam prep

Daily study pages for two exams:

- Databricks Certified Data Engineer Associate, planned for 16 January 2027
- Microsoft DP-700, planned for 31 January 2027

## Open the site

Download or clone the repo and open `index.html` in a browser. There is nothing to install. The fonts, the chart and the coding lab load from Google Fonts and cdnjs, so those need an internet connection.

## Turn on GitHub Pages

1. In this repo on GitHub, open Settings, then Pages.
2. Under "Build and deployment", choose "Deploy from a branch".
3. Pick the `main` branch and the `/ (root)` folder, then save.
4. After a minute or two the site is at `https://jaykarippacheriljacob.github.io/DataEngineerCertPrep/`.

## Keep your progress

Progress is stored in the browser you study in. The downloaded copy and the GitHub Pages copy keep separate progress, so pick one and stay with it. Use Export progress on the home page, then commit the file as `Data/Progress.json`. Import progress loads it into another browser.

## What is where

| Path | Contents |
|---|---|
| `index.html` | Home page: progress, streak, badges, score history |
| `ExamMode.html` | Practice exam from every published question |
| `01…` to `17…` | One folder per module, with one folder per day |
| `WeekendTests`, `MockExams` | Saturday tests and Sunday mocks |
| `Data/Syllabus.json` | The dated plan |
| `Data/QuestionBank.json` | Every published question |
| `Data/RunLog.json` | Counts for each run |
| `Tools/PublishDay.py` | Checks a day's content for counts and repeats, then writes its pages |

`Assets/SiteData.js` and `Assets/QuestionBank.js` are copies of the data files that also work when the site is opened from disk. After editing `Data/Syllabus.json` by hand, run `python3 Tools/PublishDay.py --sync`.
