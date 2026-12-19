const isLocalhost = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
const consolePanel = document.querySelector("#adminConsole");
const deniedPanel = document.querySelector("#adminDenied");
const beatList = document.querySelector("#adminBeatList");
const status = document.querySelector("#adminStatus");
const audio = document.querySelector("#adminAudio");

if (!isLocalhost) {
  deniedPanel.hidden = false;
  consolePanel.hidden = true;
} else {
  deniedPanel.hidden = true;
  consolePanel.hidden = false;
  loadAdmin();
}

async function loadAdmin() {
  try {
    const response = await fetch(`shop.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const shop = await response.json();
    status.textContent = `${shop.beats.length} beats loaded. Local controls bypass the visitor cooldown.`;
    shop.beats.forEach((beat) => {
      const row = document.createElement("article");
      row.className = `admin-beat ${beat.rarity}`;
      row.innerHTML = `
        <div>
          <small>${beat.rarity}</small>
          <strong></strong>
          <span></span>
        </div>
        <button type="button">Preview</button>
      `;
      row.querySelector("strong").textContent = beat.title;
      row.querySelector("span").textContent = `${beat.producer} / $${beat.price}`;
      row.querySelector("button").addEventListener("click", () => {
        audio.pause();
        audio.src = encodeURI(beat.preview);
        audio.play().catch((error) => {
          status.textContent = `Preview failed: ${error.message}`;
        });
      });
      beatList.appendChild(row);
    });
  } catch (error) {
    status.textContent = `Shop error: ${error.message}`;
  }
}

document.querySelector("#clearSpin").addEventListener("click", () => {
  localStorage.removeItem("dig-daily-beat-spin-v1");
  status.textContent = "24h spin lock cleared for this browser.";
});

document.querySelector("#openMainSite").addEventListener("click", () => {
  window.open("./#beats", "_blank", "noopener");
});

document.querySelector("#stopPreview").addEventListener("click", () => {
  audio.pause();
  audio.currentTime = 0;
  status.textContent = "Preview stopped.";
});
