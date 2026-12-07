// 1. SELECT HTML ELEMENTS

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const errorMessage = document.getElementById("error-message");

const wordElement = document.getElementById("word");
const phoneticElement = document.getElementById("phonetic");
const definitionsElement = document.getElementById("definitions");
const audioButton = document.getElementById("audio-button");
const themeButton = document.getElementById("theme-button");


// 2. DICTIONARY API

const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

let audioSources = [];
let currentAudio = null;
let currentWord = "";

const speechAvailable = "speechSynthesis" in window;


// 3. DARK MODE / LIGHT MODE

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.body.classList.toggle("dark-mode", isDark);

  themeButton.textContent = isDark ? "☀️" : "🌙";

  themeButton.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  document.querySelector('meta[name="theme-color"]')
    .setAttribute("content", isDark ? "#171522" : "#6c4ce3");
}

// Load saved theme
const savedTheme = localStorage.getItem("dictionary-theme") || "light";

applyTheme(savedTheme);

// Toggle theme
themeButton.addEventListener("click", function () {
  const isDark = document.body.classList.contains("dark-mode");

  const newTheme = isDark ? "light" : "dark";

  applyTheme(newTheme);

  localStorage.setItem("dictionary-theme", newTheme);
});


// 4. STOP AUDIO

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


// 5. BROWSER PRONUNCIATION

function speakWithBrowser() {
  if (!speechAvailable) {
    errorMessage.textContent =
      "Pronunciation is unavailable in this browser.";
    audioButton.classList.remove("playing");
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(currentWord);

  speech.lang = "en-US";
  speech.rate = 0.9;
  speech.pitch = 1;

  const voices = window.speechSynthesis.getVoices();

  const englishVoice = voices.find(voice =>
    voice.lang.toLowerCase().startsWith("en")
  );

  if (englishVoice) {
    speech.voice = englishVoice;
  }

  speech.onstart = function () {
    audioButton.classList.add("playing");
    errorMessage.textContent = "Playing browser pronunciation...";
  };

  speech.onend = function () {
    audioButton.classList.remove("playing");
    errorMessage.textContent = "";
  };

  speech.onerror = function (event) {
    audioButton.classList.remove("playing");
    errorMessage.textContent =
      "Browser pronunciation failed: " + event.error;
  };

  window.speechSynthesis.speak(speech);
}


// 6. PLAY PRONUNCIATION

async function playPronunciation() {
  if (!currentWord) {
    return;
  }

  stopAudio();

  for (const audioUrl of audioSources) {
    const audio = new Audio(audioUrl);

    currentAudio = audio;

    audio.addEventListener("ended", function () {
      audioButton.classList.remove("playing");
      errorMessage.textContent = "";
      currentAudio = null;
    }, { once: true });

    try {
      errorMessage.textContent = "Loading pronunciation...";

      await audio.play();

      audioButton.classList.add("playing");
      errorMessage.textContent = "";

      return;

    } catch (error) {
      console.warn("Dictionary audio failed:", error);

      audio.pause();
      currentAudio = null;
    }
  }

  if (speechAvailable) {
    speakWithBrowser();
  } else {
    errorMessage.textContent =
      "No playable pronunciation is available.";
  }
}

audioButton.addEventListener("click", playPronunciation);


// 7. SEARCH WORD

searchForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const searchedWord = searchInput.value.trim();

  if (searchedWord === "") {
    errorMessage.textContent = "Please enter a word.";
    return;
  }

  stopAudio();

  errorMessage.textContent = "Searching...";

  wordElement.textContent = "";
  phoneticElement.textContent = "";
  definitionsElement.innerHTML = "";

  audioSources = [];
  currentWord = "";

  audioButton.disabled = true;

  try {
    const response = await fetch(
      API_URL + encodeURIComponent(searchedWord)
    );

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Word not found.");
      }

      throw new Error(
        "Unable to connect to dictionary service."
      );
    }

    const data = await response.json();

    console.log("Dictionary data:", data);

    const wordData = data[0];

    currentWord = wordData.word;

    wordElement.textContent = wordData.word;

    const phonetic =
      wordData.phonetic ||
      wordData.phonetics.find(item => item.text)?.text ||
      "";

    phoneticElement.textContent = phonetic;


    // 8. GET AUDIO URLS

    audioSources = wordData.phonetics
      .map(item => item.audio)
      .filter(audio => audio && audio.trim() !== "")
      .map(audio => {
        const secureURL = audio.startsWith("//")
          ? "https:" + audio
          : audio;

        try {
          const url = new URL(
            secureURL,
            "https://api.dictionaryapi.dev"
          );

          return url.protocol === "https:"
            ? url.href
            : null;

        } catch {
          return null;
        }
      })
      .filter(Boolean);

    audioSources = [...new Set(audioSources)];

    console.log("Available audio:", audioSources);

    audioButton.disabled =
      audioSources.length === 0 && !speechAvailable;


    // 9. DISPLAY DEFINITIONS

    data.forEach(function (entry) {
      entry.meanings.forEach(function (meaning) {
        const heading = document.createElement("h3");

        heading.textContent = meaning.partOfSpeech;

        definitionsElement.appendChild(heading);

        const meaningTitle = document.createElement("p");

        meaningTitle.className = "meaning-title";
        meaningTitle.textContent = "Meaning";

        definitionsElement.appendChild(meaningTitle);

        meaning.definitions.forEach(function (definition) {
          const paragraph = document.createElement("p");

          paragraph.className = "definition-text";
          paragraph.textContent = "• " + definition.definition;

          definitionsElement.appendChild(paragraph);

          if (definition.example) {
            const example = document.createElement("p");

            example.className = "example-text";
            example.textContent = '"' + definition.example + '"';

            definitionsElement.appendChild(example);
          }
        });
      });
    });

    errorMessage.textContent = "";

  } catch (error) {
    console.error("Dictionary error:", error);

    errorMessage.textContent = error.message;

    audioButton.disabled = true;
    currentWord = "";
    audioSources = [];
  }
});
