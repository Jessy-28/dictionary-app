# Dictionary Web App

A responsive English dictionary and vocabulary-learning app built with HTML, CSS and vanilla JavaScript. Look up English words, read definitions and examples, listen to pronunciations, save favourites and practise with a vocabulary quiz.

## Features

- English word lookup using the Free Dictionary API
- Definitions, parts of speech, phonetics and examples
- Pronunciation audio with browser speech synthesis fallback
- Light and dark themes
- Search history and saved/favourite words
- Word of the Day
- Separate Vocabulary Quiz with 10 multiple-choice questions, feedback and score
- Responsive layout
- Progressive Web App (PWA) manifest, app icons and service worker
- Install prompt in browsers that support it

## Technologies

- HTML5
- CSS3
- JavaScript (no framework)
- [Free Dictionary API](https://dictionaryapi.dev/)
- Web Speech API
- Local Storage
- PWA: Web App Manifest and Service Worker

## Project structure

```text
dictionary-app/
├── index.html
├── README.md
├── manifest.json
├── service-worker.js
├── css/
│   └── style.css
├── js/
│   └── script.js
└── assets/
    └── images/
        ├── logo.png
        ├── icon-192.png
        ├── icon-512.png
        ├── empty-state.svg
        └── quiz.svg
```

## Run locally

1. Download or clone this repository.
2. Open the folder in Visual Studio Code.
3. Run it using the Live Server extension, or another local HTTP server.
4. Search requires an internet connection because word data comes from the Dictionary API.

Opening the HTML file directly with `file://` may prevent service-worker registration. Use localhost for PWA testing.

## Deploy to Netlify

1. Push the project to a GitHub repository, or upload the project folder to Netlify.
2. In Netlify, set the publish directory to `.` (the project root).
3. Leave the build command and base directory empty.
4. Deploy the site.
5. Confirm that `index.html`, `manifest.json`, `service-worker.js`, `css/`, `js/` and `assets/` are published at the site root.

Netlify provides HTTPS, which is required for service workers on a deployed site.

## Install as a PWA

1. Deploy the app over HTTPS.
2. Open the deployed website in a supported browser.
3. Use the browser's Install App / Add to Home Screen option. Where supported, the app also displays an Install App button.
4. The app shell can load from cache after a first successful visit. Dictionary lookups still require an internet connection.

## Data and privacy

Theme preference, search history and saved words are stored in the browser's Local Storage. They are not synchronised between devices or stored in a project database. Dictionary lookups are sent to the Free Dictionary API.

## Notes

- `assets/images/logo.png` is used in the app header.
- `icon-192.png` and `icon-512.png` are used by the PWA manifest.
- `empty-state.svg` and `quiz.svg` are decorative illustrations.
- The app does not require a build step or environment variables.

## Author

Created as a front-end development portfolio project.
