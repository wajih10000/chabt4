const messagesEl = document.getElementById("messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const attachBtn = document.getElementById("attach-btn");
const fileInput = document.getElementById("file-input");
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menu-toggle");

const history = [];
const headerBot = document.querySelector(".bot-identity");
const LIGHTS = '<span class="start-lights" role="status" aria-label="Assistant is thinking"><i></i><i></i><i></i><i></i><i></i></span>';

// Writes the answer out gradually; the avatars move (class "talking") until it is done.
async function typeOut(bubble, text) {
  const targets = [bubble.closest(".msg-row"), headerBot];
  targets.forEach((el) => el && el.classList.add("talking"));
  const chars = Array.from(text);
  const step = Math.max(1, Math.ceil(chars.length / 160));
  try {
    for (let i = step; i < chars.length; i += step) {
      bubble.textContent = chars.slice(0, i).join("");
      messagesEl.scrollTop = messagesEl.scrollHeight;
      await new Promise((r) => setTimeout(r, 18));
    }
  } finally {
    bubble.textContent = text;
    messagesEl.scrollTop = messagesEl.scrollHeight;
    targets.forEach((el) => el && el.classList.remove("talking"));
  }
}

menuToggle?.addEventListener("click", () => sidebar.classList.toggle("open"));
attachBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) {
    input.value = `Attached: ${file.name} — ` + input.value;
    input.focus();
  }
});

function createBotAvatar() {
  const div = document.createElement("div");
  div.className = "bot-avatar";
  div.innerHTML = `<svg width="24" height="24" viewBox="0 0 36 36" fill="none">
    <rect x="7" y="11" width="22" height="17" rx="7" fill="#eef2f7" stroke="#0f172a" stroke-width="2" />
    <path d="M18 6v5" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round" />
    <circle class="bot-antenna" cx="18" cy="5" r="2.2" fill="#e11d38" />
    <circle class="bot-eye" cx="14" cy="19" r="2.2" fill="#0f172a" />
    <circle class="bot-eye" cx="22" cy="19" r="2.2" fill="#0f172a" />
    <path class="bot-mouth" d="M14.5 24c1.2 1.2 5.8 1.2 7 0" stroke="#0f172a" stroke-width="2" stroke-linecap="round" />
  </svg>`;
  return div;
}

function appendMessage(text, role, providerLabel = "") {
  const row = document.createElement("div");
  row.className = `msg-row ${role}`;

  if (role === "bot") {
    row.appendChild(createBotAvatar());
  }

  const wrap = document.createElement("div");
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  wrap.appendChild(bubble);

  if (providerLabel) {
    const meta = document.createElement("div");
    meta.className = "meta-note";
    meta.textContent = `via ${providerLabel}`;
    wrap.appendChild(meta);
  }

  row.appendChild(wrap);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return bubble;
}

async function sendPrompt(text) {
  const clean = text.trim();
  if (!clean) return;

  appendMessage(clean, "user");
  sendBtn.disabled = true;
  const thinkingBubble = appendMessage("", "bot");
  thinkingBubble.innerHTML = LIGHTS;

  try {
    const res = await fetch("/.netlify/functions/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: clean, history }),
    });

    const raw = await res.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(raw.slice(0, 120) || "Invalid JSON response");
    }

    if (!res.ok) throw new Error(data.error || "Request failed");

    await typeOut(thinkingBubble, data.reply);
    history.push({ role: "user", text: clean });
    history.push({ role: "assistant", text: data.reply });
  } catch (err) {
    thinkingBubble.textContent = "Error: " + err.message;
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value;
  input.value = "";
  sendPrompt(text);
});

document.querySelectorAll(".nav-item[data-prompt]").forEach((btn) => {
  btn.addEventListener("click", () => {
    sidebar.classList.remove("open");
    sendPrompt(btn.dataset.prompt);
  });
});