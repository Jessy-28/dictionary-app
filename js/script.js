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
