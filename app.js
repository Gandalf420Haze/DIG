const audio = document.querySelector("#audio");
const folderInput = document.querySelector("#folderInput");
const playButton = document.querySelector("#playButton");
const nextButton = document.querySelector("#nextButton");
const prevButton = document.querySelector("#prevButton");
const shuffleButton = document.querySelector("#shuffleButton");
const volume = document.querySelector("#volume");
const playlist = document.querySelector("#playlist");
const player = document.querySelector(".player-window");

let tracks = [];
let history = [];
let currentIndex = -1;
let shuffle = true;
let objectUrl = null;
let dragCounter = 0;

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

function getFileType(track) {
  const extension = track.name.split(".").pop();
  return extension ? extension.toUpperCase() : "AUDIO";
}

function renderPlaylist() {
  playlist.replaceChildren();
  document.querySelector("#fileCount").textContent =
    `${String(tracks.length).padStart(2, "0")} FILES LOADED`;

  if (!tracks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = '<span class="blink">■</span> NO AUDIO FOUND<br><small>DRAG MUSIC FILES HERE OR OPEN A FOLDER</small>';
    playlist.appendChild(empty);
    return;
  }

  tracks.forEach((file, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `playlist-item${index === currentIndex ? " current" : ""}`;
    const position = document.createElement("span");
    position.className = "index";
    position.textContent = String(index + 1).padStart(2, "0");
    const filename = document.createElement("span");
    filename.className = "filename";
    filename.textContent = file.name.replace(/\.[^.]+$/, "");
    const type = document.createElement("span");
    type.className = "type";
    type.textContent = getFileType(file);
    button.append(position, filename, type);
    button.addEventListener("click", () => playTrack(index));
    playlist.appendChild(button);
  });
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
    document.querySelector("#dropHint").textContent = "NO SUPPORTED AUDIO FILES FOUND";
    return;
  }
  tracks = audioFiles
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((file) => ({ name: file.name, file }));
  history = [];
  currentIndex = -1;
  document.querySelector("#dropHint").textContent = `${tracks.length} AUDIO FILE(S) READY — SHUFFLE TRANSMISSION`;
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
      document.querySelector("#dropHint").textContent =
        `${tracks.length} TRACK(S) ONLINE — PRESS PLAY TO TUNE IN`;
      await selectTrack(shuffle ? Math.floor(Math.random() * tracks.length) : 0);
    }
  } catch (error) {
    console.error("Veröffentlichte Playlist konnte nicht geladen werden:", error);
    document.querySelector("#dropHint").textContent =
      "ONLINE PLAYLIST UNAVAILABLE — OPEN A LOCAL FOLDER";
  }
}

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
audio.addEventListener("pause", () => setPlaying(false));
audio.addEventListener("ended", () => playTrack(chooseNextIndex()));
audio.addEventListener("timeupdate", () => {
  document.querySelector("#currentTime").textContent = formatTime(audio.currentTime);
  document.querySelector("#duration").textContent = formatTime(audio.duration);
  const percentage = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  document.querySelector("#progress").style.width = `${percentage}%`;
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

createWaveform();
updateClock();
window.setInterval(updateClock, 1000);
audio.volume = Number(volume.value);
loadPublishedPlaylist();
