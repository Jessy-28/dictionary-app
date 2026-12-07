
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const errorMessage = document.getElementById("error-message");

const wordElement = document.getElementById("word");
const phoneticElement = document.getElementById("phonetic");
const definitionsElement = document.getElementById("definitions");

const audioButton = document.getElementById("audio-button");
const themeButton = document.getElementById("theme-button");
const fontSelect = document.getElementById("font-select");

const emptyState = document.getElementById("empty-state");
const wordResult = document.getElementById("word-result");

const historyList = document.getElementById("history-list");
const clearHistoryButton = document.getElementById("clear-history");

const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

let audioSources = [];
let currentAudio = null;
let currentWord = "";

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
    .setAttribute("content", isDark ? "#171522" : "#f7f5fc");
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
// FONT SETTINGS
// ------------------------------

const fontFamilies = {
  "serif": "Georgia, 'Times New Roman', serif",
  "sans-serif": "Arial, Helvetica, sans-serif",
  "monospace": "'Courier New', monospace"
};

function applyFont(font) {
  const selectedFont = fontFamilies[font]
    ? font
    : "serif";

  document.documentElement.style.setProperty(
    "--app-font",
    fontFamilies[selectedFont]
  );

  fontSelect.value = selectedFont;
}

const savedFont = localStorage.getItem("dictionary-font") || "serif";

applyFont(savedFont);

fontSelect.addEventListener("change", function () {
  const selectedFont = fontSelect.value;

  applyFont(selectedFont);

  localStorage.setItem("dictionary-font", selectedFont);
});


// ------------------------------
// SEARCH HISTORY
// ------------------------------

let searchHistory = [];

try {
  searchHistory = JSON.parse(
    localStorage.getItem("dictionary-history")
  ) || [];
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
    return item !== word;
  });

  searchHistory.unshift(word);

  // Keep only the latest 8 words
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
}

function speakWithBrowser() {
  if (!speechAvailable) {
    errorMessage.textContent =
      "Pronunciation is not supported in this browser.";

    return;
  }

  const utterance = new SpeechSynthesisUtterance(currentWord);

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
    audioButton.classList.add("playing");
  };

  utterance.onend = function () {
    audioButton.classList.remove("playing");
  };

  utterance.onerror = function () {
    audioButton.classList.remove("playing");
    errorMessage.textContent =
      "Unable to play pronunciation.";
  };

  window.speechSynthesis.speak(utterance);
}

async function playPronunciation() {
  if (!currentWord) return;

  stopAudio();

  for (const source of audioSources) {
    try {
      const audio = new Audio(source);

      currentAudio = audio;

      await audio.play();

      audioButton.classList.add("playing");

      audio.onended = function () {
        audioButton.classList.remove("playing");
        currentAudio = null;
      };

      audio.onerror = function () {
        audioButton.classList.remove("playing");
      };

      return;

    } catch (error) {
      currentAudio = null;
    }
  }

  speakWithBrowser();
}

audioButton.addEventListener("click", playPronunciation);


// ------------------------------
// DICTIONARY SEARCH
// ------------------------------

async function searchWord(word) {
  const searchTerm = word.trim().toLowerCase();

  if (!searchTerm) {
    errorMessage.textContent = "Please enter a word.";
    return;
  }

  errorMessage.textContent = "";

  definitionsElement.innerHTML = "";

  stopAudio();

  audioSources = [];
  currentWord = "";

  audioButton.disabled = true;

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

    const wordData = data[0];

    currentWord = wordData.word;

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

    // Display meanings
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

    // Save successfully searched word
    addToHistory(wordData.word);

  } catch (error) {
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
  }
}


// ------------------------------
// SEARCH FORM EVENT
// ------------------------------

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  searchWord(searchInput.value);
});
