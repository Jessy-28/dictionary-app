# Dictionary Web App

A responsive English Dictionary Web App built with HTML, CSS and JavaScript. Search for English words, explore their meanings, listen to pronunciations, save favourite words and test your vocabulary with an interactive quiz.

## Features

- **Dictionary Search:** Look up English words using the Free Dictionary API.
- **Definitions:** View meanings, phonetics, parts of speech and examples.
- **Pronunciation:** Listen to available audio pronunciations, with browser speech synthesis as a fallback.
- **Light and Dark Mode:** Switch themes.
- **Search History:** Revisit recently searched words.
- **Saved Words:** Bookmark favourite words and access them later.
- **Word of the Day:** Discover a new vocabulary word.
- **Vocabulary Quiz:** Answer multiple-choice questions and track your score.
- **Responsive Design:** Use the app on desktop, tablet and mobile screens.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Free Dictionary API
- Browser Speech Synthesis API
- Local Storage

## API

This project uses the Free Dictionary API:

https://dictionaryapi.dev/

Example endpoint:

`https://api.dictionaryapi.dev/api/v2/entries/en/hello`

## Project Structure

```text
dictionary-app/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── assets/
│   └── images/
└── README.md
```

## How to Run Locally

1. Download or clone this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` in your browser, or use the VS Code Live Server extension.
4. Make sure you have an internet connection for dictionary lookups.

## How to Use

1. Search for an English word.
2. Read its definitions and examples.
3. Listen to its pronunciation.
4. Save words you want to remember.
5. Review your search history and Word of the Day.
6. Open the Vocabulary Quiz to test your knowledge.

## Data Storage

The app uses browser Local Storage to remember information such as saved words, search history and theme preferences.

This data is stored in the user's browser, not in a shared online database.

## Future Improvements

- Installable Progressive Web App (PWA).
- More quiz categories and difficulty levels.
- User accounts and cloud-synchronised vocabulary.
- More language dictionaries.

## Author

Created as a personal portfolio project to practise front-end web development.

## License

This project is available for learning and personal portfolio use. Add a license such as MIT if you want to explicitly allow others to reuse and modify your code.
