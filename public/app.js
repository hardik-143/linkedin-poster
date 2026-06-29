const connectionPill = document.getElementById("connectionPill");
const postText = document.getElementById("postText");
const charCount = document.getElementById("charCount");
const imageInput = document.getElementById("imageInput");
const imagePreviews = document.getElementById("imagePreviews");
const scheduleInput = document.getElementById("scheduleInput");
const submitBtn = document.getElementById("submitBtn");
const formError = document.getElementById("formError");
const queueList = document.getElementById("queueList");
const toggleButtons = document.querySelectorAll(".toggle-btn");

let mode = "now"; // "now" | "schedule"
let selectedFiles = [];

function setMode(nextMode) {
  mode = nextMode;
  toggleButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === nextMode);
  });
  scheduleInput.classList.toggle("hidden", nextMode !== "schedule");
  submitBtn.textContent = nextMode === "schedule" ? "Schedule post" : "Post now";
}

toggleButtons.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

const now = new Date();
now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
scheduleInput.min = now.toISOString().slice(0, 16);

postText.addEventListener("input", () => {
  const length = postText.value.length;
  charCount.textContent = String(length);
  charCount.parentElement.classList.toggle("over-limit", length > 3000);
});

imageInput.addEventListener("change", () => {
  selectedFiles = [...selectedFiles, ...Array.from(imageInput.files ?? [])].slice(0, 9);
  renderImagePreviews();
  imageInput.value = "";
});

function renderImagePreviews() {
  imagePreviews.innerHTML = "";
  selectedFiles.forEach((file, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "image-thumb";

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "\u2715";
    removeBtn.setAttribute("aria-label", `Remove ${file.name}`);
    removeBtn.addEventListener("click", () => {
      selectedFiles = selectedFiles.filter((_, i) => i !== index);
      renderImagePreviews();
    });

    wrapper.append(img, removeBtn);
    imagePreviews.append(wrapper);
  });
}

async function refreshStatus() {
  const res = await fetch("/api/status");
  const data = await res.json();
  connectionPill.classList.remove(
    "connection-pill--unknown",
    "connection-pill--connected",
    "connection-pill--disconnected",
  );
  if (data.connected) {
    connectionPill.classList.add("connection-pill--connected");
    connectionPill.textContent = `Connected as ${data.displayName}`;
  } else {
    connectionPill.classList.add("connection-pill--disconnected");
    connectionPill.innerHTML = '<a href="/auth/linkedin">Connect LinkedIn</a>';
  }
}

function formatTimestamp(ms) {
  if (!ms) return "";
  return new Date(ms).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function renderPostCard(post) {
  const card = document.createElement("article");
  card.className = "post-card";

  const top = document.createElement("div");
  top.className = "post-card-top";

  const pill = document.createElement("span");
  pill.className = `status-pill status-pill--${post.status}`;
  pill.textContent = statusLabel(post.status);

  const meta = document.createElement("span");
  meta.className = "post-meta";
  meta.textContent =
    post.status === "published"
      ? `published ${formatTimestamp(post.publishedAt)}`
      : post.status === "scheduled"
        ? `scheduled for ${formatTimestamp(post.scheduledFor)}`
        : formatTimestamp(post.createdAt);

  top.append(pill, meta);
  card.append(top);

  if (post.text) {
    const text = document.createElement("p");
    text.className = "post-text";
    text.textContent = post.text;
    card.append(text);
  }

  if (post.imagePaths.length > 0) {
    const thumbs = document.createElement("div");
    thumbs.className = "post-thumbs";
    post.imagePaths.forEach((p) => {
      const img = document.createElement("img");
      img.src = `/uploads/${p.split("/").pop()}`;
      img.alt = "";
      thumbs.append(img);
    });
    card.append(thumbs);
  }

  if (post.status === "failed" && post.error) {
    const err = document.createElement("p");
    err.className = "post-error";
    err.textContent = post.error;
    card.append(err);
  }

  if (post.status === "scheduled") {
    const cancelBtn = document.createElement("button");
    cancelBtn.className = "cancel-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", async () => {
      await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      refreshQueue();
    });
    card.append(cancelBtn);
  }

  return card;
}

async function refreshQueue() {
  const res = await fetch("/api/posts");
  const posts = await res.json();
  queueList.innerHTML = "";
  if (posts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Nothing here yet. Posts you create above will show up in this list.";
    queueList.append(empty);
    return;
  }
  posts.forEach((post) => queueList.append(renderPostCard(post)));
}

submitBtn.addEventListener("click", async () => {
  formError.textContent = "";

  if (mode === "schedule" && !scheduleInput.value) {
    formError.textContent = "Pick a date and time to schedule for.";
    return;
  }
  if (!postText.value.trim() && selectedFiles.length === 0) {
    formError.textContent = "Add some text, an image, or both.";
    return;
  }

  const formData = new FormData();
  formData.append("text", postText.value.trim());
  if (mode === "schedule") {
    formData.append("scheduledFor", new Date(scheduleInput.value).toISOString());
  } else {
    formData.append("publishNow", "true");
  }
  selectedFiles.forEach((file) => formData.append("images", file));

  submitBtn.disabled = true;
  submitBtn.textContent = mode === "schedule" ? "Scheduling…" : "Posting…";

  try {
    const res = await fetch("/api/posts", { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error ?? "Something went wrong.");
    }
    postText.value = "";
    charCount.textContent = "0";
    selectedFiles = [];
    renderImagePreviews();
    scheduleInput.value = "";
    setMode("now");
    refreshQueue();
  } catch (err) {
    formError.textContent = err instanceof Error ? err.message : String(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = mode === "schedule" ? "Schedule post" : "Post now";
  }
});

refreshStatus();
refreshQueue();
setInterval(refreshQueue, 5000);
setInterval(refreshStatus, 30000);
