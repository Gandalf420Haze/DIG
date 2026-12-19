const audio = document.querySelector("#audio");
const folderInput = document.querySelector("#folderInput");
const playButton = document.querySelector("#playButton");
const nextButton = document.querySelector("#nextButton");
const prevButton = document.querySelector("#prevButton");
const shuffleButton = document.querySelector("#shuffleButton");
const volume = document.querySelector("#volume");
const player = document.querySelector(".player-window");
const pageLinks = document.querySelectorAll("[data-page]");
const pages = document.querySelectorAll("[data-page-content]");
const grimNoirProfileButton = document.querySelector("#grimNoirProfileButton");
const grimNoirTracks = document.querySelector("#grimNoirTracks");
const beatWheel = document.querySelector("#beatWheel");
const spinButton = document.querySelector("#spinButton");
const spinTimer = document.querySelector("#spinTimer");
const beatResult = document.querySelector("#beatResult");
const buyBeatButton = document.querySelector("#buyBeatButton");
const previewResultButton = document.querySelector("#previewResultButton");
const resultPlayButton = document.querySelector("#resultPlayButton");
const resultSeek = document.querySelector("#resultSeek");
const resultVolume = document.querySelector("#resultVolume");

let tracks = [];
let history = [];
let currentIndex = -1;
let shuffle = true;
let objectUrl = null;
let dragCounter = 0;
let shopData = null;
let spinResult = null;
let countdownTimer = null;

const DAILY_SPIN_STORAGE_KEY = "dig-daily-beat-spin-v1";
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const rarityWeights = {
  common: 60,
  rare: 30,
  evil: 10,
};
const discountWeights = [
  { value: 0, weight: 40 },
  { value: 10, weight: 30 },
  { value: 20, weight: 18 },
  { value: 30, weight: 9 },
  { value: 50, weight: 3 },
];
const wheelRarities = [
  "common", "rare", "common", "common", "evil",
  "common", "rare", "common", "rare", "evil",
];

function createWaveform() {
  const waveform = document.querySelector("#waveform");
  for (let index = 0; index < 92; index += 1) {
    const bar = document.createElement("span");
    bar.style.setProperty("--height", `${18 + ((index * 29) % 85)}%`);
    bar.style.setProperty("--delay", `${-(index % 11) * 0.07}s`);
    waveform.appendChild(bar);
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function formatCompactTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function weightedRandom(items, randomValue, weightFor) {
  const totalWeight = items.reduce((sum, item) => sum + weightFor(item), 0);
  let cursor = randomValue * totalWeight;
  for (const item of items) {
    cursor -= weightFor(item);
    if (cursor <= 0) return item;
  }
  return items[items.length - 1];
}

function randomUnit() {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] / 4294967296;
}

function getFileType(track) {
  const extension = track.name.split(".").pop();
  return extension ? extension.toUpperCase() : "AUDIO";
}

function renderPlaylist() {
  document.querySelector("#fileCount").textContent =
    `${String(tracks.length).padStart(2, "0")} FILES LOADED`;
}

function chooseNextIndex() {
  if (!tracks.length) return -1;
  if (tracks.length === 1) return 0;
  if (!shuffle) return (currentIndex + 1) % tracks.length;

  let next;
  do {
    next = Math.floor(Math.random() * tracks.length);
  } while (next === currentIndex);
  return next;
}

async function playTrack(index, addToHistory = true) {
  if (index < 0 || index >= tracks.length) return;
  if (addToHistory && currentIndex >= 0) history.push(currentIndex);
  currentIndex = index;
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
  const track = tracks[currentIndex];
  if (track.file) {
    objectUrl = URL.createObjectURL(track.file);
    audio.src = objectUrl;
  } else {
    audio.src = track.url;
  }
  document.querySelector("#trackTitle").textContent = track.name.replace(/\.[^.]+$/, "");
  document.querySelector("#trackMeta").textContent = `NOW TRANSMITTING / ${getFileType(track)} / ${String(currentIndex + 1).padStart(2, "0")}`;
  renderPlaylist();
  try {
    await audio.play();
  } catch (error) {
    setPlaying(false);
  }
}

function setPlaying(playing) {
  player.classList.toggle("playing", playing);
  playButton.textContent = playing ? "Ⅱ PAUSE" : "▶ PLAY";
  playButton.title = playing ? "Pause" : "Abspielen";
}

function loadFiles(fileList) {
  const audioFiles = Array.from(fileList).filter(
    (file) => file.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name)
  );
  if (!audioFiles.length) {
    document.querySelector("#trackMeta").textContent = "NO SUPPORTED AUDIO FILES FOUND";
    return;
  }
  tracks = audioFiles
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((file) => ({ name: file.name, file }));
  history = [];
  currentIndex = -1;
  renderPlaylist();
  playTrack(shuffle ? Math.floor(Math.random() * tracks.length) : 0);
}

async function loadPublishedPlaylist() {
  if (!["http:", "https:"].includes(window.location.protocol)) return;

  try {
    const response = await fetch(`playlist.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.tracks)) throw new Error("playlist.json: 'tracks' must be an array");

    tracks = data.tracks
      .filter((track) => typeof track === "string" && track.trim())
      .map((path) => ({
        name: path.split("/").pop(),
        url: encodeURI(path),
      }));
    history = [];
    currentIndex = -1;
    renderPlaylist();
    if (tracks.length) {
      await selectTrack(shuffle ? Math.floor(Math.random() * tracks.length) : 0);
    }
  } catch (error) {
    console.error("Veröffentlichte Playlist konnte nicht geladen werden:", error);
    document.querySelector("#trackMeta").textContent = "ONLINE PLAYLIST UNAVAILABLE";
  }
}

    async function loadShop() {
      if (!["http:", "https:"].includes(window.location.protocol)) {
        spinButton.disabled = true;
        spinTimer.textContent = "Open the published site to use the daily spin.";
        return;
      }

      try {
        const response = await fetch(`shop.json?v=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        shopData = await response.json();
        if (!Array.isArray(shopData.beats) || !shopData.beats.length) {
          throw new Error("shop.json: 'beats' must contain at least one beat");
        }

        const savedResult = localStorage.getItem(DAILY_SPIN_STORAGE_KEY);
        if (savedResult) {
          const parsed = JSON.parse(savedResult);
          if (
            parsed &&
            typeof parsed.at === "number" &&
            Date.now() - parsed.at < DAY_IN_MS &&
            shopData.beats.some((beat) => beat.id === parsed.beatId)
          ) {
            spinResult = parsed;
            renderSpinResult();
            lockDailySpin();
          }
        }
        spinButton.disabled = Boolean(spinResult);
      } catch (error) {
        console.error("Beat shop could not be loaded:", error);
        spinButton.disabled = true;
        spinTimer.textContent = "Wheel signal unavailable.";
      }
    }

    function selectSpinBeat() {
      const rarity = weightedRandom(
        Object.keys(rarityWeights),
        randomUnit(),
        (item) => rarityWeights[item]
      );
      const matchingBeats = shopData.beats.filter((beat) => beat.rarity === rarity);
      const availableBeats = matchingBeats.length ? matchingBeats : shopData.beats;
      return availableBeats[Math.floor(randomUnit() * availableBeats.length)];
    }

    function selectDiscount() {
      return weightedRandom(discountWeights, randomUnit(), (item) => item.weight).value;
    }

    function prepareCaseReel() {
      const originalCards = Array.from(beatWheel.querySelectorAll(".case-card")).slice(0, wheelRarities.length);
      if (!originalCards.length) return;
      while (beatWheel.children.length < originalCards.length * 5) {
        originalCards.forEach((card) => beatWheel.appendChild(card.cloneNode(true)));
      }
    }

    function caseTargetOffset(rarity) {
      prepareCaseReel();
      const cards = Array.from(beatWheel.children);
      const eligible = cards
        .map((card, index) => ({ card, index }))
        .filter(({ card, index }) =>
          card.classList.contains(rarity) &&
          index >= wheelRarities.length * 3
        );
      const target = eligible[Math.floor(randomUnit() * eligible.length)];
      const gap = Number.parseFloat(getComputedStyle(beatWheel).columnGap) || 8;
      const width = target.card.getBoundingClientRect().width;
      return target.index * (width + gap) + width / 2;
    }

    async function spinDailyBeat() {
      if (!shopData || spinResult || spinButton.disabled) return;

      spinButton.disabled = true;
      spinTimer.textContent = "Reading the signal...";
      const beat = selectSpinBeat();
      const discount = selectDiscount();
      const finalPrice = Math.max(10, Math.round(beat.price * (1 - discount / 100) * 100) / 100);
      const result = {
        at: Date.now(),
        beatId: beat.id,
        discount,
        finalPrice,
      };

      beatWheel.style.transition = "none";
      beatWheel.style.transform = "translateX(-112px)";
      beatWheel.offsetWidth;
      beatWheel.style.transition = "";
      beatWheel.style.transform = `translateX(-${caseTargetOffset(beat.rarity)}px)`;
      await new Promise((resolve) => window.setTimeout(resolve, 4200));
      revealLandedCard(beat.rarity);
      spinResult = result;
      localStorage.setItem(DAILY_SPIN_STORAGE_KEY, JSON.stringify(result));
      renderSpinResult();
      await previewWonBeat(beat);
      lockDailySpin();
    }

    function revealLandedCard(rarity) {
      const selector = document.querySelector(".case-selector").getBoundingClientRect();
      const cards = Array.from(beatWheel.querySelectorAll(".case-card"));
      const landed = cards
        .filter((card) => card.classList.contains(rarity))
        .map((card) => ({ card, center: card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 }))
        .sort((a, b) => Math.abs(a.center - selector.left) - Math.abs(b.center - selector.left))[0];
      if (!landed) return;
      landed.card.classList.remove("landed");
      landed.card.offsetWidth;
      landed.card.classList.add("landed");
    }

    function getCheckoutUrl(beat) {
      if (!beat.paymentLink) return "";
      try {
        const url = new URL(beat.paymentLink);
        const promoCode = shopData.promoCodes?.[String(spinResult.discount)];
        if (spinResult.discount && !promoCode) return "";
        if (promoCode) url.searchParams.set("prefilled_promo_code", promoCode);
        return url.toString();
      } catch (error) {
        console.error("Invalid Stripe payment link:", error);
        return "";
      }
    }

    function renderSpinResult() {
      if (!spinResult || !shopData) return;
      const beat = shopData.beats.find((item) => item.id === spinResult.beatId);
      if (!beat) return;

      const rarity = document.querySelector("#resultRarity");
      rarity.textContent = beat.rarity.toUpperCase();
      rarity.className = `rarity-badge ${beat.rarity === "common" ? "" : beat.rarity}`;
      document.querySelector("#resultTitle").textContent = beat.title;
      document.querySelector("#resultProducer").textContent = `produced by ${beat.producer}`;
      document.querySelector("#resultPrice").textContent = formatMoney(beat.price);
      document.querySelector("#resultFinalPrice").textContent = formatMoney(spinResult.finalPrice);
      document.querySelector("#resultDiscount").textContent =
        spinResult.discount ? `${spinResult.discount}% off` : "No discount";
      beatResult.hidden = false;
      beatResult.classList.remove("revealed");
      beatResult.style.setProperty(
        "--result-rarity",
        beat.rarity === "evil" ? "#d92d20" : beat.rarity === "rare" ? "#0b3dff" : "#12b76a"
      );
      beatResult.offsetWidth;
      beatResult.classList.add("revealed");

      const checkoutUrl = getCheckoutUrl(beat);
      if (checkoutUrl) {
        buyBeatButton.href = checkoutUrl;
        buyBeatButton.removeAttribute("aria-disabled");
        buyBeatButton.textContent = `Get license — ${formatMoney(spinResult.finalPrice)}`;
        document.querySelector("#checkoutNote").textContent =
          "Secure Stripe checkout. Your license covers 100,000 monetized streams.";
      } else {
        buyBeatButton.href = "#";
        buyBeatButton.setAttribute("aria-disabled", "true");
        buyBeatButton.textContent = "Checkout setup pending";
        document.querySelector("#checkoutNote").textContent =
          "The displayed beat and discount are saved. Stripe checkout is not connected yet.";
      }
    }

    async function previewWonBeat(beat) {
      if (!beat?.preview) return;
      const playlistIndex = tracks.findIndex(
        (track) => track.name === beat.preview.split("/").pop()
      );
      if (playlistIndex >= 0) {
        audio.volume = Number(resultVolume.value);
        await playTrack(playlistIndex);
        return;
      }

      audio.src = encodeURI(beat.preview);
      audio.volume = Number(resultVolume.value);
      document.querySelector("#trackTitle").textContent = beat.title;
      document.querySelector("#trackMeta").textContent = `WW3 / ${beat.rarity.toUpperCase()} DAILY DROP`;
      try {
        await audio.play();
      } catch (error) {
        console.warn("Beat preview needs a click in this browser:", error);
        setPlaying(false);
      }
    }

    function formatMoney(value) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: shopData?.currency || "USD",
        maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
      }).format(value);
    }

    function lockDailySpin() {
      window.clearInterval(countdownTimer);
      const updateCountdown = () => {
        const remaining = Math.max(0, (spinResult.at + DAY_IN_MS) - Date.now());
        if (!remaining) {
          spinResult = null;
          spinButton.disabled = false;
          spinButton.textContent = "OPEN CASE";
          spinTimer.textContent = "Your next free spin is ready.";
          window.clearInterval(countdownTimer);
          localStorage.removeItem(DAILY_SPIN_STORAGE_KEY);
          return;
        }
        const hours = Math.floor(remaining / 3600000);
        const minutes = Math.floor((remaining % 3600000) / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        spinButton.disabled = true;
        spinButton.textContent = "SPIN USED TODAY";
        spinTimer.textContent = `Next spin in ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      };
      updateCountdown();
      countdownTimer = window.setInterval(updateCountdown, 1000);
    }

    spinButton.addEventListener("click", spinDailyBeat);
    resultPlayButton.addEventListener("click", async () => {
      if (!spinResult || !shopData) return;
      if (audio.paused) await audio.play();
      else audio.pause();
    });
    resultVolume.addEventListener("input", () => {
      audio.volume = Number(resultVolume.value);
    });
    resultSeek.addEventListener("input", () => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = Number(resultSeek.value) / 100 * audio.duration;
      }
    });
    buyBeatButton.addEventListener("click", (event) => {
      if (buyBeatButton.getAttribute("aria-disabled") === "true") event.preventDefault();
    });
function selectTrack(index) {
  playTrack(index).then(() => audio.pause());
}

folderInput.addEventListener("change", () => loadFiles(folderInput.files));

playButton.addEventListener("click", async () => {
  if (!tracks.length) {
    folderInput.click();
    return;
  }
  if (audio.paused) {
    if (currentIndex < 0) await playTrack(0);
    else await audio.play();
  } else {
    audio.pause();
  }
});

nextButton.addEventListener("click", () => playTrack(chooseNextIndex()));
prevButton.addEventListener("click", () => {
  const previous = history.pop();
  playTrack(previous ?? (currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1), false);
});

shuffleButton.addEventListener("click", () => {
  shuffle = !shuffle;
  shuffleButton.classList.toggle("active", shuffle);
  shuffleButton.textContent = `⇄ SHUFFLE: ${shuffle ? "ON" : "OFF"}`;
  shuffleButton.setAttribute("aria-pressed", String(shuffle));
});

volume.addEventListener("input", () => {
  audio.volume = Number(volume.value);
  document.querySelector("#volumeValue").textContent = `${Math.round(audio.volume * 100)}%`;
});

audio.addEventListener("play", () => setPlaying(true));
audio.addEventListener("play", () => {
  resultPlayButton.textContent = "Ⅱ";
});
audio.addEventListener("pause", () => {
  setPlaying(false);
  resultPlayButton.textContent = "▶";
});
audio.addEventListener("ended", () => playTrack(chooseNextIndex()));
audio.addEventListener("timeupdate", () => {
  document.querySelector("#currentTime").textContent = formatTime(audio.currentTime);
  document.querySelector("#duration").textContent = formatTime(audio.duration);
  const percentage = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  document.querySelector("#progress").style.width = `${percentage}%`;
  document.querySelector("#resultCurrentTime").textContent = formatCompactTime(audio.currentTime);
  document.querySelector("#resultDuration").textContent = formatCompactTime(audio.duration);
  resultSeek.value = String(percentage);
});
audio.addEventListener("error", () => {
  document.querySelector("#trackMeta").textContent = "TRANSMISSION ERROR / SKIPPING...";
  window.setTimeout(() => playTrack(chooseNextIndex()), 800);
});

document.addEventListener("dragenter", (event) => {
  event.preventDefault();
  dragCounter += 1;
  document.body.classList.add("dragging");
});
document.addEventListener("dragover", (event) => event.preventDefault());
document.addEventListener("dragleave", () => {
  dragCounter -= 1;
  if (dragCounter <= 0) {
    dragCounter = 0;
    document.body.classList.remove("dragging");
  }
});
document.addEventListener("drop", (event) => {
  event.preventDefault();
  dragCounter = 0;
  document.body.classList.remove("dragging");
  loadFiles(event.dataTransfer.files);
});

function updateClock() {
  document.querySelector("#clock").textContent = new Date().toLocaleTimeString("de-DE", { hour12: false });
}

function showPage(pageName, updateHash = true) {
  const targetPage = Array.from(pages).find((page) => page.dataset.pageContent === pageName) || pages[0];
  pages.forEach((page) => {
    const active = page === targetPage;
    page.hidden = !active;
    page.classList.toggle("is-active", active);
  });
  pageLinks.forEach((link) => {
    const active = link.dataset.page === targetPage.dataset.pageContent;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (updateHash && targetPage.id) window.history.replaceState(null, "", `#${targetPage.id}`);
  document.title = `${targetPage.id.toUpperCase()} — DEAD INTERNET`;
}

pageLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

grimNoirProfileButton.addEventListener("click", () => {
  const expanded = grimNoirProfileButton.getAttribute("aria-expanded") === "true";
  grimNoirProfileButton.setAttribute("aria-expanded", String(!expanded));
  grimNoirProfileButton.querySelector(".artist-action").textContent =
    expanded ? "open +" : "close −";
  grimNoirTracks.hidden = expanded;
});

window.addEventListener("hashchange", () => showPage(window.location.hash.slice(1), false));

createWaveform();
updateClock();
window.setInterval(updateClock, 1000);
audio.volume = Number(volume.value);
resultVolume.value = "0.25";
loadPublishedPlaylist();
loadShop();
showPage(window.location.hash.slice(1) || "hub", false);
