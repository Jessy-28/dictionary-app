// 1. SELECT HTML ELEMENTS

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const errorMessage = document.getElementById("error-message");

const wordElement = document.getElementById("word");
const phoneticElement = document.getElementById("phonetic");
const definitionsElement = document.getElementById("definitions");
const audioButton = document.getElementById("audio-button");


// 2. API URL AND AUDIO VARIABLES

const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

let audioSources = [];
let currentAudio = null;
let currentWord = "";

const speechAvailable = "speechSynthesis" in window;


// 3. RESET AUDIO PLAYBACK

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


// 4. BROWSER TEXT-TO-SPEECH BACKUP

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

  // Prefer an English voice when available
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


// 5. PLAY PRONUNCIATION

async function playPronunciation() {

  if (!currentWord) {
    return;
  }

  stopAudio();

  // Try the dictionary audio files first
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

      console.warn(
        "Dictionary audio failed. Trying next option:",
        audioUrl,
        error
      );

      audio.pause();
      currentAudio = null;
    }
  }

  // If API audio fails, use browser speech
  if (speechAvailable) {
    speakWithBrowser();
  } else {
    errorMessage.textContent =
      "No playable pronunciation is available.";
  }
}


// 6. AUDIO BUTTON EVENT

audioButton.addEventListener("click", playPronunciation);


// 7. SEARCH FORM EVENT

searchForm.addEventListener("submit", async function (event) {

  event.preventDefault();

  const searchedWord = searchInput.value.trim();

  // Check empty input
  if (searchedWord === "") {
    errorMessage.textContent = "Please enter a word.";
    return;
  }

  // Reset previous results
  stopAudio();

  errorMessage.textContent = "Searching...";

  wordElement.textContent = "";
  phoneticElement.textContent = "";
  definitionsElement.innerHTML = "";

  audioSources = [];
  currentWord = "";

  audioButton.disabled = true;

  try {

    // Fetch dictionary data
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

    // Get the first dictionary entry
    const wordData = data[0];

    currentWord = wordData.word;

    // Display searched word
    wordElement.textContent = wordData.word;

    // Display phonetic pronunciation
    const phonetic =
      wordData.phonetic ||
      wordData.phonetics.find(item => item.text)?.text ||
      "";

    phoneticElement.textContent = phonetic;


    // 8. COLLECT AUDIO URLS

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

    // Remove duplicate URLs
    audioSources = [...new Set(audioSources)];

    console.log("Available audio:", audioSources);


    // Enable audio if API audio or browser speech is available
    audioButton.disabled =
      audioSources.length === 0 && !speechAvailable;


    // 9. DISPLAY ALL DEFINITIONS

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

          paragraph.textContent =
            "• " + definition.definition;

          definitionsElement.appendChild(paragraph);


          // Display example if available
          if (definition.example) {

            const example = document.createElement("p");

            example.className = "example-text";

            example.textContent =
              '"' + definition.example + '"';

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
