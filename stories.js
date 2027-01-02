// ARRAI Chronicles & Original Universe Codex System
const wikiSearch = document.querySelector("#wikiSearch");
const wikiSearchBtn = document.querySelector("#wikiSearchBtn");
const wikiTags = document.querySelectorAll(".wiki-tag");
const charCount = document.querySelector("#charCount");
const storyCount = document.querySelector("#storyCount");
const characterGrid = document.querySelector("#characterGrid");
const storyGrid = document.querySelector("#storyGrid");

const readerModal = document.querySelector("#readerModal");
const readerClose = document.querySelector("#readerClose");
const readerTitle = document.querySelector("#readerTitle");
const readerBadge = document.querySelector("#readerBadge");
const readerContent = document.querySelector("#readerContent");

// Character Creator Modal elements
const charModal = document.querySelector("#charModal");
const charForm = document.querySelector("#charForm");
const charModalClose = document.querySelector("#charModalClose");
const charModalCancel = document.querySelector("#charModalCancel");
const addCharacterBtn = document.querySelector("#addCharacterBtn");
const editCharPhotoFile = document.querySelector("#editCharPhotoFile");
const editCharPhotoBase64 = document.querySelector("#editCharPhotoBase64");
const charPhotoPreviewContainer = document.querySelector("#charPhotoPreviewContainer");
const charPhotoPreviewImg = document.querySelector("#charPhotoPreviewImg");

// Story Creator Modal elements
const storyModal = document.querySelector("#storyModal");
const storyForm = document.querySelector("#storyForm");
const storyModalClose = document.querySelector("#storyModalClose");
const storyModalCancel = document.querySelector("#storyModalCancel");
const addStoryBtn = document.querySelector("#addStoryBtn");

// Purge legacy Makima / Spire defaults if found
try {
  const legacyChars = localStorage.getItem("arrai_wiki_characters");
  if (legacyChars && legacyChars.includes("makima")) {
    localStorage.removeItem("arrai_wiki_characters");
  }
  const legacyStories = localStorage.getItem("arrai_wiki_stories");
  if (legacyStories && (legacyStories.includes("spire") || legacyStories.includes("resonance"))) {
    localStorage.removeItem("arrai_wiki_stories");
  }
} catch {}

// Rich Pre-Seeded World Characters & Original Heroes (users can add, edit, or delete freely)
const DEFAULT_CHARACTERS = [
  { id: "char-sherlock", name: "Sherlock Holmes", category: "real", role: "Consulting Detective", badge: "S-Rank", affiliation: "221B Baker Street", gradient: "linear-gradient(135deg,#0f172a,#1e3a8a)", photo: "assets/anime-dazai.jpg", avatar: "🕵️", desc: "Master of deductive reasoning, forensic observation, and Victorian mysteries.", shortNote: "Eliminate the impossible, whatever remains must be the truth.", pills: ["Deduction", "Disguise", "Violin", "Forensics"], quote: "Elementary, my dear friend.", bio: "Residing at 221B Baker Street alongside Dr. John Watson, Sherlock Holmes solves cases that baffle Scotland Yard through unmatched observation and cold logic." },
  { id: "char-arjuna", name: "Arjuna", category: "fantasy", role: "Supreme Archer", badge: "Mythic", affiliation: "Pandava Dynasty", gradient: "linear-gradient(135deg,#78350f,#b45309)", photo: "assets/wall-cosmic-tree.jpg", avatar: "🏹", desc: "Legendary warrior of the Mahabharata guided by clarity, discipline, and dharma.", shortNote: "Sees only the eye of the bird.", pills: ["Gandiva Bow", "Pashupatastra", "Focus", "Chariot Tactics"], quote: "Focus until the world fades and only the target remains.", bio: "The third Pandava prince, celebrated for peerless mastery of archery and as the listener of the Bhagavad Gita on the battlefield of Kurukshetra." },
  { id: "char-ren", name: "Ren of Kyoto", category: "fantasy", role: "Lantern Bearer", badge: "A-Rank", affiliation: "Autumn Shrine", gradient: "linear-gradient(135deg,#7f1d1d,#be185d)", photo: "assets/wall-tokyo-dusk.jpg", avatar: "🏮", desc: "Carries the counter-wind lantern that returns forgotten memories to their owners.", shortNote: "Walks Kyoto bridges after midnight.", pills: ["Memory Flame", "Spirit Walk", "Shrine Wards"], quote: "Some lights burn backward through time.", bio: "Every autumn festival, Ren follows crimson paper lanterns drifting against the wind to piece together stories the city forgot." },
  { id: "char-vikram", name: "King Vikramaditya", category: "fantasy", role: "Wise Monarch", badge: "S-Rank", affiliation: "Ujjain Court", gradient: "linear-gradient(135deg,#312e81,#6d28d9)", photo: "assets/hero-nature.jpg", avatar: "👑", desc: "Renowned for fearless justice, composure, and answering Betaal's riddles.", shortNote: "Never abandons a promise.", pills: ["Wisdom", "Justice", "Swordsmanship", "Riddles"], quote: "Truth weighs more than a crown.", bio: "Through twenty-four haunting nights in the forest, Vikramaditya proved that true leadership is forged in wisdom rather than force." },
  { id: "char-tenali", name: "Tenali Rama", category: "real", role: "Royal Wit & Strategist", badge: "A-Rank", affiliation: "Vijayanagara Empire", gradient: "linear-gradient(135deg,#065f46,#047857)", photo: "assets/anime-hoodie-cat.jpg", avatar: "🎭", desc: "Poet-scholar whose razor humor outsmarted spies, rivals, and greedy ministers.", shortNote: "Solves crises with a single laugh.", pills: ["Quick Wit", "Poetry", "Statecraft", "Satire"], quote: "A sharp smile cuts deeper than a dull blade.", bio: "Beloved court jester and advisor to King Krishnadevaraya, famous across India for clever folklore tales that teach humility and common sense." },
  { id: "char-nemo", name: "Captain Nemo", category: "fantasy", role: "Commander of Nautilus", badge: "S-Rank", affiliation: "Deep Ocean Fleet", gradient: "linear-gradient(135deg,#0c4a6e,#0e7490)", photo: "assets/wall-coastal-sail.jpg", avatar: "🌊", desc: "Brilliant inventor navigating twenty thousand leagues beneath every sea on Earth.", shortNote: "Prefers the ocean over empires.", pills: ["Submarine Tech", "Navigation", "Pipe Organ", "Freedom"], quote: "The sea is everything; it covers seven-tenths of the globe.", bio: "A mysterious genius who built the futuristic submarine Nautilus to escape the tyranny of the surface world." },
  { id: "char-alice", name: "Alice", category: "fantasy", role: "Wonderland Explorer", badge: "B-Rank", affiliation: "Looking-Glass Realm", gradient: "linear-gradient(135deg,#4c1d95,#9d174d)", photo: "assets/anime-sketch.jpg", avatar: "🐇", desc: "Curious dreamer who challenges absurd kings, talking cats, and shifting time.", shortNote: "Six impossible things before breakfast.", pills: ["Curiosity", "Logic", "Size Shift", "Bravery"], quote: "Who in the world am I? Ah, that's the great puzzle!", bio: "After tumbling down a rabbit hole, Alice navigates Wonderland with wit, impatience, and fearless curiosity." },
  { id: "char-elizabeth", name: "Elizabeth Bennet", category: "real", role: "Sharp Observer", badge: "A-Rank", affiliation: "Longbourn Estate", gradient: "linear-gradient(135deg,#831843,#4338ca)", photo: "assets/showcase-design.jpg", avatar: "📜", desc: "Independent heroine of Pride and Prejudice known for fearless honesty and wit.", shortNote: "Never impressed by empty status.", pills: ["Eloquence", "Insight", "Integrity"], quote: "There is a stubbornness about me that never can bear to be frightened.", bio: "Refusing to marry for convenience, Elizabeth challenges pride, class prejudice, and her own hasty judgments." },
  { id: "char-dracula", name: "Count Dracula", category: "fantasy", role: "Immortal Sovereign", badge: "S-Rank", affiliation: "Carpathian Castle", gradient: "linear-gradient(135deg,#18181b,#7f1d1d)", photo: "assets/wall-cyber-bedroom.jpg", avatar: "🦇", desc: "Centuries-old aristocrat of gothic legend commanding shadow, mist, and night.", shortNote: "Never drinks... wine.", pills: ["Shapeshift", "Hypnosis", "Immortality", "Mist Form"], quote: "Listen to them, the children of the night. What music they make!", bio: "The iconic vampire count whose journey from Transylvania to London shaped modern gothic fiction." },
  { id: "char-aladdin", name: "Aladdin", category: "fantasy", role: "Master of the Lamp", badge: "A-Rank", affiliation: "City of Agrabah", gradient: "linear-gradient(135deg,#92400e,#0369a1)", photo: "assets/wall-tokyo-dusk.jpg", avatar: "🪔", desc: "Quick-thinking dreamer whose cleverness beats sorcery even without three wishes.", shortNote: "Resourceful on every rooftop.", pills: ["Street Smarts", "Magic Lamp", "Flying Carpet"], quote: "The real magic isn't in the lamp—it's in who holds it.", bio: "From the classic Arabian Nights tales, Aladdin rises from humble beginnings to outwit powerful sorcerers." },
  { id: "char-robin", name: "Robin Hood", category: "fantasy", role: "Outlaw Marksman", badge: "A-Rank", affiliation: "Sherwood Forest", gradient: "linear-gradient(135deg,#14532d,#0f766e)", photo: "assets/hero-nature.jpg", avatar: "🏹", desc: "Sworn protector of the poor leading the Merry Men against unjust taxation.", shortNote: "Splits an arrow cleanly in two.", pills: ["Archery", "Stealth", "Leadership", "Chivalry"], quote: "Rise and rise again until lambs become lions.", bio: "Hidden among the oaks of Sherwood, Robin Hood's legends celebrate courage, brotherhood, and standing up for ordinary people." },
  { id: "char-kuro", name: "Kuro · ARRAI Original", category: "fantasy", role: "Midnight Chronicler", badge: "S-Rank", affiliation: "Sector 7 Library", gradient: "linear-gradient(135deg,#1e1b4b,#db2777)", photo: "assets/anime-hoodie-cat.jpg", avatar: "✦", desc: "Archivist of lost playlists, unwritten endings, and drifting digital worlds.", shortNote: "Collects stories nobody finished.", pills: ["Archive Sight", "Echo Blade", "Time Bookmark"], quote: "Every unfinished draft still deserves an ending.", bio: "Created for the ARRAI Universe Codex, Kuro travels between open books and midnight streets preserving forgotten lore." }
];

const DEFAULT_STORIES = [
  { id: "arc-kyoto", title: "The Lantern Bearer of Kyoto", arc: "Arc I · Fantasy", meta: "ARRAI Originals · 3 Chapters", synopsis: "Every autumn festival, one crimson lantern floats upstream against the night breeze—guiding forgotten memories back to their owners.", chapterTitle: "Ch. 1 · The Counter-Wind Lantern", chapterUrl: "/book", tags: ["Fantasy", "Kyoto", "Mystery"] },
  { id: "arc-vikram", title: "Chronicles of Vikram & Betaal", arc: "Classic · Folklore", meta: "Indian Heritage · 24 Riddles", synopsis: "A fearless king carries a cunning spirit through the midnight forest, answering timeless dilemmas of justice, honor, and wisdom.", chapterTitle: "Night 1 · The Silent Promise", chapterUrl: "/book", tags: ["Indian", "Folklore", "Wisdom"] },
  { id: "arc-tenali", title: "Tales of Tenali Rama", arc: "Classic · Wit", meta: "Vijayanagara Court · Short Tales", synopsis: "Clever court stories where humor, empathy, and sharp logic solve impossible royal challenges.", chapterTitle: "Tale 1 · The Thousand Gold Coins", chapterUrl: "/book", tags: ["Comedy", "Indian", "Smart"] },
  { id: "arc-holmes", title: "221B Baker Street Files", arc: "Classic · Mystery", meta: "Arthur Conan Doyle · 12 Cases", synopsis: "Gaslit London streets, locked rooms, ciphers, and Sherlock Holmes's unmatched deductive brilliance.", chapterTitle: "Case 1 · A Scandal in Bohemia", chapterUrl: "/book", tags: ["Detective", "Mystery", "Classic"] },
  { id: "arc-nautilus", title: "Voyages of the Nautilus", arc: "Classic · Sci-Fi", meta: "Jules Verne · Epic Adventure", synopsis: "Dive twenty thousand leagues beneath the oceans with Captain Nemo aboard the world's most extraordinary submarine.", chapterTitle: "Part I · The Moving Reef", chapterUrl: "/book", tags: ["Sci-Fi", "Ocean", "Epic"] },
  { id: "arc-midnight", title: "Midnight Chai & Other Fables", arc: "Short · Anthology", meta: "ARRAI Originals · Cozy Reads", synopsis: "Warm rain-soaked meetings, rooftop playlists, and tiny human moments that turn ordinary nights unforgettable.", chapterTitle: "Story 1 · बारिश की आखिरी चाय", chapterUrl: "/book", tags: ["Romance", "Hindi", "Short"] }
];

// User-governed storage helpers (auto-seeded on first visit so Codex is never empty)
function getStoredCharacters() {
  try {
    const raw = localStorage.getItem("arrai_wiki_characters");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {}
  return DEFAULT_CHARACTERS;
}

function saveStoredCharacters(chars) {
  try {
    localStorage.setItem("arrai_wiki_characters", JSON.stringify(chars));
  } catch {}
}

function getStoredStories() {
  try {
    const raw = localStorage.getItem("arrai_wiki_stories");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {}
  return DEFAULT_STORIES;
}

function saveStoredStories(stories) {
  try {
    localStorage.setItem("arrai_wiki_stories", JSON.stringify(stories));
  } catch {}
}

// Dynamic Count Synchronizer
function updateCodexCounts() {
  const chars = getStoredCharacters();
  const stories = getStoredStories();
  const total = chars.length + stories.length;

  const tagAll = document.querySelector("#tagCountAll");
  const tagChar = document.querySelector("#tagCountChar");
  const tagStory = document.querySelector("#tagCountStory");
  const sideChar = document.querySelector("#sideCharCount");
  const sideStory = document.querySelector("#sideStoryCount");
  const headingChar = document.querySelector("#charCount");
  const headingStory = document.querySelector("#storyCount");

  if (tagAll) tagAll.textContent = total;
  if (tagChar) tagChar.textContent = chars.length;
  if (tagStory) tagStory.textContent = stories.length;
  if (sideChar) sideChar.textContent = chars.length;
  if (sideStory) sideStory.textContent = stories.length;
  if (headingChar) headingChar.textContent = `${chars.length} Character${chars.length === 1 ? "" : "s"} Documented`;
  if (headingStory) headingStory.textContent = `${stories.length} Series Ongoing`;
}

// Render Universe Characters
function renderCharacters() {
  if (!characterGrid) return;
  const chars = getStoredCharacters();
  characterGrid.innerHTML = "";

  if (!chars.length) {
    characterGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 48px 20px; border: 1px dashed var(--line); border-radius: 20px; background: rgba(22, 34, 56, 0.4);">
        <span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">✦</span>
        <h3 style="margin: 0 0 6px; font-size: 1.25rem;">No characters in your Universe Codex yet</h3>
        <p style="color: var(--muted); font-size: 0.85rem; margin: 0 0 18px;">Design your first original character with photo upload, rank, powers, and auto-generated profile page.</p>
        <button type="button" class="button primary" onclick="document.querySelector('#addCharacterBtn')?.click()">＋ Design First Character</button>
      </div>
    `;
    updateCodexCounts();
    return;
  }

  chars.forEach((c) => {
    const pillsHtml = (c.pills || []).map((p) => `<span>${p}</span>`).join("");
    const article = document.createElement("article");
    article.className = "wiki-card";
    article.dataset.category = "character";
    article.dataset.name = `${c.name} ${c.role} ${c.affiliation} ${c.badge} ${(c.pills || []).join(" ")}`;

    const imgDisplay = c.photo
      ? `<img src="${c.photo}" alt="${c.name}" style="width: 100%; height: 100%; object-fit: cover;" />`
      : `<span>${c.avatar || "✦"}</span>`;

    article.innerHTML = `
      <div class="wiki-card-badge">${c.badge || "✦ Canon Rank"}</div>
      <div class="wiki-card-img" style="background: ${c.gradient || "linear-gradient(135deg, #0284c7, #0f172a)"};">
        ${imgDisplay}
      </div>
      <div class="wiki-card-body">
        <span style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--pink); font-weight: 700;">
          ${c.category === "real" ? "Real Entity / Creator" : "Fantasy Character"}
        </span>
        <h3 style="margin: 3px 0 4px;">${c.name}</h3>
        <p class="wiki-meta">${c.affiliation || "ARRAI Universe"} · ${c.role}</p>
        <p class="wiki-desc">${c.desc}</p>
        ${c.shortNote ? `<p style="font-size: 0.76rem; color: var(--muted); margin: -4px 0 10px; font-style: italic;">Note: ${c.shortNote}</p>` : ""}
        <div class="wiki-pills">${pillsHtml}</div>
        <div class="wiki-card-actions">
          <a class="button primary" href="story-character.html?id=${encodeURIComponent(c.id)}">Full Standalone Page <b>↗</b></a>
          <button type="button" class="button wiki-read-btn" data-character="${c.id}">Preview ✦</button>
          <button type="button" class="wiki-action-btn" data-edit-character="${c.id}" title="Edit character">✏️ Edit</button>
          <button type="button" class="wiki-action-btn danger" data-delete-character="${c.id}" title="Delete character">🗑️</button>
        </div>
      </div>
    `;
    characterGrid.appendChild(article);
  });

  updateCodexCounts();
}

// Render Original Story Arcs
function renderStories() {
  if (!storyGrid) return;
  const stories = getStoredStories();
  storyGrid.innerHTML = "";

  if (!stories.length) {
    storyGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 48px 20px; border: 1px dashed var(--line); border-radius: 20px; background: rgba(22, 34, 56, 0.4);">
        <span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">📖</span>
        <h3 style="margin: 0 0 6px; font-size: 1.25rem;">No story arcs published yet</h3>
        <p style="color: var(--muted); font-size: 0.85rem; margin: 0 0 18px;">Publish original fiction episodes, fantasy chapters, and universe lore.</p>
        <button type="button" class="button primary" onclick="document.querySelector('#addStoryBtn')?.click()">＋ Add New Story Arc</button>
      </div>
    `;
    updateCodexCounts();
    return;
  }

  stories.forEach((s) => {
    const article = document.createElement("article");
    article.className = "wiki-story-card";
    article.dataset.category = "story";
    article.dataset.name = `${s.title} ${s.meta} ${(s.tags || []).join(" ")}`;

    article.innerHTML = `
      <div class="story-header">
        <span class="story-arc-pill">${s.arc || "Original Arc"}</span>
        <h3>${s.title}</h3>
        <p class="wiki-meta">${s.meta || "ARRAI Fiction Vault"}</p>
      </div>
      <p class="story-summary">${s.synopsis}</p>
      <div class="story-chapters-list">
        <a class="chapter-item" href="${s.chapterUrl || '#'}" style="text-decoration: none; color: inherit;">
          <div><strong>${s.chapterTitle || "Read Story Episode"}</strong></div>
          <span class="chapter-time">Open Chapter ↗</span>
        </a>
      </div>
      <div class="wiki-card-actions" style="margin-top: 18px;">
        <a class="button primary story-start-btn" href="${s.chapterUrl || '#'}">Read Story <b>↗</b></a>
        <button type="button" class="wiki-action-btn" data-edit-story="${s.id}">✏️ Edit</button>
        <button type="button" class="wiki-action-btn danger" data-delete-story="${s.id}">🗑️</button>
      </div>
    `;
    storyGrid.appendChild(article);
  });

  updateCodexCounts();
}

// Initial render
renderCharacters();
renderStories();
updateCodexCounts();

// Gallery Image Upload Handler (Converts file to base64 Data URL)
if (editCharPhotoFile) {
  editCharPhotoFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target.result;
      if (editCharPhotoBase64) editCharPhotoBase64.value = base64;
      if (charPhotoPreviewImg) charPhotoPreviewImg.src = base64;
      if (charPhotoPreviewContainer) charPhotoPreviewContainer.style.display = "flex";
    };
    reader.readAsDataURL(file);
  });
}

// Character Modal (Add / Edit)
function openCharModal(editId = null) {
  if (!charModal) return;
  const chars = getStoredCharacters();
  const editTarget = editId ? chars.find((x) => x.id === editId) : null;

  document.querySelector("#charModalTitle").textContent = editTarget ? `Edit ${editTarget.name}` : "Design New Character";
  document.querySelector("#editCharId").value = editTarget ? editTarget.id : "";
  document.querySelector("#editCharName").value = editTarget ? editTarget.name : "";
  document.querySelector("#editCharType").value = editTarget ? (editTarget.category || "fictional") : "fictional";
  document.querySelector("#editCharRole").value = editTarget ? editTarget.role : "";
  document.querySelector("#editCharBadge").value = editTarget ? editTarget.badge : "✦ CANON CHARACTER";
  document.querySelector("#editCharAffiliation").value = editTarget ? editTarget.affiliation : "ARRAI Universe";
  document.querySelector("#editCharAvatar").value = editTarget ? editTarget.avatar : "✿";
  document.querySelector("#editCharTheme").value = editTarget ? editTarget.gradient : "linear-gradient(135deg, #0284c7, #0f172a)";
  document.querySelector("#editCharShortNote").value = editTarget ? (editTarget.shortNote || "") : "";
  document.querySelector("#editCharDesc").value = editTarget ? editTarget.desc : "";
  document.querySelector("#editCharPills").value = editTarget ? (editTarget.pills || []).join(", ") : "";
  document.querySelector("#editCharQuote").value = editTarget ? editTarget.quote || "" : "";
  document.querySelector("#editCharBio").value = editTarget ? (editTarget.bio || "").replace(/<[^>]*>/g, "") : "";

  // Reset photo
  if (editTarget?.photo) {
    if (editCharPhotoBase64) editCharPhotoBase64.value = editTarget.photo;
    if (charPhotoPreviewImg) charPhotoPreviewImg.src = editTarget.photo;
    if (charPhotoPreviewContainer) charPhotoPreviewContainer.style.display = "flex";
  } else {
    if (editCharPhotoBase64) editCharPhotoBase64.value = "";
    if (charPhotoPreviewContainer) charPhotoPreviewContainer.style.display = "none";
  }

  charModal.hidden = false;
  charModal.style.setProperty("display", "grid", "important");
  document.body.style.overflow = "hidden";
}

function closeCharModal() {
  if (!charModal) return;
  charModal.hidden = true;
  charModal.style.setProperty("display", "none", "important");
  document.body.style.overflow = "";
}

if (addCharacterBtn) addCharacterBtn.addEventListener("click", () => openCharModal(null));
if (charModalClose) charModalClose.addEventListener("click", closeCharModal);
if (charModalCancel) charModalCancel.addEventListener("click", closeCharModal);
if (charModal) {
  charModal.addEventListener("click", (e) => {
    if (e.target === charModal) closeCharModal();
  });
}

charForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.querySelector("#editCharId").value.trim();
  const nameVal = document.querySelector("#editCharName").value.trim();
  const categoryVal = document.querySelector("#editCharType").value;
  const roleVal = document.querySelector("#editCharRole").value.trim();
  const badgeVal = document.querySelector("#editCharBadge").value.trim();
  const affVal = document.querySelector("#editCharAffiliation").value.trim();
  const avatarVal = document.querySelector("#editCharAvatar").value.trim() || "✿";
  const themeVal = document.querySelector("#editCharTheme").value;
  const photoVal = editCharPhotoBase64?.value || "";
  const shortNoteVal = document.querySelector("#editCharShortNote").value.trim();
  const descVal = document.querySelector("#editCharDesc").value.trim();
  const pillsVal = document.querySelector("#editCharPills").value.split(",").map((s) => s.trim()).filter(Boolean);
  const quoteVal = document.querySelector("#editCharQuote").value.trim();
  const bioVal = document.querySelector("#editCharBio").value.trim();

  let chars = getStoredCharacters();
  const charId = idVal || nameVal.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-") || `char-${Date.now()}`;

  const charData = {
    id: charId,
    name: nameVal,
    category: categoryVal,
    role: roleVal,
    badge: badgeVal,
    affiliation: affVal,
    avatar: avatarVal,
    photo: photoVal,
    gradient: themeVal,
    shortNote: shortNoteVal,
    desc: descVal,
    pills: pillsVal,
    quote: quoteVal,
    bio: `<p>${bioVal || descVal}</p>`,
    abilities: pillsVal.map((p) => `<div class="ability-card"><strong>${p}:</strong> Dedicated power mastered in the ARRAI universe.</div>`).join(" ")
  };

  if (idVal) {
    chars = chars.map((c) => (c.id === idVal ? charData : c));
  } else {
    chars.unshift(charData);
  }

  saveStoredCharacters(chars);
  renderCharacters();
  closeCharModal();

  // Notify user and show link
  alert(`Character "${nameVal}" created successfully!\nStandalone Page: story-character.html?id=${charId}`);
});

// Story Modal (Add / Edit)
function openStoryModal(editId = null) {
  if (!storyModal) return;
  const stories = getStoredStories();
  const editTarget = editId ? stories.find((x) => x.id === editId) : null;

  document.querySelector("#storyModalTitle").textContent = editTarget ? `Edit ${editTarget.title}` : "Add New Story Arc";
  document.querySelector("#editStoryId").value = editTarget ? editTarget.id : "";
  document.querySelector("#editStoryTitle").value = editTarget ? editTarget.title : "";
  document.querySelector("#editStoryArc").value = editTarget ? editTarget.arc : "Arc I · Ongoing";
  document.querySelector("#editStoryMeta").value = editTarget ? editTarget.meta : "Author: Abhishek Rai · Fantasy Universe";
  document.querySelector("#editStorySynopsis").value = editTarget ? editTarget.synopsis : "";
  document.querySelector("#editStoryTags").value = editTarget ? (editTarget.tags || []).join(", ") : "";

  storyModal.hidden = false;
  storyModal.style.setProperty("display", "grid", "important");
  document.body.style.overflow = "hidden";
}

function closeStoryModal() {
  if (!storyModal) return;
  storyModal.hidden = true;
  storyModal.style.setProperty("display", "none", "important");
  document.body.style.overflow = "";
}

if (addStoryBtn) addStoryBtn.addEventListener("click", () => openStoryModal(null));
if (storyModalClose) storyModalClose.addEventListener("click", closeStoryModal);
if (storyModalCancel) storyModalCancel.addEventListener("click", closeStoryModal);
if (storyModal) {
  storyModal.addEventListener("click", (e) => {
    if (e.target === storyModal) closeStoryModal();
  });
}

storyForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.querySelector("#editStoryId").value.trim();
  const titleVal = document.querySelector("#editStoryTitle").value.trim();
  const arcVal = document.querySelector("#editStoryArc").value.trim();
  const metaVal = document.querySelector("#editStoryMeta").value.trim();
  const synVal = document.querySelector("#editStorySynopsis").value.trim();
  const tagsVal = document.querySelector("#editStoryTags").value.split(",").map((s) => s.trim()).filter(Boolean);

  let stories = getStoredStories();
  const storyId = idVal || titleVal.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-") || `story-${Date.now()}`;

  const storyData = {
    id: storyId,
    title: titleVal,
    arc: arcVal,
    meta: metaVal,
    synopsis: synVal,
    tags: tagsVal,
    chapterTitle: "Chapter 1",
    chapterUrl: `story-chapter.html?story=${storyId}&chapter=1`
  };

  if (idVal) {
    stories = stories.map((s) => (s.id === idVal ? storyData : s));
  } else {
    stories.unshift(storyData);
  }

  saveStoredStories(stories);
  renderStories();
  closeStoryModal();
});

// Event Delegation for Character & Story Actions (Edit, Delete, Preview)
document.addEventListener("click", (e) => {
  // Preview Reader
  const readBtn = e.target.closest(".wiki-read-btn");
  if (readBtn) {
    const chars = getStoredCharacters();
    const c = chars.find((x) => x.id === readBtn.dataset.character);
    if (!c || !readerModal) return;

    readerBadge.textContent = c.category === "real" ? "REAL ENTITY / CREATOR" : "ORIGINAL CHARACTER";
    readerTitle.textContent = `${c.name} — ${c.role}`;
    const imgEl = c.photo
      ? `<img src="${c.photo}" style="width:100%; height:100%; object-fit:cover;" alt="" />`
      : c.avatar;

    readerContent.innerHTML = `
      <div class="wiki-modal-profile">
        <div class="wiki-modal-infobox">
          <div class="wiki-modal-avatar" style="background: ${c.gradient || 'linear-gradient(135deg, #0284c7, #0f172a)'}; overflow: hidden;">${imgEl}</div>
          <table class="wiki-infobox-table">
            <tr><th>Status</th><td>Active Canon</td></tr>
            <tr><th>Rank</th><td>${c.badge}</td></tr>
            <tr><th>Affiliation</th><td>${c.affiliation}</td></tr>
            <tr><th>Signature</th><td>${(c.pills || []).slice(0, 2).join(", ")}</td></tr>
          </table>
        </div>
        <div class="wiki-modal-bio">
          <h3>Overview</h3>
          <p>${c.desc}</p>
          ${c.shortNote ? `<p style="color:var(--sky); font-size:0.85rem;"><strong>Note:</strong> ${c.shortNote}</p>` : ""}
          <h3>Lore &amp; Origins</h3>
          ${c.bio || "<p>Lore archived in the Codex vaults.</p>"}
          <p><a class="button primary" href="story-character.html?id=${encodeURIComponent(c.id)}">Open Standalone Character Page <b>↗</b></a></p>
        </div>
      </div>
    `;
    readerModal.hidden = false;
    readerModal.style.setProperty("display", "grid", "important");
    document.body.style.overflow = "hidden";
    return;
  }

  // Edit Character
  const editCharBtn = e.target.closest("[data-edit-character]");
  if (editCharBtn) {
    openCharModal(editCharBtn.dataset.editCharacter);
    return;
  }

  // Delete Character
  const deleteCharBtn = e.target.closest("[data-delete-character]");
  if (deleteCharBtn) {
    const id = deleteCharBtn.dataset.deleteCharacter;
    if (confirm("Are you sure you want to permanently delete this character from your Codex?")) {
      const chars = getStoredCharacters().filter((c) => c.id !== id);
      saveStoredCharacters(chars);
      renderCharacters();
    }
    return;
  }

  // Edit Story
  const editStoryBtn = e.target.closest("[data-edit-story]");
  if (editStoryBtn) {
    openStoryModal(editStoryBtn.dataset.editStory);
    return;
  }

  // Delete Story
  const deleteStoryBtn = e.target.closest("[data-delete-story]");
  if (deleteStoryBtn) {
    const id = deleteStoryBtn.dataset.deleteStory;
    if (confirm("Are you sure you want to permanently delete this story arc?")) {
      const stories = getStoredStories().filter((s) => s.id !== id);
      saveStoredStories(stories);
      renderStories();
    }
    return;
  }
});

// Quick Reader Close
function closeReader() {
  if (!readerModal) return;
  readerModal.hidden = true;
  readerModal.style.setProperty("display", "none", "important");
  document.body.style.overflow = "";
}
window.closeReader = closeReader;
if (readerClose) readerClose.addEventListener("click", closeReader);
if (readerModal) {
  readerModal.addEventListener("click", (e) => {
    if (e.target === readerModal) closeReader();
  });
}

// Search & Filter
function applyFilter(filter, query) {
  const q = (query || "").toLowerCase().trim();
  const allCards = document.querySelectorAll(".wiki-card, .wiki-story-card");
  let visibleCharCount = 0;

  allCards.forEach((card) => {
    const category = card.dataset.category;
    const name = (card.dataset.name || "").toLowerCase();
    const matchesFilter = filter === "all" || category === filter;
    const matchesQuery = !q || name.includes(q);

    if (matchesFilter && matchesQuery) {
      card.style.display = "";
      if (category === "character") visibleCharCount++;
    } else {
      card.style.display = "none";
    }
  });

  if (charCount && filter === "character") {
    charCount.textContent = `${visibleCharCount} Entries Found`;
  }
}

wikiTags.forEach((tag) => {
  tag.addEventListener("click", () => {
    wikiTags.forEach((t) => t.classList.remove("active"));
    tag.classList.add("active");
    const filter = tag.dataset.filter;
    applyFilter(filter, wikiSearch?.value || "");
  });
});

if (wikiSearch) {
  wikiSearch.addEventListener("input", (e) => {
    const activeTag = document.querySelector(".wiki-tag.active")?.dataset.filter || "all";
    applyFilter(activeTag, e.target.value);
  });
}
if (wikiSearchBtn) {
  wikiSearchBtn.addEventListener("click", () => {
    const activeTag = document.querySelector(".wiki-tag.active")?.dataset.filter || "all";
    applyFilter(activeTag, wikiSearch?.value || "");
  });
}
