const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const errorMessage = document.getElementById("error-message");

const wordElement = document.getElementById("word");
const phoneticElement = document.getElementById("phonetic");
const definitionsElement = document.getElementById("definitions");

const audioButton = document.getElementById("audio-button");
const favoriteButton = document.getElementById("favorite-button");
const favoritesList = document.getElementById("favorites-list");
const favoritesCount = document.getElementById("favorites-count");
const themeButton = document.getElementById("theme-button");

const emptyState = document.getElementById("empty-state");
const wordResult = document.getElementById("word-result");
const wordSection = document.getElementById("word-section");

const historyList = document.getElementById("history-list");
const clearHistoryButton = document.getElementById("clear-history");

const dailyDate = document.getElementById("daily-date");
const dailyWord = document.getElementById("daily-word");
const dailyPhonetic = document.getElementById("daily-phonetic");
const dailyPart = document.getElementById("daily-part");
const dailyMeaning = document.getElementById("daily-meaning");
const dailyExample = document.getElementById("daily-example");
const dailyAudioButton = document.getElementById("daily-audio-button");
const dailySearchButton = document.getElementById("daily-search-button");

const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

let currentAudio = null;
let currentWord = "";
let audioSources = [];

let dailyWordData = null;
let searchRequestNumber = 0;

const speechAvailable = "speechSynthesis" in window;


// ------------------------------
// THEME SETTINGS
// ------------------------------

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.body.classList.toggle("dark-mode", isDark);

  themeButton.textContent = isDark ? "☀" : "☾";

  themeButton.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  document.querySelector('meta[name="theme-color"]')
    .setAttribute(
      "content",
      isDark ? "#171522" : "#f7f5fc"
    );
}

const savedTheme = localStorage.getItem("dictionary-theme") || "light";

applyTheme(savedTheme);

themeButton.addEventListener("click", function () {
  const isDark = document.body.classList.contains("dark-mode");

  const newTheme = isDark ? "light" : "dark";

  applyTheme(newTheme);

  localStorage.setItem("dictionary-theme", newTheme);
});


// ------------------------------
// AUDIO FUNCTIONS
// ------------------------------

function stopAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  if (speechAvailable) {
    window.speechSynthesis.cancel();
  }

  audioButton.classList.remove("playing");
  dailyAudioButton.classList.remove("playing");
}

async function playWordAudio(word, sources, button) {
  if (!word) return;

  stopAudio();

  for (const source of sources) {
    try {
      const audio = new Audio(source);

      currentAudio = audio;

      await audio.play();

      button.classList.add("playing");

      audio.onended = function () {
        button.classList.remove("playing");
        currentAudio = null;
      };

      audio.onerror = function () {
        button.classList.remove("playing");
      };

      return;

    } catch (error) {
      currentAudio = null;
    }
  }

  if (!speechAvailable) {
    errorMessage.textContent =
      "Pronunciation is not supported in this browser.";

    return;
  }

  const utterance = new SpeechSynthesisUtterance(word);

  utterance.lang = "en-US";
  utterance.rate = 0.9;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();

  const englishVoice = voices.find(function (voice) {
    return voice.lang.startsWith("en");
  });

  if (englishVoice) {
    utterance.voice = englishVoice;
  }

  utterance.onstart = function () {
    button.classList.add("playing");
  };

  utterance.onend = function () {
    button.classList.remove("playing");
  };

  utterance.onerror = function () {
    button.classList.remove("playing");

    errorMessage.textContent =
      "Unable to play pronunciation.";
  };

  window.speechSynthesis.speak(utterance);
}

audioButton.addEventListener("click", function () {
  playWordAudio(currentWord, audioSources, audioButton);
});

dailyAudioButton.addEventListener("click", function () {
  if (!dailyWordData) return;

  playWordAudio(
    dailyWordData.word,
    dailyWordData.audioSources,
    dailyAudioButton
  );
});


// ------------------------------
// SEARCH HISTORY
// ------------------------------

let searchHistory = [];

try {
  searchHistory = JSON.parse(
    localStorage.getItem("dictionary-history")
  ) || [];

  if (!Array.isArray(searchHistory)) {
    searchHistory = [];
  }

} catch (error) {
  searchHistory = [];
}

function saveHistory() {
  localStorage.setItem(
    "dictionary-history",
    JSON.stringify(searchHistory)
  );
}

function renderHistory() {
  historyList.innerHTML = "";

  if (searchHistory.length === 0) {
    const emptyMessage = document.createElement("p");

    emptyMessage.className = "history-empty";

    emptyMessage.textContent =
      "Your searched words will appear here.";

    historyList.appendChild(emptyMessage);

    return;
  }

  searchHistory.forEach(function (word) {
    const historyButton = document.createElement("button");

    historyButton.type = "button";
    historyButton.className = "history-word";
    historyButton.textContent = word;

    historyButton.addEventListener("click", function () {
      searchInput.value = word;

      searchWord(word);
    });

    historyList.appendChild(historyButton);
  });
}

function addToHistory(word) {
  searchHistory = searchHistory.filter(function (item) {
    return item.toLowerCase() !== word.toLowerCase();
  });

  searchHistory.unshift(word);

  searchHistory = searchHistory.slice(0, 8);

  saveHistory();
  renderHistory();
}

clearHistoryButton.addEventListener("click", function () {
  searchHistory = [];

  saveHistory();
  renderHistory();
});

renderHistory();


// ------------------------------
// FAVOURITES / SAVED WORDS
// ------------------------------

let favoriteWords = [];

try {
  favoriteWords = JSON.parse(
    localStorage.getItem("dictionary-favorites")
  ) || [];

  if (!Array.isArray(favoriteWords)) {
    favoriteWords = [];
  }
} catch (error) {
  favoriteWords = [];
}

function saveFavorites() {
  try {
    localStorage.setItem(
      "dictionary-favorites",
      JSON.stringify(favoriteWords)
    );
  } catch (error) {
    errorMessage.textContent =
      "Your browser could not save favourites. Please check your storage settings.";
  }
}

function updateFavoriteButton() {
  if (!currentWord) {
    favoriteButton.disabled = true;
    favoriteButton.textContent = "☆";
    favoriteButton.classList.remove("is-saved");
    favoriteButton.setAttribute("aria-pressed", "false");
    favoriteButton.setAttribute("aria-label", "Save word to favourites");
    favoriteButton.title = "Save to favourites";
    return;
  }

  const isSaved = favoriteWords.some(function (word) {
    return word.toLowerCase() === currentWord.toLowerCase();
  });

  favoriteButton.disabled = false;
  favoriteButton.textContent = isSaved ? "★" : "☆";
  favoriteButton.classList.toggle("is-saved", isSaved);
  favoriteButton.setAttribute("aria-pressed", String(isSaved));
  favoriteButton.setAttribute(
    "aria-label",
    isSaved ? "Remove word from favourites" : "Save word to favourites"
  );
  favoriteButton.title = isSaved ? "Remove from favourites" : "Save to favourites";
}

function renderFavorites() {
  favoritesList.innerHTML = "";
  favoritesCount.textContent = favoriteWords.length;

  if (favoriteWords.length === 0) {
    const emptyMessage = document.createElement("p");

    emptyMessage.className = "favorites-empty";
    emptyMessage.textContent =
      "Your favourite words will appear here. Search for a word and tap the ☆ button to save it.";

    favoritesList.appendChild(emptyMessage);
    updateFavoriteButton();
    return;
  }

  favoriteWords.forEach(function (word) {
    const item = document.createElement("div");
    item.className = "favorite-item";

    const wordButton = document.createElement("button");
    wordButton.type = "button";
    wordButton.className = "favorite-word-button";
    wordButton.textContent = word;
    wordButton.setAttribute("aria-label", "Search for " + word);

    wordButton.addEventListener("click", function () {
      searchInput.value = word;
      searchWord(word);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-favorite-button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", "Remove " + word + " from saved words");
    removeButton.title = "Remove saved word";

    removeButton.addEventListener("click", function () {
      favoriteWords = favoriteWords.filter(function (savedWord) {
        return savedWord.toLowerCase() !== word.toLowerCase();
      });

      saveFavorites();
      renderFavorites();
    });

    item.appendChild(wordButton);
    item.appendChild(removeButton);
    favoritesList.appendChild(item);
  });

  updateFavoriteButton();
}

function toggleFavorite() {
  if (!currentWord) return;

  const alreadySaved = favoriteWords.some(function (word) {
    return word.toLowerCase() === currentWord.toLowerCase();
  });

  if (alreadySaved) {
    favoriteWords = favoriteWords.filter(function (word) {
      return word.toLowerCase() !== currentWord.toLowerCase();
    });
  } else {
    favoriteWords.unshift(currentWord);
  }

  saveFavorites();
  renderFavorites();
  updateFavoriteButton();
}

favoriteButton.addEventListener("click", toggleFavorite);

renderFavorites();


// ------------------------------
// WORD OF THE DAY
// ------------------------------

const dailyWords = [
  {
    word: "Ephemeral",
    meaning: "Lasting for only a short period of time.",
    part: "adjective",
    example: "The beauty of the sunset was ephemeral."
  },
  {
    word: "Serendipity",
    meaning: "The occurrence of fortunate discoveries by chance.",
    part: "noun",
    example: "Finding that little bookstore was pure serendipity."
  },
  {
    word: "Eloquent",
    meaning: "Fluent, expressive, and persuasive in speaking or writing.",
    part: "adjective",
    example: "She gave an eloquent speech."
  },
  {
    word: "Resilience",
    meaning: "The ability to recover from difficulties.",
    part: "noun",
    example: "Her resilience helped her overcome every obstacle."
  },
  {
    word: "Mellifluous",
    meaning: "Sweet or pleasant to hear.",
    part: "adjective",
    example: "His mellifluous voice filled the room."
  },
  {
    word: "Solitude",
    meaning: "The state of being alone or away from others.",
    part: "noun",
    example: "She enjoyed the solitude of the countryside."
  },
  {
    word: "Luminous",
    meaning: "Giving off or reflecting light; shining.",
    part: "adjective",
    example: "The luminous moon lit up the night sky."
  },
  {
    word: "Ineffable",
    meaning: "Too great or beautiful to be expressed in words.",
    part: "adjective",
    example: "The view from the mountain was ineffable."
  },
  {
    word: "Pristine",
    meaning: "In its original condition; clean and untouched.",
    part: "adjective",
    example: "The beach remained pristine and peaceful."
  },
  {
    word: "Amiable",
    meaning: "Friendly, pleasant, and easy to like.",
    part: "adjective",
    example: "Our amiable host welcomed everyone warmly."
  },
  {
    word: "Tranquility",
    meaning: "A state of peace and calm.",
    part: "noun",
    example: "The garden offered a sense of tranquility."
  },
  {
    word: "Vivacious",
    meaning: "Attractively lively and animated.",
    part: "adjective",
    example: "Her vivacious personality brightened the gathering."
  },
  {
    word: "Meticulous",
    meaning: "Showing great attention to detail.",
    part: "adjective",
    example: "He was meticulous about his work."
  },
  {
    word: "Wanderlust",
    meaning: "A strong desire to travel and explore.",
    part: "noun",
    example: "Her wanderlust took her across the world."
  }
];

function getTodayIndex() {
  const today = new Date();

  const startOfYear = Date.UTC(
    today.getUTCFullYear(),
    0,
    0
  );

  const currentDay = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  const dayNumber = Math.floor(
    (currentDay - startOfYear) / 86400000
  );

  return (dayNumber - 1) % dailyWords.length;
}

function showDailyWord() {
  const today = new Date();

  dailyDate.textContent = today.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric"
    }
  );

  const selectedWord = dailyWords[getTodayIndex()];

  dailyWordData = {
    ...selectedWord,
    audioSources: [],
    phonetic: ""
  };

  dailyWord.textContent = selectedWord.word;

  dailyPhonetic.textContent = "Loading pronunciation...";

  dailyPart.textContent = selectedWord.part;

  dailyMeaning.textContent = selectedWord.meaning;

  dailyExample.textContent = `"${selectedWord.example}"`;

  dailyAudioButton.disabled = !speechAvailable;

  dailyAudioButton.classList.remove("playing");

  fetch(API_URL + encodeURIComponent(selectedWord.word))
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load daily word details");
      }

      return response.json();
    })
    .then(function (data) {
      const entry = data[0];

      if (dailyWordData.word !== selectedWord.word) return;

      dailyWordData.phonetic = entry.phonetic || "";

      dailyWordData.audioSources = entry.phonetics
        .filter(function (phonetic) {
          return phonetic.audio &&
            phonetic.audio.startsWith("https://");
        })
        .map(function (phonetic) {
          return phonetic.audio;
        });

      dailyPhonetic.textContent =
        entry.phonetic || "Pronunciation available";

      dailyAudioButton.disabled =
        dailyWordData.audioSources.length === 0 &&
        !speechAvailable;

    })
    .catch(function () {
      dailyPhonetic.textContent =
        "Pronunciation will use your browser voice.";

      dailyAudioButton.disabled = !speechAvailable;
    });
}

showDailyWord();

dailySearchButton.addEventListener("click", function () {
  if (!dailyWordData) return;

  searchInput.value = dailyWordData.word;

  searchWord(dailyWordData.word);
});


// ------------------------------
// APP VIEWS / SIMPLE NAVIGATION
// ------------------------------

const appViews = document.querySelectorAll(".app-view");

function showView(viewId) {
  appViews.forEach(function (view) {
    view.hidden = view.id !== viewId;
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]").forEach(function (button) {
  button.addEventListener("click", function () {
    showView(button.dataset.view);
  });
});


// ------------------------------
// VOCABULARY QUIZ
// ------------------------------

const quizStartPanel = document.getElementById("quiz-start");
const quizQuestionPanel = document.getElementById("quiz-question-panel");
const quizResultPanel = document.getElementById("quiz-result-panel");
const startQuizButton = document.getElementById("start-quiz-button");
const nextQuestionButton = document.getElementById("next-question-button");
const playAgainButton = document.getElementById("play-again-button");
const quizWordElement = document.getElementById("quiz-word");
const quizOptionsElement = document.getElementById("quiz-options");
const quizFeedback = document.getElementById("quiz-feedback");
const quizProgressLabel = document.getElementById("quiz-progress-label");
const quizScoreLabel = document.getElementById("quiz-score-label");
const quizProgressBar = document.getElementById("quiz-progress-bar");
const quizFinalScore = document.getElementById("quiz-final-score");
const quizResultTitle = document.getElementById("quiz-result-title");
const quizResultMessage = document.getElementById("quiz-result-message");

const quizBank = [
  { word: "Ephemeral", meaning: "Lasting for only a short period of time." },
  { word: "Serendipity", meaning: "The occurrence of fortunate discoveries by chance." },
  { word: "Eloquent", meaning: "Fluent, expressive, and persuasive in speaking or writing." },
  { word: "Resilience", meaning: "The ability to recover from difficulties." },
  { word: "Mellifluous", meaning: "Sweet or pleasant to hear." },
  { word: "Solitude", meaning: "The state of being alone or away from others." },
  { word: "Luminous", meaning: "Giving off or reflecting light; shining." },
  { word: "Ineffable", meaning: "Too great or beautiful to be expressed in words." },
  { word: "Pristine", meaning: "In its original condition; clean and untouched." },
  { word: "Amiable", meaning: "Friendly, pleasant, and easy to like." },
  { word: "Tranquility", meaning: "A state of peace and calm." },
  { word: "Vivacious", meaning: "Attractively lively and animated." },
  { word: "Meticulous", meaning: "Showing great attention to detail." },
  { word: "Wanderlust", meaning: "A strong desire to travel and explore." }
];

let quizQuestions = [];
let quizQuestionIndex = 0;
let quizScore = 0;
let quizAnswered = false;

function shuffleArray(items) {
  const shuffled = items.slice();

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function prepareQuiz() {
  const savedQuizWords = favoriteWords
    .map(function (savedWord) {
      return quizBank.find(function (item) {
        return item.word.toLowerCase() === savedWord.toLowerCase();
      });
    })
    .filter(Boolean);

  const savedNames = savedQuizWords.map(function (item) {
    return item.word.toLowerCase();
  });

  const remainingWords = quizBank.filter(function (item) {
    return !savedNames.includes(item.word.toLowerCase());
  });

  // Prioritise saved words that are included in the built-in quiz collection.
  const orderedPool = shuffleArray(savedQuizWords).concat(shuffleArray(remainingWords));
  quizQuestions = orderedPool.slice(0, 10).map(function (item) {
    const wrongAnswers = shuffleArray(quizBank.filter(function (choice) {
      return choice.word !== item.word;
    })).slice(0, 3);

    return {
      word: item.word,
      answer: item.meaning,
      options: shuffleArray([item.meaning].concat(wrongAnswers.map(function (choice) {
        return choice.meaning;
      })))
    };
  });
}

function startQuiz() {
  prepareQuiz();
  quizQuestionIndex = 0;
  quizScore = 0;
  quizAnswered = false;

  quizStartPanel.hidden = true;
  quizResultPanel.hidden = true;
  quizQuestionPanel.hidden = false;

  renderQuizQuestion();
}

function renderQuizQuestion() {
  const question = quizQuestions[quizQuestionIndex];
  quizAnswered = false;

  quizProgressLabel.textContent =
    "QUESTION " + (quizQuestionIndex + 1) + " OF " + quizQuestions.length;
  quizScoreLabel.textContent = "Score: " + quizScore;
  quizProgressBar.style.width =
    ((quizQuestionIndex + 1) / quizQuestions.length * 100) + "%";

  quizWordElement.textContent = question.word;
  quizOptionsElement.innerHTML = "";
  quizFeedback.textContent = "";
  quizFeedback.className = "quiz-feedback";
  nextQuestionButton.disabled = true;
  nextQuestionButton.textContent =
    quizQuestionIndex === quizQuestions.length - 1 ? "See Results →" : "Next Question →";

  question.options.forEach(function (option, index) {
    const optionButton = document.createElement("button");
    optionButton.type = "button";
    optionButton.className = "quiz-option";
    optionButton.textContent = option;
    optionButton.addEventListener("click", function () {
      selectQuizAnswer(option, optionButton);
    });
    quizOptionsElement.appendChild(optionButton);
  });
}

function selectQuizAnswer(selectedAnswer, selectedButton) {
  if (quizAnswered) return;

  quizAnswered = true;
  const question = quizQuestions[quizQuestionIndex];
  const isCorrect = selectedAnswer === question.answer;
  const optionButtons = quizOptionsElement.querySelectorAll(".quiz-option");

  optionButtons.forEach(function (button) {
    button.disabled = true;
    if (button.textContent === question.answer) {
      button.classList.add("correct");
    }
  });

  if (isCorrect) {
    quizScore++;
    selectedButton.classList.add("correct");
    quizFeedback.textContent = "Correct! Nicely done.";
    quizFeedback.classList.add("feedback-correct");
  } else {
    selectedButton.classList.add("incorrect");
    quizFeedback.textContent = "Not quite. The correct meaning is highlighted above.";
    quizFeedback.classList.add("feedback-incorrect");
  }

  quizScoreLabel.textContent = "Score: " + quizScore;
  nextQuestionButton.disabled = false;
}

function showQuizResults() {
  quizQuestionPanel.hidden = true;
  quizResultPanel.hidden = false;
  quizFinalScore.textContent = quizScore;

  if (quizScore === 10) {
    quizResultTitle.textContent = "Perfect score!";
    quizResultMessage.textContent = "Amazing work. You know your vocabulary inside out.";
  } else if (quizScore >= 7) {
    quizResultTitle.textContent = "Well done!";
    quizResultMessage.textContent = "Great work. Keep exploring new words.";
  } else if (quizScore >= 4) {
    quizResultTitle.textContent = "Good effort!";
    quizResultMessage.textContent = "You're making progress. A little more practice will help.";
  } else {
    quizResultTitle.textContent = "Keep learning!";
    quizResultMessage.textContent = "Every quiz is a chance to grow your vocabulary. Try again!";
  }
}

function advanceQuiz() {
  if (!quizAnswered) return;

  if (quizQuestionIndex < quizQuestions.length - 1) {
    quizQuestionIndex++;
    renderQuizQuestion();
  } else {
    showQuizResults();
  }
}

startQuizButton.addEventListener("click", startQuiz);
playAgainButton.addEventListener("click", startQuiz);
nextQuestionButton.addEventListener("click", advanceQuiz);


// ------------------------------
// DICTIONARY SEARCH
// ------------------------------

async function searchWord(word) {
  const searchTerm = word.trim().toLowerCase();

  if (!searchTerm) {
    errorMessage.textContent = "Please enter a word.";
    return;
  }

  // Identify this request so older requests cannot overwrite newer ones.
  const thisRequest = ++searchRequestNumber;

  errorMessage.textContent = "";

  definitionsElement.innerHTML = "";

  stopAudio();

  audioSources = [];
  currentWord = "";

  audioButton.disabled = true;
  favoriteButton.disabled = true;
  favoriteButton.textContent = "☆";
  favoriteButton.classList.remove("is-saved");
  favoriteButton.setAttribute("aria-pressed", "false");

  wordResult.hidden = false;
  emptyState.hidden = true;

  wordElement.textContent = "Searching...";
  phoneticElement.textContent = "";

  try {
    const response = await fetch(
      API_URL + encodeURIComponent(searchTerm)
    );

    if (!response.ok) {
      throw new Error("Word not found");
    }

    const data = await response.json();

    if (thisRequest !== searchRequestNumber) return;

    const wordData = data[0];

    currentWord = wordData.word;
    updateFavoriteButton();

    wordElement.textContent = wordData.word;

    phoneticElement.textContent =
      wordData.phonetic || "";

    // Collect pronunciation audio
    audioSources = [];

    wordData.phonetics.forEach(function (phonetic) {
      if (
        phonetic.audio &&
        phonetic.audio.startsWith("https://")
      ) {
        audioSources.push(phonetic.audio);
      }
    });

    audioButton.disabled =
      audioSources.length === 0 && !speechAvailable;

    // Display definitions
    wordData.meanings.forEach(function (meaning) {
      const meaningSection = document.createElement("div");

      meaningSection.classList.add("meaning");

      const partOfSpeech = document.createElement("h3");

      partOfSpeech.textContent = meaning.partOfSpeech;

      meaningSection.appendChild(partOfSpeech);

      meaning.definitions.forEach(function (definition, index) {
        const definitionElement = document.createElement("p");

        definitionElement.classList.add("definition");

        definitionElement.textContent =
          `${index + 1}. ${definition.definition}`;

        meaningSection.appendChild(definitionElement);

        if (definition.example) {
          const exampleElement = document.createElement("p");

          exampleElement.classList.add("example");

          exampleElement.textContent =
            `"${definition.example}"`;

          meaningSection.appendChild(exampleElement);
        }
      });

      definitionsElement.appendChild(meaningSection);
    });

    // Save only successful searches
    addToHistory(wordData.word);

    // Bring the result into view when needed
    wordSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    if (thisRequest !== searchRequestNumber) return;

    wordElement.textContent = "";

    phoneticElement.textContent = "";

    definitionsElement.innerHTML = "";

    wordResult.hidden = true;
    emptyState.hidden = false;

    errorMessage.textContent =
      "Word not found. Please check your spelling and try again.";

    audioSources = [];
    currentWord = "";

    audioButton.disabled = true;
    favoriteButton.disabled = true;
    updateFavoriteButton();
  }
}


// ------------------------------
// SEARCH FORM
// ------------------------------

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  searchWord(searchInput.value);
});


// ------------------------------
// PROGRESSIVE WEB APP (PWA)
// ------------------------------

let deferredInstallPrompt = null;
const installButton = document.getElementById("install-button");

// Browsers only show this prompt when the app meets their install criteria.
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async function () {
  if (!deferredInstallPrompt) return;

  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;

  deferredInstallPrompt = null;
  installButton.hidden = true;
});

window.addEventListener("appinstalled", function () {
  installButton.hidden = true;
  deferredInstallPrompt = null;
});

// Service workers require HTTPS or localhost.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(function (error) {
        console.warn("Service worker registration failed:", error);
      });
  });
}
