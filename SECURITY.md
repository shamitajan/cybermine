# Security policy

## Reporting a vulnerability

**Please do not describe an unpatched vulnerability in a public issue, pull request or discussion.**

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Only the maintainer can see the report.

If that button is missing, private reporting is not switched on for this repository. In that case, open an issue that says only that you have a security report and would like a private way to send it. Leave out every detail of the problem.

A useful report includes:

- the version on the title screen, or the commit
- your browser and operating system
- the steps that show the problem, and what an attacker could gain from it

## What is in scope

CYBERMINE is a game that runs entirely in the browser. It has no server, no accounts and collects no data, and progress is kept in the browser's own `localStorage`. Reports that matter most:

- code that runs when it should not, for example through something typed into a puzzle or a crafted save
- the game contacting any other system
- a vulnerable dependency that affects the game as built
- a weakness in the build, the GitHub Actions workflows or the published site
- a real credential or private information in the repository or its history

## What is not

- The vulnerabilities inside the story. The phishing messages, SQL injection, cross-site scripting, weak logins, leaked passwords and prompt injection are scripted puzzles. Nothing the player enters is run, and every address and password is invented.
- Editing your own save or using developer tools to skip ahead.
- Problems in GitHub, or in a browser itself. Please report those to their makers.

## What happens next

The maintainer reads each report, tries to reproduce it, and replies in the private report with what was found. Confirmed problems are fixed on `main` before details are made public, and reporters are credited if they wish. This is a personal project, so no response time is promised.

Only the latest version on `main` receives fixes.
