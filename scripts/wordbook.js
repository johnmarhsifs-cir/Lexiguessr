const wordbookCount = document.getElementById("wordbook-count");
const wordbookEmpty = document.getElementById("wordbook-empty");
const wordbookList = document.getElementById("wordbook-list");

export let wordbook = JSON.parse(localStorage.getItem("lexiguessr-wordbook") || "[]");

function findHint(hints, category) {
  const match = hints.find((hint) => hint.category === category);
  return match ? match.text : "";
}

export function saveWord(word, hints) {
  if (!word || wordbook.some((item) => item.word === word)) return;
  wordbook.unshift({
    word,
    definition: findHint(hints, "Definition"),
    partOfSpeech: findHint(hints, "Part of Speech"),
    synonyms: findHint(hints, "Synonyms"),
  });
  localStorage.setItem("lexiguessr-wordbook", JSON.stringify(wordbook));
}

export function renderWordbook() {
  wordbookCount.textContent = `${wordbook.length} saved word(s)`;
  wordbookEmpty.hidden = wordbook.length > 0;
  wordbookList.innerHTML = wordbook
    .map((item) => {
      const details = [item.partOfSpeech, item.synonyms].filter(Boolean).join(" - ");
      return `
        <li class="wordbook-entry">
          <strong>${item.word}</strong>
          <p>${item.definition}</p>
          ${details ? `<p class="wordbook-details">${details}</p>` : ""}
        </li>`;
    })
    .join("");
}

export function clearWordbook() {
  wordbook = [];
  localStorage.setItem("lexiguessr-wordbook", "[]");
  renderWordbook();
}

// "Like I care! I'm the fairy who shall soon lord over Gensokyo! I can go anywhere and do anything I want!" -Cirno (HSiFS).
