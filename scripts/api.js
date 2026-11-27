const COLLEGIATE_KEY = "40644129-d379-4d4f-b467-9f2acc0031b4";
const THESAURUS_KEY = "3433e909-1655-4e84-a0f4-07479fbed3ff";
const WORD_LENGTHS = { 1: 5, 2: 6, 3: 8, 4: 10, 5: 12 };

export async function fetchWords(difficultyLevel) {
  const length = WORD_LENGTHS[difficultyLevel] || 5;
  const response = await fetch(
    `https://random-word-api.herokuapp.com/word?number=5&diff=${difficultyLevel}&length=${length}`,
  );
  return response.json();
}

export async function fetchHints(word) {
  try {
    const [dictRes, thesRes] = await Promise.all([
      fetch(
        `https://www.dictionaryapi.com/api/v3/references/collegiate/json/${word}?key=${COLLEGIATE_KEY}`,
      ),
      fetch(
        `https://www.dictionaryapi.com/api/v3/references/thesaurus/json/${word}?key=${THESAURUS_KEY}`,
      ),
    ]);
    const [dictData, thesData] = await Promise.all([dictRes.json(), thesRes.json()]);
    const dictEntry = Array.isArray(dictData)
      ? dictData.find((item) => typeof item === "object" && item?.shortdef?.length)
      : null;
    const thesEntry = Array.isArray(thesData)
      ? thesData.find((item) => typeof item === "object" && item?.meta)
      : null;

    return buildHints(word, dictEntry, thesEntry);
  } catch {
    return buildHints(word, null, null);
  }
}

function buildHints(word, dictEntry, thesEntry) {
  const hints = [];
  const vowels = word.replace(/[^aeiou]/gi, "").length;
  const consonants = word.length - vowels;

  hints.push({
    category: "Definition",
    text: dictEntry?.shortdef?.[0] || thesEntry?.shortdef?.[0] || "No definition available",
  });

  const partOfSpeech = dictEntry?.fl || thesEntry?.fl;
  if (partOfSpeech) {
    hints.push({ category: "Part of Speech", text: partOfSpeech });
  }

  if (dictEntry?.hwi?.hw) {
    const syllables = dictEntry.hwi.hw.split("*").length;
    hints.push({ category: "Syllables", text: `${syllables} syllable(s)` });
  }

  hints.push({
    category: "Vowels & Consonants",
    text: `${vowels} vowel(s), ${consonants} consonant(s)`,
  });

  if (dictEntry?.shortdef?.[1]) {
    hints.push({ category: "Secondary Definition", text: dictEntry.shortdef[1] });
  }

  const synonyms = thesEntry?.meta?.syns?.flat().slice(0, 5).join(", ");
  if (synonyms) {
    hints.push({ category: "Synonyms", text: synonyms });
  }

  const antonyms = thesEntry?.meta?.ants?.flat().slice(0, 5).join(", ");
  if (antonyms) {
    hints.push({ category: "Antonyms", text: antonyms });
  }

  hints.push({
    category: "First & Last Letter",
    text: `Starts with "${word[0].toUpperCase()}", ends with "${word[word.length - 1].toUpperCase()}"`,
  });

  return hints;
}

// "Like I care! I'm the fairy who shall soon lord over Gensokyo! I can go anywhere and do anything I want!" -Cirno (HSiFS).
