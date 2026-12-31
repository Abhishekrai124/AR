const $ = (selector) => document.querySelector(selector);
const status = $("#communityStatus");
const setup = $("#profileSetup");
const app = $("#communityApp");
let db;
let user;
let profile;
let activeChat;
let realtimeChannel;
let callChannel;
let peerConnection;
let localStream;
let activeCall;
let pendingCall;
let queuedCandidates = [];
const communityOwnerEmail = "abhishekrai6897@gmail.com";
const isOwner = () => !window.arraiIsStealthMode?.() && user?.email?.toLowerCase() === communityOwnerEmail;

function say(message, type = "") {
  status.textContent = message;
  status.className = `community-status ${type}`;
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value || "";
  return element.innerHTML;
}

function avatar(profileData) {
  if (profileData.avatar_url) return profileData.avatar_url;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(profileData.display_name)}&background=38bdf8&color=0f172a&bold=true`;
}
const badge = (profileData) => `${(!window.arraiIsStealthMode?.() && profileData?.community_role === "owner") ? '<span class="owner-tag" title="AR owner">arrai.in · OWNER</span>' : ""}${(profileData?.blue_tick || profileData?.gold_tick || (!window.arraiIsStealthMode?.() && profileData?.community_role === "owner")) ? '<span class="verified blue" title="Verified">✓</span>' : ""}`;

async function openProfile(profileId) {
  if (!profileId) return;
  try {
    const { data: p } = await db.from("profiles").select("username").eq("id", profileId).maybeSingle();
    if (p?.username) {
      window.location.href = `/${encodeURIComponent(p.username)}`;
      return;
    }
  } catch {}
  window.location.href = `/profile.html?id=${encodeURIComponent(profileId)}`;
}

async function uploadImage(bucket, file) {
  // Empty file inputs arrive as a zero-byte File in some browsers — that is not an upload.
  if (!file || !file.size) return null;
  const maxSize = bucket === "dm-media" ? 25 : 5;
  if (file.size > maxSize * 1024 * 1024) throw new Error(`${bucket === "dm-media" ? "DM media" : "Images"} must be ${maxSize} MB or smaller.`);
  const extension = file.name.split(".").pop() || "jpg";
  const path = `${user.sub}/${crypto.randomUUID()}.${extension}`;
  const { error } = await db.storage.from(bucket).upload(path, file, { upsert: false });
  if (error) throw error;
  return db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function loadProfile() {
  const { data, error } = await db.from("profiles").select("*").eq("id", user.sub).maybeSingle();
  if (error) throw error;
  profile = data;
  if (!profile) {
    setup.hidden = false;
    if (isOwner()) {
      $("#profileForm [name='username']").value = "abhishekrai6897";
      $("#profileForm [name='displayName']").value = "Abhishek Rai";
      $("#profileForm [name='bio']").value = "Founder & CEO of AR · Building digital dreams with care.";
    }
    say("Set up your public profile to join the community.");
    return false;
  }
  setup.hidden = true;
  app.hidden = false;
  $("#myAvatar").src = avatar(profile);
  $("#myName").textContent = profile.display_name;
  $("#myHandle").textContent = `@${profile.username}`;
  const quickProf = $("#myProfileQuickLink");
  if (quickProf && profile.username) quickProf.href = `/${encodeURIComponent(profile.username)}`;
  $("#membershipBadge").textContent = profile.is_vip ? "✦ VIP member" : "Standard member";
  $("#membershipBadge").innerHTML = isOwner() ? "♛ Owner · all access" : profile.is_vip ? `${badge(profile)} VIP member` : "Standard member";
  let globalTheme = "midnight";
  try {
    const { data: siteSettings } = await db.from("site_settings").select("global_theme").eq("id", "global").maybeSingle();
    if (siteSettings?.global_theme) globalTheme = siteSettings.global_theme;
  } catch {}
  const personalTheme = (profile.is_vip || isOwner()) ? (profile.theme || globalTheme) : globalTheme;
  document.body.dataset.globalTheme = globalTheme;
  document.body.dataset.userTheme = (profile.is_vip || isOwner()) ? personalTheme : "";
  const themeSel = $("#themeSelect");
  if (themeSel) themeSel.value = personalTheme;
  document.body.dataset.theme = personalTheme;
  say("You’re connected.", "success");
  return true;
}

let cachedPosts = [];
let cachedCommentsByPost = {};
let cachedReactionsByPost = {};
let activeFeedFilter = "all";
let activeFeedQuery = "";
const getSavedPosts = () => {
  try { return new Set(JSON.parse(localStorage.getItem("arrai_saved_posts") || "[]")); } catch { return new Set(); }
};
const getEmojiReacts = () => {
  try { return JSON.parse(localStorage.getItem("arrai_post_reacts_v1") || "{}"); } catch { return {}; }
};

function renderPostsFeed() {
  const saved = getSavedPosts();
  const emojiMap = getEmojiReacts();
  const q = activeFeedQuery.toLowerCase();
  const filtered = cachedPosts.filter((post) => {
    if (activeFeedFilter === "photos" && !String(post.image_url || "").trim()) return false;
    if (activeFeedFilter === "mine" && post.author_id !== user.sub) return false;
    if (activeFeedFilter === "saved" && !saved.has(post.id)) return false;
    if (q) {
      const hay = `${post.body || ""} ${post.profiles?.display_name || ""} ${post.profiles?.username || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $("#postFeed").innerHTML = filtered.length
    ? filtered
        .map(
          (post) => {
            const postComments = cachedCommentsByPost[post.id] || [];
            const postReactions = cachedReactionsByPost[post.id] || [];
            const liked = postReactions.some((reaction) => reaction.user_id === user.sub);
            const isSaved = saved.has(post.id);
            const rx = emojiMap[post.id] || {};
            const rxBtns = ["🔥", "😂", "👏"].map((em) => `<button type="button" data-emo-react="${post.id}" data-emo="${em}">${em}${rx[em] ? ` ${rx[em]}` : ""}</button>`).join("");
            const commentMarkup = postComments.slice(-6).map((comment) => { const canManage = comment.author_id === user.sub || post.author_id === user.sub; const wasEdited = comment.updated_at && new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime() > 1000; return `<article class="comment"><div><b>${escapeHtml(comment.profiles?.display_name || "Member")}</b><time>${new Date(comment.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}${wasEdited ? " · edited" : ""}</time></div><p>${escapeHtml(comment.body)}</p>${comment.author_id === user.sub ? `<button type="button" data-edit-comment="${comment.id}" data-comment-body="${encodeURIComponent(comment.body)}">Edit</button>` : ""}${canManage ? `<button type="button" data-delete-comment="${comment.id}">${comment.author_id === user.sub ? "Delete" : "Remove"}</button>` : ""}</article>`; }).join("");
            return `<article class="social-card post" id="post-${post.id}"><img class="post-avatar" src="${avatar(post.profiles)}" alt="" /><div><button type="button" class="profile-link" data-profile="${post.profiles.id}">${escapeHtml(post.profiles.display_name)} ${badge(post.profiles)}</button><span>@${escapeHtml(post.profiles.username)} · ${new Date(post.created_at).toLocaleDateString()}</span>${post.body ? `<p>${escapeHtml(post.body)}</p>` : ""}${String(post.image_url || "").trim() ? `<img class="post-image" src="${escapeHtml(post.image_url)}" alt="Post image" />` : ""}<div class="post-tools"><button type="button" data-like="${post.id}" class="${liked ? "liked" : ""}">♡ ${postReactions.length || ""}</button>${rxBtns}<button type="button" data-bookmark="${post.id}" class="${isSaved ? "liked" : ""}">${isSaved ? "🔖 Saved" : "🔖 Save"}</button><button type="button" data-share="${post.id}" data-share-text="${escapeHtml(post.body.slice(0, 160))}">↗ Share</button>${post.author_id === user.sub ? `<button type="button" data-delete-post="${post.id}">Delete</button>` : ""}<span>${postComments.length} comment${postComments.length === 1 ? "" : "s"}</span></div><div class="comment-list">${commentMarkup}</div><form class="comment-form" data-comment-form="${post.id}"><input maxlength="500" required placeholder="Write a kind comment…" /><button type="submit">Send</button></form></div></article>`;
          },
        )
        .join("")
    : '<p class="empty-state">No matching posts yet.</p>';
  window.hideBrokenImages?.($("#postFeed"));
}

async function loadPulseStats() {
  try {
    const [{ count: memCount }, { count: postCount }, { count: folCount }] = await Promise.all([
      db.from("profiles").select("*", { count: "exact", head: true }),
      db.from("posts").select("*", { count: "exact", head: true }),
      db.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", user.sub),
    ]);
    if ($("#pulseMembers")) $("#pulseMembers").textContent = `👥 ${memCount ?? 0} Members`;
    if ($("#pulsePosts")) $("#pulsePosts").textContent = `📝 ${postCount ?? 0} Posts`;
    if ($("#pulseFollow")) $("#pulseFollow").textContent = `✦ ${folCount ?? 0} Following`;
  } catch {}
}

async function loadPosts() {
  const { data, error } = await db
    .from("posts")
    .select("id, author_id, body, image_url, created_at, profiles!posts_author_id_fkey(id, username, display_name, avatar_url, blue_tick, gold_tick, community_role)")
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  const postIds = data.map((post) => post.id);
  const [{ data: comments, error: commentError }, { data: reactions, error: reactionError }] = postIds.length
    ? await Promise.all([
        db.from("comments").select("id, post_id, body, created_at, updated_at, author_id, profiles!comments_author_id_fkey(username, display_name, avatar_url)").in("post_id", postIds).order("created_at", { ascending: true }),
        db.from("post_reactions").select("post_id, user_id").in("post_id", postIds),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  if (commentError || reactionError) throw commentError || reactionError;
  cachedPosts = data || [];
  cachedCommentsByPost = (comments || []).reduce((all, comment) => ((all[comment.post_id] ||= []).push(comment), all), {});
  cachedReactionsByPost = (reactions || []).reduce((all, reaction) => ((all[reaction.post_id] ||= []).push(reaction), all), {});
  renderPostsFeed();
  renderTrendingTags();
  renderLeaderboard();
  loadPulseStats();
}

function renderLeaderboard() {
  const box = $("#leaderboardList");
  if (!box) return;
  const scores = new Map();
  cachedPosts.forEach((p) => {
    const prof = p.profiles;
    if (!prof?.id) return;
    const prev = scores.get(prof.id) || { prof, score: 0, posts: 0 };
    const likes = (cachedReactionsByPost[p.id] || []).length;
    prev.posts += 1;
    prev.score += 10 + likes * 3;
    scores.set(prof.id, prev);
  });
  const top = [...scores.values()].sort((a, b) => b.score - a.score).slice(0, 5);
  const medals = ["🥇", "🥈", "🥉", "✦", "✦"];
  box.innerHTML = top.length
    ? top
        .map(
          (item, i) => `<div class="person-row"><img src="${avatar(item.prof)}" alt="" /><div><b>${medals[i]} ${escapeHtml(item.prof.display_name)} ${badge(item.prof)}</b><small>@${escapeHtml(item.prof.username)} · ${item.posts} post${item.posts === 1 ? "" : "s"} · ${item.score} pts</small></div><a class="follow-button" href="/${encodeURIComponent(item.prof.username)}">View</a></div>`,
        )
        .join("")
    : '<p class="empty-state">No activity yet.</p>';
}

function renderTrendingTags() {
  const bar = $("#trendingTagsBar");
  if (!bar) return;
  const counts = new Map();
  cachedPosts.forEach((p) => {
    const matches = (p.body || "").match(/(?:#[a-zA-Z0-9_]+|\[[^\]]+\])/g) || [];
    matches.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
  });
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  bar.innerHTML = top.length
    ? `<small style="color:var(--muted);font-size:0.74rem;">Trending:</small>` +
      top.map(([tag]) => `<button type="button" class="wallet-chip trending-tag-btn" data-tag="${escapeHtml(tag)}" style="font-size:0.74rem;padding:3px 9px;">${escapeHtml(tag)}</button>`).join("")
    : "";
}

async function searchPeople(query = "") {
  let request = db.from("profiles").select("id, username, display_name, avatar_url").neq("id", user.sub).order("username").limit(8);
  if (query) { const term = query.toLowerCase().replace(/[,()]/g, ""); request = request.or(`username.ilike.%${term}%,display_name.ilike.%${term}%`); }
  const [{ data: people, error }, { data: following, error: followError }] = await Promise.all([
    request,
    db.from("follows").select("following_id").eq("follower_id", user.sub),
  ]);
  if (error || followError) throw error || followError;
  const followed = new Set(following.map((row) => row.following_id));
  $("#peopleResults").innerHTML = people.length
    ? people
        .map(
          (person) => `<div class="person-row"><img src="${avatar(person)}" alt="" /><div><b>${escapeHtml(person.display_name)}</b><small>@${escapeHtml(person.username)}</small></div><a class="follow-button" href="/${encodeURIComponent(person.username)}">Profile</a><button class="follow-button" data-follow="${person.id}" data-following="${followed.has(person.id)}">${followed.has(person.id) ? "Following" : "Follow"}</button><a class="message-button" href="/dm?with=${encodeURIComponent(person.id)}">Message</a></div>`,
        )
        .join("")
    : '<p class="empty-state">No people found.</p>';
}

async function setFollow(personId, following) {
  const request = following
    ? db.from("follows").delete().eq("follower_id", user.sub).eq("following_id", personId)
    : db.from("follows").insert({ follower_id: user.sub, following_id: personId });
  const { error } = await request;
  if (error) throw error;
  await searchPeople($("#peopleSearch").value);
}

async function openChat(personId, name) {
  activeChat = { id: personId, name };
  $("#chatTitle").textContent = name;
  $("#messageForm").hidden = false;
  $("#messageShortcuts").hidden = false;
  $("#callButton").disabled = false;
  if ($("#voiceCallButton")) $("#voiceCallButton").disabled = false;
  await loadMessages();
  if (realtimeChannel) db.removeChannel(realtimeChannel);
  realtimeChannel = db
    .channel(`dm:${[user.sub, personId].sort().join(":")}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (payload) => {
      const message = payload.new;
      if ([message.sender_id, message.recipient_id].includes(user.sub) && [message.sender_id, message.recipient_id].includes(personId)) loadMessages();
    })
    .subscribe();
}

async function loadMessages() {
  if (!activeChat) return;
  const { data, error } = await db
    .from("direct_messages")
    .select("id, sender_id, body, media_url, media_type, attachment_url, attachment_type, created_at")
    .or(`and(sender_id.eq.${user.sub},recipient_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},recipient_id.eq.${user.sub})`)
    .order("created_at", { ascending: true });
  if (error) throw error;
  $("#messageList").innerHTML = data.length
    ? data.map((message) => { const mediaUrl = message.media_url || message.attachment_url; const mediaType = message.media_type || message.attachment_type; return `<div class="message ${message.sender_id === user.sub ? "mine" : "theirs"}">${message.body ? `<p>${escapeHtml(message.body)}</p>` : ""}${mediaUrl ? mediaType?.startsWith("image/") ? `<img src="${escapeHtml(mediaUrl)}" alt="Shared image" />` : mediaType?.startsWith("video/") ? `<video src="${escapeHtml(mediaUrl)}" controls playsinline></video>` : `<audio src="${escapeHtml(mediaUrl)}" controls></audio>` : ""}</div>`; }).join("")
    : '<p class="empty-state">Say hello to start the conversation.</p>';
  $("#messageList").scrollTop = $("#messageList").scrollHeight;
}

async function sendCallSignal(recipientId, kind, payload = {}) {
  const { error } = await db.from("call_signals").insert({ call_id: activeCall?.id || pendingCall?.id, sender_id: user.sub, recipient_id: recipientId, kind, payload });
  if (error) throw error;
}

async function getPeerConnection(withVideo = true) {
  let iceServers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  try { const response = await fetch("/api/turn"); if (response.ok) iceServers = await response.json(); } catch { /* public STUN fallback */ }
  peerConnection = new RTCPeerConnection({ iceServers });
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Your browser does not support calls.");
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: Boolean(withVideo) });
  $("#localVideo").srcObject = withVideo ? localStream : null;
  localStream.getTracks().forEach((track) => peerConnection.addTrack(track, localStream));
  peerConnection.ontrack = (event) => { $("#remoteVideo").srcObject = event.streams[0]; };
  peerConnection.onicecandidate = (event) => {
    if (event.candidate && activeCall) sendCallSignal(activeCall.otherId, "candidate", event.candidate.toJSON()).catch(() => {});
  };
  peerConnection.onconnectionstatechange = () => {
    if (["failed", "disconnected"].includes(peerConnection.connectionState)) endCall(false);
  };
  return peerConnection;
}

function showCallDialog() {
  const dialog = $("#callDialog");
  if (!dialog.open) dialog.showModal();
}

async function startCall(withVideo = true) {
  try {
    activeCall = { id: crypto.randomUUID(), otherId: activeChat.id };
    $("#callState").textContent = withVideo ? "Connecting secure video call" : "Connecting secure voice call";
    $("#callTitle").textContent = `Calling ${activeChat.name}…`;
    $("#acceptCall").hidden = true;
    showCallDialog();
    const connection = await getPeerConnection(withVideo);
    const offer = await connection.createOffer();
    await connection.setLocalDescription(offer);
    await sendCallSignal(activeChat.id, "offer", { description: offer, callerName: profile.display_name });
  } catch (error) { endCall(false); say(error.message, "error"); }
}

async function acceptCall() {
  if (!pendingCall) return;
  try {
    activeCall = { id: pendingCall.id, otherId: pendingCall.sender_id };
    $("#callState").textContent = withVideo ? "Connecting secure video call" : "Connecting secure voice call";
    $("#callTitle").textContent = `Calling ${pendingCall.payload.callerName || "friend"}…`;
    $("#acceptCall").hidden = true;
    const connection = await getPeerConnection(withVideo);
    await connection.setRemoteDescription(pendingCall.payload.description);
    for (const candidate of queuedCandidates) await connection.addIceCandidate(candidate);
    queuedCandidates = [];
    const answer = await connection.createAnswer();
    await connection.setLocalDescription(answer);
    await sendCallSignal(activeCall.otherId, "answer", { description: answer });
    pendingCall = null;
  } catch (error) { endCall(false); say(error.message, "error"); }
}

async function handleCallSignal(signal) {
  if (signal.recipient_id !== user.sub) return;
  if (signal.kind === "offer") {
    pendingCall = signal;
    queuedCandidates = [];
    $("#callState").textContent = "Incoming video call";
    $("#callTitle").textContent = `${signal.payload.callerName || "Someone"} is calling`;
    $("#acceptCall").hidden = false;
    showCallDialog();
    return;
  }
  if (signal.kind === "candidate" && pendingCall && signal.call_id === pendingCall.id) {
    queuedCandidates.push(signal.payload);
    return;
  }
  if (!activeCall || signal.call_id !== activeCall.id) return;
  if (signal.kind === "answer") {
    await peerConnection.setRemoteDescription(signal.payload.description);
    for (const candidate of queuedCandidates) await peerConnection.addIceCandidate(candidate);
    queuedCandidates = [];
  }
  if (signal.kind === "candidate") {
    if (peerConnection?.remoteDescription) await peerConnection.addIceCandidate(signal.payload);
    else queuedCandidates.push(signal.payload);
  }
  if (signal.kind === "hangup") endCall(false);
}

async function endCall(notify = true) {
  const otherId = activeCall?.otherId || pendingCall?.sender_id;
  if (notify && otherId && (activeCall || pendingCall)) {
    try { await sendCallSignal(otherId, "hangup"); } catch {}
  }
  peerConnection?.close();
  localStream?.getTracks().forEach((track) => track.stop());
  peerConnection = null;
  localStream = null;
  activeCall = null;
  pendingCall = null;
  queuedCandidates = [];
  $("#localVideo").srcObject = null;
  $("#remoteVideo").srcObject = null;
  if ($("#callDialog").open) $("#callDialog").close();
}

function subscribeToCalls() {
  callChannel = db.channel(`calls:${user.sub}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals" }, (payload) => handleCallSignal(payload.new).catch((error) => say(error.message, "error"))).subscribe();
}

async function openAccountSettings() {
  const [{ count: postCount }, { count: followerCount }, { count: followingCount }] = await Promise.all([
    db.from("posts").select("*", { count: "exact", head: true }).eq("author_id", user.sub),
    db.from("follows").select("*", { count: "exact", head: true }).eq("following_id", user.sub),
    db.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", user.sub),
  ]);
  const form = $("#accountForm");
  form.elements.privacy.value = profile.privacy || "public";
  form.elements.bio.value = profile.bio || "";
  form.elements.theme.value = profile.theme || "midnight";
  $("#accountActivity").innerHTML = `<span><b>${postCount || 0}</b> posts</span><span><b>${followerCount || 0}</b> followers</span><span><b>${followingCount || 0}</b> following</span>`;
  $("#accountDialog").showModal();
}

$("#profileForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const { error } = await db.from("profiles").insert({ id: user.sub, username: data.get("username").trim().toLowerCase(), display_name: data.get("displayName").trim(), phone_number: data.get("phoneNumber").trim(), date_of_birth: data.get("dateOfBirth"), gender: data.get("gender"), privacy: data.get("privacy"), bio: data.get("bio").trim() });
  if (error) return say(error.code === "23505" ? "That username is already taken." : error.message, "error");
  if (await loadProfile()) {
    await Promise.all([loadPosts(), searchPeople()]);
    subscribeToCalls();
  }
});

$("#accountSettings")?.addEventListener("click", () => openAccountSettings().catch((error) => say(error.message, "error")));
$("#closeAccount")?.addEventListener("click", () => $("#accountDialog").close());
$("#accountForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const theme = data.get("theme");
  if (theme !== "midnight" && !profile.is_vip && !isOwner()) return say("Exclusive themes are available with VIP membership.", "error");
  const { error } = await db.from("profiles").update({ privacy: data.get("privacy"), bio: data.get("bio").trim(), theme }).eq("id", user.sub);
  if (error) return say(error.message, "error");
  Object.assign(profile, { privacy: data.get("privacy"), bio: data.get("bio").trim(), theme });
  document.body.dataset.theme = theme;
  $("#themeSelect").value = theme;
  $("#accountDialog").close();
  say("Account settings saved. ✦", "success");
});
$("#deleteMyAccount")?.addEventListener("click", async () => {
  if (!(await window.cuteConfirm("Permanently delete your account and all community content? This cannot be undone.", { title: "Delete your account?", danger: true }))) return;
  if (!(await window.cuteConfirm("This is the last check. Your profile, posts and messages will be removed.", { title: "Final confirmation", danger: true }))) return;
  try {
    const { data: { session } } = await db.auth.getSession();
    const response = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: JSON.stringify({ action: "delete-my-account" }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Account deletion failed.");
    await db.auth.signOut();
    window.location.assign("index.html");
  } catch (error) { say(error.message, "error"); }
});

$("#avatarInput")?.addEventListener("change", async (event) => {
  try {
    const avatarUrl = await uploadImage("avatars", event.target.files[0]);
    const { error } = await db.from("profiles").update({ avatar_url: avatarUrl }).eq("id", user.sub);
    if (error) throw error;
    profile.avatar_url = avatarUrl;
    $("#myAvatar").src = avatarUrl;
    say("Profile photo updated.", "success");
  } catch (error) { say(error.message, "error"); }
});

$("#themeSelect")?.addEventListener("change", async (event) => {
  const theme = event.target.value;
  if (theme !== "midnight" && !profile.is_vip && !isOwner()) { event.target.value = profile.theme || "midnight"; return say("Exclusive themes are available with VIP membership.", "error"); }
  const { error } = await db.from("profiles").update({ theme }).eq("id", user.sub);
  if (error) return say(error.message, "error");
  profile.theme = theme; document.body.dataset.theme = theme; say("Your theme has been updated. ✦", "success");
});

$("#postForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = data.get("body").trim();
    const imageUrl = await uploadImage("post-media", data.get("image"));
    if (!body && !imageUrl) throw new Error("Write a little update or choose a photo first.");
    const { error } = await db.from("posts").insert({ author_id: user.sub, body, image_url: imageUrl });
    if (error) throw error;
    form.reset();
    await loadPosts();
    say("Post published.", "success");
  } catch (error) { say(error.message, "error"); }
});

async function loadReels() {
  const { data, error } = await db.from("reels").select("id, author_id, video_url, caption, profiles!reels_author_id_fkey(id, username, display_name, avatar_url, blue_tick, gold_tick, community_role)").order("created_at", { ascending: false }).limit(18);
  if (error) throw error;
  $("#reelFeed").innerHTML = data.map((reel) => `<article class="social-card reel"><video src="${reel.video_url}" controls playsinline preload="metadata"></video><p><button type="button" class="profile-link" data-profile="${reel.profiles.id}">${escapeHtml(reel.profiles.display_name)} ${badge(reel.profiles)}</button> @${escapeHtml(reel.profiles.username)}</p><p>${escapeHtml(reel.caption)}</p>${reel.author_id === user.sub ? `<button class="follow-button" type="button" data-delete-reel="${reel.id}">Delete reel</button>` : ""}</article>`).join("");
}
$("#reelForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const form = event.currentTarget;
    const data = new FormData(form), video = data.get("video");
    if (video.size > 75 * 1024 * 1024) throw new Error("Reels must be 75 MB or smaller.");
    const videoUrl = await uploadImage("reel-media", video);
    const { error } = await db.from("reels").insert({ author_id: user.sub, video_url: videoUrl, caption: data.get("caption").trim() });
    if (error) throw error;
    form.reset(); await loadReels(); say("Reel published. ✦", "success");
  } catch (error) { say(error.message, "error"); }
});
$("#reelFeed")?.addEventListener("click", async (event) => {
  const profileButton = event.target.closest("[data-profile]"), remove = event.target.closest("[data-delete-reel]");
  try {
    if (profileButton) return openProfile(profileButton.dataset.profile);
    if (remove && await window.cuteConfirm("This reel will be removed from your feed.", { title: "Delete this reel?", danger: true })) { const { error } = await db.from("reels").delete().eq("id", remove.dataset.deleteReel).eq("author_id", user.sub); if (error) throw error; await loadReels(); }
  } catch (error) { say(error.message, "error"); }
});

$("#postFeed")?.addEventListener("click", async (event) => {
  const like = event.target.closest("[data-like]");
  const share = event.target.closest("[data-share]");
  const profileButton = event.target.closest("[data-profile]");
  const deletePost = event.target.closest("[data-delete-post]");
  const deleteComment = event.target.closest("[data-delete-comment]");
  const editComment = event.target.closest("[data-edit-comment]");
  try {
    if (profileButton) return openProfile(profileButton.dataset.profile);
    if (deletePost && await window.cuteConfirm("This post will disappear for everyone.", { title: "Delete this post?", danger: true })) { const { error } = await db.from("posts").delete().eq("id", deletePost.dataset.deletePost).eq("author_id", user.sub); if (error) throw error; return loadPosts(); }
    if (editComment) { const before = decodeURIComponent(editComment.dataset.commentBody || ""); const body = window.prompt("Edit your comment — make it lovely:", before)?.trim(); if (body === undefined || body === before) return; if (!body) return say("A comment cannot be empty.", "error"); const { error } = await db.from("comments").update({ body, updated_at: new Date().toISOString() }).eq("id", editComment.dataset.editComment).eq("author_id", user.sub); if (error) throw error; return loadPosts(); }
    if (deleteComment && await window.cuteConfirm("This comment will be removed from the conversation.", { title: "Remove this comment?", danger: true })) { const { error } = await db.from("comments").delete().eq("id", deleteComment.dataset.deleteComment); if (error) throw error; return loadPosts(); }
    if (like) {
      const postId = like.dataset.like;
      const alreadyLiked = like.classList.contains("liked");
      const { error } = alreadyLiked
        ? await db.from("post_reactions").delete().eq("post_id", postId).eq("user_id", user.sub)
        : await db.from("post_reactions").insert({ post_id: postId, user_id: user.sub });
      if (error) throw error;
      await loadPosts();
    }
    if (share) {
      const url = `${window.location.origin}${window.location.pathname}#post-${share.dataset.share}`;
      const text = share.dataset.shareText || "A lovely update from AR Community";
      if (navigator.share) await navigator.share({ title: "AR Community", text, url });
      else window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener,noreferrer");
    }
  } catch (error) { if (error.name !== "AbortError") say(error.message, "error"); }
});

$("#postFeed")?.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-comment-form]");
  if (!form) return;
  event.preventDefault();
  const input = form.querySelector("input");
  const body = input.value.trim();
  if (!body) return;
  const { error } = await db.from("comments").insert({ post_id: form.dataset.commentForm, author_id: user.sub, body });
  if (error) return say(error.message, "error");
  input.value = "";
  await loadPosts();
});

$("#peopleSearch")?.addEventListener("input", () => searchPeople($("#peopleSearch").value).catch((error) => say(error.message, "error")));
$("#peopleResults")?.addEventListener("click", (event) => {
  const follow = event.target.closest("[data-follow]");
  const message = event.target.closest("[data-message]");
  const profileButton = event.target.closest("[data-profile]");
  if (follow) setFollow(follow.dataset.follow, follow.dataset.following === "true").catch((error) => say(error.message, "error"));
  if (message) openChat(message.dataset.message, message.dataset.name).catch((error) => say(error.message, "error"));
  if (profileButton) openProfile(profileButton.dataset.profile).catch((error) => say(error.message, "error"));
});

$("#messageForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const input = form.elements.body;
  const attachment = recordedVoiceFile || form.elements.attachment.files[0];
  const mediaUrl = attachment ? await uploadImage("dm-media", attachment) : null;
  const { error } = await db.rpc("send_media_message", { recipient: activeChat.id, message_body: input.value.trim(), media_url: mediaUrl, media_type: attachment?.type || null });
  if (error) return say(error.message, "error");
  form.reset();
  recordedVoiceFile = null;
  if (voiceNoteButton) { voiceNoteButton.textContent = "🎙 Voice note"; voiceNoteButton.classList.remove("is-ready", "is-recording"); }
  await loadMessages();
});
const voiceNoteButton = document.createElement("button");
voiceNoteButton.type = "button"; voiceNoteButton.className = "follow-button"; voiceNoteButton.id = "voiceNote"; voiceNoteButton.textContent = "🎙 Voice note";
$("#voiceText")?.remove();
$("#messageForm")?.querySelector("button[type=submit]")?.before(voiceNoteButton);
let voiceRecorder = null, voiceChunks = [], recordedVoiceFile = null;
voiceNoteButton.addEventListener("click", async () => {
  try {
    if (voiceRecorder?.state === "recording") { voiceRecorder.stop(); return; }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); voiceChunks = [];
    voiceRecorder = new MediaRecorder(stream);
    voiceRecorder.ondataavailable = (event) => { if (event.data.size) voiceChunks.push(event.data); };
    voiceRecorder.onstop = () => { stream.getTracks().forEach((track) => track.stop()); const mime = voiceRecorder.mimeType || "audio/webm"; const blob = new Blob(voiceChunks, { type: mime }); recordedVoiceFile = new File([blob], "voice-note-" + Date.now() + ".webm", { type: mime }); voiceNoteButton.textContent = "✓ Voice note ready — tap Send"; voiceNoteButton.classList.remove("is-recording"); voiceNoteButton.classList.add("is-ready"); };
    voiceRecorder.start(); voiceNoteButton.textContent = "■ Stop recording"; voiceNoteButton.classList.add("is-recording");
  } catch (error) { say(error.message || "Microphone permission is required.", "error"); }
});
$("#messageShortcuts")?.addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    $("#messageForm").elements.body.value = event.target.textContent;
    $("#messageForm").elements.body.focus();
  }
});

$("#callButton")?.addEventListener("click", () => startCall(true));
$("#voiceCallButton")?.addEventListener("click", () => startCall(false));
$("#acceptCall")?.addEventListener("click", acceptCall);
$("#endCall")?.addEventListener("click", () => endCall());
$("#closeCall")?.addEventListener("click", () => endCall());
$("#logoutButton")?.addEventListener("click", () => window.logout());
$("#closeProfile")?.addEventListener("click", () => $("#profileDialog").close());
$("#profileDetails")?.addEventListener("click", (event) => {
  const message = event.target.closest("[data-message]");
  const person = event.target.closest("[data-profile]");
  if (message) { $("#profileDialog").close(); return openChat(message.dataset.message, message.dataset.name).catch((error) => say(error.message, "error")); }
  if (person) { $("#profileDialog").close(); return openProfile(person.dataset.profile).catch((error) => say(error.message, "error")); }
  const staff = event.target.closest("[data-staff-action]");
  if (staff) window.cuteConfirm(`Apply ${staff.dataset.staffAction} for this member?`, { title: "Update community role" }).then((ok) => { if (!ok) return; return db.auth.getSession().then(({ data: { session } }) => fetch("/api/staff", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: JSON.stringify({ action: staff.dataset.staffAction, id: staff.dataset.staffId }) })).then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); say("Staff action applied.", "success"); }).catch((error) => say(error.message, "error")); });
});
document.querySelector(".community-mobile-nav")?.addEventListener("click", (event) => {
  const action = event.target.closest("[data-community-action]")?.dataset.communityAction;
  if (!action) return;
  if (action === "profile") return openProfile(user.sub).catch((error) => say(error.message, "error"));
  const target = ({ feed: ".community-feed", search: "#peopleSearch", messages: ".messages-panel" })[action];
  document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (action === "search") setTimeout(() => $("#peopleSearch").focus(), 350);
});

(async () => {
  try {
    const auth = await window.arraiAuth;
    if (!auth.isAuthenticated) return window.location.assign("auth.html");
    user = auth.user;
    db = await window.createArraiSupabase();
    if (await loadProfile()) {
      await Promise.all([loadPosts(), loadReels(), searchPeople()]);
      subscribeToCalls();
      db.channel("community-live-posts")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, (payload) => {
          if (payload?.new?.author_id !== user.sub && $("#newPostToast")) $("#newPostToast").hidden = false;
        })
        .subscribe();
    }
  } catch (error) { say(error.message || "Could not load the community.", "error"); }
})();

// Composer enhancements, Feed Search, Filters & Bookmarks
$("#postBodyInput")?.addEventListener("input", (e) => {
  if ($("#postCharCount")) $("#postCharCount").textContent = `${e.target.value.length} / 500`;
});
document.querySelectorAll(".mood-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const ta = $("#postBodyInput");
    if (!ta) return;
    const tag = `[${btn.dataset.mood}] `;
    if (!ta.value.includes(tag)) ta.value = tag + ta.value;
    ta.dispatchEvent(new Event("input"));
    ta.focus();
  });
});
$("#postImageInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  const prev = $("#postImagePreview");
  if (!prev) return;
  if (file) { prev.src = URL.createObjectURL(file); prev.hidden = false; }
  else { prev.hidden = true; prev.src = ""; }
});
$("#postForm")?.addEventListener("reset", () => {
  if ($("#postImagePreview")) { $("#postImagePreview").hidden = true; $("#postImagePreview").src = ""; }
  if ($("#postCharCount")) $("#postCharCount").textContent = "0 / 500";
});
$("#feedSearchInput")?.addEventListener("input", (e) => {
  activeFeedQuery = e.target.value.trim();
  renderPostsFeed();
});
document.querySelectorAll("#feedFilterTabs [data-feed-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFeedFilter = btn.dataset.feedFilter || "all";
    document.querySelectorAll("#feedFilterTabs [data-feed-filter]").forEach((b) => b.classList.toggle("active", b === btn));
    renderPostsFeed();
  });
});
$("#refreshFeedBtn")?.addEventListener("click", async () => {
  if ($("#newPostToast")) $("#newPostToast").hidden = true;
  await Promise.all([loadPosts(), loadReels()]);
  say("Feed refreshed ✦", "success");
});
$("#newPostToast")?.addEventListener("click", async () => {
  $("#newPostToast").hidden = true;
  await loadPosts();
});
$("#postFeed")?.addEventListener("click", (e) => {
  const bm = e.target.closest("[data-bookmark]");
  if (!bm) return;
  const id = bm.dataset.bookmark;
  const saved = getSavedPosts();
  if (saved.has(id)) { saved.delete(id); window.cuteNotice?.("Removed from saved posts"); }
  else { saved.add(id); window.cuteNotice?.("Saved post! 🔖"); }
  localStorage.setItem("arrai_saved_posts", JSON.stringify([...saved]));
  renderPostsFeed();
});

$("#trendingTagsBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".trending-tag-btn");
  if (!btn) return;
  const tag = btn.dataset.tag || "";
  if ($("#feedSearchInput")) $("#feedSearchInput").value = tag;
  activeFeedQuery = tag;
  renderPostsFeed();
});

// Live Community Poll (Realtime Broadcast + Local Persistence)
const POLL_KEY = "arrai_community_poll_v1";
const POLL_VOTED_KEY = "arrai_community_poll_voted";
let activePoll = (() => {
  try {
    return JSON.parse(localStorage.getItem(POLL_KEY) || "null") || {
      id: "default-poll-1",
      question: "Which ARRAI feature do you use the most?",
      options: [
        { label: "✨ Dreamy Messages & Calls", votes: 4 },
        { label: "💳 ARRAI Wallet & Recharge", votes: 3 },
        { label: "♟️ ARRAI Chess & Games", votes: 2 },
        { label: "🎨 Pinboard & Community", votes: 5 },
      ],
    };
  } catch { return null; }
})();
let pollChannel = null;

function renderPoll() {
  const qEl = $("#pollQuestionText"), listEl = $("#pollOptionsList");
  if (!qEl || !listEl || !activePoll) return;
  qEl.textContent = activePoll.question;
  const total = activePoll.options.reduce((s, o) => s + (o.votes || 0), 0);
  const votedId = localStorage.getItem(POLL_VOTED_KEY);
  const hasVoted = votedId === activePoll.id;
  listEl.innerHTML = activePoll.options
    .map((opt, idx) => {
      const pct = total ? Math.round(((opt.votes || 0) / total) * 100) : 0;
      return `<button type="button" data-poll-opt="${idx}" style="position:relative;overflow:hidden;text-align:left;padding:8px 12px;border-radius:10px;border:1px solid rgba(56,189,248,0.28);background:rgba(15,23,42,0.75);color:#f8fafc;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
        <span style="position:absolute;inset:0 auto 0 0;width:${hasVoted ? pct : 0}%;background:rgba(56,189,248,0.18);transition:width 0.35s ease;pointer-events:none;"></span>
        <span style="position:relative;z-index:1;">${escapeHtml(opt.label)}</span>
        <small style="position:relative;z-index:1;color:var(--sky);font-weight:700;">${hasVoted ? `${pct}% (${opt.votes || 0})` : "Vote"}</small>
      </button>`;
    })
    .join("");
}
renderPoll();

function initPollRealtime() {
  if (!db || pollChannel) return;
  pollChannel = db
    .channel("community-live-poll")
    .on("broadcast", { event: "poll_sync" }, ({ payload }) => {
      if (!payload?.poll) return;
      activePoll = payload.poll;
      localStorage.setItem(POLL_KEY, JSON.stringify(activePoll));
      renderPoll();
    })
    .subscribe();
}
setTimeout(() => { if (db) initPollRealtime(); }, 1200);

$("#pollOptionsList")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-poll-opt]");
  if (!btn || !activePoll) return;
  if (localStorage.getItem(POLL_VOTED_KEY) === activePoll.id) {
    return window.cuteNotice?.("You already voted on this poll!");
  }
  const idx = Number(btn.dataset.pollOpt);
  if (!activePoll.options[idx]) return;
  activePoll.options[idx].votes = (activePoll.options[idx].votes || 0) + 1;
  localStorage.setItem(POLL_KEY, JSON.stringify(activePoll));
  localStorage.setItem(POLL_VOTED_KEY, activePoll.id);
  renderPoll();
  pollChannel?.send({ type: "broadcast", event: "poll_sync", payload: { poll: activePoll } }).catch(() => {});
  window.cuteNotice?.("Vote counted! 📊", "success");
});

$("#toggleCreatePollBtn")?.addEventListener("click", () => {
  const box = $("#pollCreateBox");
  if (box) box.hidden = !box.hidden;
});

$("#publishPollBtn")?.addEventListener("click", () => {
  const q = ($("#newPollQuestion")?.value || "").trim();
  const opts = ($("#newPollOptions")?.value || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5);
  if (!q || opts.length < 2) return say("Enter a poll question and at least 2 comma-separated options.", "error");
  activePoll = {
    id: `poll-${Date.now()}`,
    question: q,
    options: opts.map((label) => ({ label, votes: 0 })),
  };
  localStorage.setItem(POLL_KEY, JSON.stringify(activePoll));
  renderPoll();
  pollChannel?.send({ type: "broadcast", event: "poll_sync", payload: { poll: activePoll } }).catch(() => {});
  if ($("#pollCreateBox")) $("#pollCreateBox").hidden = true;
  if ($("#newPollQuestion")) $("#newPollQuestion").value = "";
  if ($("#newPollOptions")) $("#newPollOptions").value = "";
  say("Live Community Poll launched! 📊", "success");
});

// Live Community Lounge (Realtime Shoutbox)
const LOUNGE_KEY = "arrai_community_lounge_v1";
let loungeMessages = (() => {
  try { return JSON.parse(localStorage.getItem(LOUNGE_KEY) || "[]").slice(-20); } catch { return []; }
})();
let loungeChannel = null;

function renderLounge() {
  const feed = $("#loungeFeed");
  if (!feed) return;
  feed.innerHTML = loungeMessages.length
    ? loungeMessages
        .map(
          (m) => `<div style="padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.65);border:1px solid rgba(148,163,184,0.14);">
            <strong style="color:var(--sky);">${escapeHtml(m.name)}</strong>
            <small style="color:var(--muted);margin-left:4px;">${new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>
            <div style="color:#e2e8f0;margin-top:2px;">${escapeHtml(m.text)}</div>
          </div>`,
        )
        .join("")
    : '<p class="empty-state" style="margin:0;">Say hi in the live lounge!</p>';
  feed.scrollTop = feed.scrollHeight;
}
renderLounge();

function initLoungeRealtime() {
  if (!db || loungeChannel) return;
  loungeChannel = db
    .channel("community-live-lounge")
    .on("broadcast", { event: "shout" }, ({ payload }) => {
      if (!payload?.text) return;
      loungeMessages = [...loungeMessages.slice(-19), payload];
      localStorage.setItem(LOUNGE_KEY, JSON.stringify(loungeMessages));
      renderLounge();
    })
    .subscribe();
}
setTimeout(() => { if (db) initLoungeRealtime(); }, 1300);

$("#loungeForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = $("#loungeInput");
  const text = (inp?.value || "").trim();
  if (!text) return;
  const msg = {
    name: profile?.display_name || user?.name || "Member",
    text,
    ts: Date.now(),
  };
  loungeMessages = [...loungeMessages.slice(-19), msg];
  localStorage.setItem(LOUNGE_KEY, JSON.stringify(loungeMessages));
  renderLounge();
  loungeChannel?.send({ type: "broadcast", event: "shout", payload: msg }).catch(() => {});
  if (inp) inp.value = "";
});

// Masti & Fun Zone (Desi Roasts, Truth/Dare, Party Emoji Rain)
const MASTI_ROASTS = [
  "Bhai tera Wi-Fi itna slow hai ki 'Loading...' bhi bore ho gaya 💀",
  "Itna serious mat ho yaar, ARRAI pe aaye ho, thodi masti toh banti hai 🔥",
  "Tumhara typing speed dekh ke lagta hai keyboard se maafi maang rahe ho 😂",
  "Aaj ka mood: 100% bakchodi, 0% stress ⚡",
  "Jo log 'seen' pe chhod dete hain, unka alag hi VIP garud puran mein chapter hai 😭",
  "Bhai tu legend nahi, ultra-pro max myth hai 👑",
];
const MASTI_DARES = [
  "🎯 Dare: Live Lounge mein apna favourite emoji 3 baar drop karo!",
  "💬 Truth: Last time kis ko stalk kiya tha Community pe? 👀",
  "🎯 Dare: Ek funny post daalo bina kuch soche abhi! 🔥",
  "💬 Truth: ARRAI pe sabse mast feature kaunsa lagta hai?",
  "🎯 Dare: Kisi ek random member ko DM mein 'Hey Legend!' bhejo ⚡",
];
const MASTI_LOVES = [
  "Tumhare bina notifications bhi adhure lagte hain, bas ek 'Hey' bhej do ❤️✨",
  "Chand taare toh sab tod laate hain, hum toh tumhare liye dark mode mein bug fix kar dein 💻💘",
  "Aankhon mein sapne aur dil mein sirf ARRAI ki yaadein — pure vibe! 🌸❤️",
  "Pyar wahi hai jo bina 'typing...' dekhe bhi samajh jaaye 😍✨",
  "Duniya bhar ki bheed mein ek hi notification chahiye — tumhara naam 💫💖",
];
const MASTI_CHAI = [
  "☕ Chai Topic: Tapri ki cutting chai vs ghar ki adrak wali chai — asli winner kaun?",
  "☕ Late Night Gupshup: Raat ke 1 baje chai + dost + random baatein = pure therapy ✨",
  "☕ Chai Debate: Chai ke saath Parle-G, Samosa, ya sirf overthinking? 😂",
  "☕ Chai Poll: Subah ki pehli chai ke bina dimaag boot hota hai kya? 🔌",
  "☕ Chai Vibe: Barish ho ya coding, ek cup garma-garam chai sab fix kar deti hai ❤️",
];
const MASTI_BUGS = [
  "🐛 Bug nahi hai bhai, yeh ARRAI ka undocumented VIP feature hai 💀",
  "🐛 Code chal raha hai toh haath mat laga — warna chalti gaadi puncture ho jayegi 😂",
  "🐛 Developer rule #1: Local pe chal raha tha, server pe jaake attitude dikha raha hai 😭",
  "🐛 Error 404: Neend not found, sirf bugs aur chai found! ☕🔥",
  "🐛 Jab kuch samajh na aaye toh Ctrl+S dabao aur Bhagwan ka naam lo 🙏🚀",
];
let lastMastiLine = "";

$("#mastiRoastBtn")?.addEventListener("click", () => {
  lastMastiLine = MASTI_ROASTS[Math.floor(Math.random() * MASTI_ROASTS.length)];
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});
$("#mastiLoveBtn")?.addEventListener("click", () => {
  lastMastiLine = MASTI_LOVES[Math.floor(Math.random() * MASTI_LOVES.length)];
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});
$("#mastiChaiBtn")?.addEventListener("click", () => {
  lastMastiLine = MASTI_CHAI[Math.floor(Math.random() * MASTI_CHAI.length)];
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});
$("#mastiBugBtn")?.addEventListener("click", () => {
  lastMastiLine = MASTI_BUGS[Math.floor(Math.random() * MASTI_BUGS.length)];
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});

// Live Net Speed & Ping Tester
let lastSpeedText = "";
$("#runNetSpeedBtn")?.addEventListener("click", async () => {
  const out = $("#netSpeedOut"), flexBtn = $("#shareNetSpeedBtn");
  if (out) out.textContent = "Testing ping & download speed… ⏳";
  try {
    const t0 = performance.now();
    const res = await fetch(`/manifest.webmanifest?t=${Date.now()}`, { cache: "no-store" });
    const blob = await res.blob();
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const connDown = navigator.connection?.downlink;
    const estMbps = connDown ? connDown.toFixed(1) : Math.max(0.5, ((blob.size * 8) / (ms * 1000))).toFixed(1);
    const verdict = ms < 120 ? "🚀 Rocket Speed!" : ms < 350 ? "⚡ Mast Chal Raha Hai!" : "🐢 Chai peene jitna time hai!";
    lastSpeedText = `📶 Ping: ${ms}ms · ~${estMbps} Mbps — ${verdict}`;
    if (out) out.textContent = lastSpeedText;
    if (flexBtn) flexBtn.hidden = false;
  } catch {
    if (out) out.textContent = "📶 Offline or network blocked — check your Wi-Fi! 💀";
  }
});
$("#shareNetSpeedBtn")?.addEventListener("click", () => {
  if (!lastSpeedText) return;
  if ($("#loungeInput")) $("#loungeInput").value = lastSpeedText;
  $("#loungeForm")?.dispatchEvent(new Event("submit", { cancelable: true }));
});

// Post Quick Emoji Reactions
$("#postFeed")?.addEventListener("click", (e) => {
  const rxBtn = e.target.closest("[data-emo-react]");
  if (!rxBtn) return;
  const pid = rxBtn.dataset.emoReact, emo = rxBtn.dataset.emo;
  const map = getEmojiReacts();
  map[pid] ||= {};
  map[pid][emo] = (map[pid][emo] || 0) + 1;
  localStorage.setItem("arrai_post_reacts_v1", JSON.stringify(map));
  renderPostsFeed();
});

// Daily Vibe Streak & Points
const STREAK_KEY = "arrai_vibe_streak_v1";
const renderStreak = () => {
  const st = (() => { try { return JSON.parse(localStorage.getItem(STREAK_KEY) || "null") || { days: 0, pts: 0, lastDay: "" }; } catch { return { days: 0, pts: 0, lastDay: "" }; } })();
  if ($("#streakDaysBadge")) $("#streakDaysBadge").textContent = `${st.days} Day${st.days === 1 ? "" : "s"}`;
  if ($("#streakPointsOut")) $("#streakPointsOut").textContent = `Vibe Points: ${st.pts} pts`;
  const today = new Date().toDateString();
  const btn = $("#claimStreakBtn");
  if (btn) {
    btn.disabled = st.lastDay === today;
    btn.textContent = st.lastDay === today ? "✅ Claimed Today!" : "✨ Claim Today's +10 Vibe Pts";
  }
};
renderStreak();
$("#claimStreakBtn")?.addEventListener("click", () => {
  const st = (() => { try { return JSON.parse(localStorage.getItem(STREAK_KEY) || "null") || { days: 0, pts: 0, lastDay: "" }; } catch { return { days: 0, pts: 0, lastDay: "" }; } })();
  const today = new Date().toDateString();
  if (st.lastDay === today) return;
  const yest = new Date(Date.now() - 86400000).toDateString();
  st.days = st.lastDay === yest ? st.days + 1 : 1;
  st.pts += 10;
  st.lastDay = today;
  localStorage.setItem(STREAK_KEY, JSON.stringify(st));
  renderStreak();
  $("#mastiPartyBtn")?.click();
  window.cuteNotice?.(`+10 Vibe Points! 🔥 ${st.days}-day streak!`, "success");
});

// Lucky Roll in Masti & Fun Zone
$("#mastiDiceBtn")?.addEventListener("click", () => {
  const n = 1 + Math.floor(Math.random() * 6);
  const vibes = ["😴 Chill Mode", "☕ Chai Break", "🔥 Beast Mode", "😂 Full Masti", "💻 Coding Flow", "👑 VIP Luck!"];
  lastMastiLine = `🎲 Rolled a ${n}! Today's vibe: ${vibes[n - 1]}`;
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});

// 24h Community Status / Stories Strip
const STORIES_KEY = "arrai_community_stories_v1";
const loadStoriesList = () => {
  try {
    const now = Date.now();
    return JSON.parse(localStorage.getItem(STORIES_KEY) || "[]").filter((s) => now - s.ts < 86400000);
  } catch { return []; }
};
let activeStories = loadStoriesList();
let storiesChannel = null;

function renderStoriesStrip() {
  const strip = $("#storiesStrip");
  if (!strip) return;
  strip.innerHTML = activeStories.length
    ? activeStories
        .map(
          (s, idx) => `<button type="button" data-view-story="${idx}" style="display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px solid rgba(244,114,182,0.45);background:rgba(131,24,67,0.2);color:#fce7f3;font-size:0.76rem;cursor:pointer;white-space:nowrap;">
            <span>✨</span><span>${escapeHtml(s.name)}</span>
          </button>`,
        )
        .join("")
    : `<small style="color:var(--muted);font-size:0.76rem;">No active 24h statuses yet — add yours!</small>`;
}
renderStoriesStrip();

setTimeout(() => {
  if (!db || storiesChannel) return;
  storiesChannel = db
    .channel("community-live-stories")
    .on("broadcast", { event: "story" }, ({ payload }) => {
      if (!payload?.text) return;
      activeStories = [payload, ...activeStories.filter((s) => s.name !== payload.name)].slice(0, 15);
      localStorage.setItem(STORIES_KEY, JSON.stringify(activeStories));
      renderStoriesStrip();
    })
    .subscribe();
}, 1400);

$("#addStoryBtn")?.addEventListener("click", () => {
  const text = window.prompt("Post a 24-hour Community status (e.g. 'Coding + Chai ☕'):");
  if (!text || !text.trim()) return;
  const item = { name: profile?.display_name || user?.name || "Member", text: text.trim().slice(0, 120), ts: Date.now() };
  activeStories = [item, ...activeStories.filter((s) => s.name !== item.name)].slice(0, 15);
  localStorage.setItem(STORIES_KEY, JSON.stringify(activeStories));
  renderStoriesStrip();
  storiesChannel?.send({ type: "broadcast", event: "story", payload: item }).catch(() => {});
  window.cuteNotice?.("24h Status posted! ✨", "success");
});

$("#storiesStrip")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-view-story]");
  if (!btn) return;
  const st = activeStories[Number(btn.dataset.viewStory)];
  if (st) window.cuteNotice?.(`${st.name}: "${st.text}"`, "info");
});

// Coin Toss & RPS vs ARRAI Bot
$("#mastiCoinBtn")?.addEventListener("click", () => {
  const side = Math.random() < 0.5 ? "👑 Heads (Chit)" : "⚡ Tails (Pat)";
  lastMastiLine = `🪙 Coin Toss: ${side}!`;
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});
$("#mastiRpsBtn")?.addEventListener("click", () => {
  const moves = ["✊ Rock", "✋ Paper", "✌️ Scissors"];
  const you = Math.floor(Math.random() * 3), bot = Math.floor(Math.random() * 3);
  const res = you === bot ? "🤝 Draw!" : (you - bot + 3) % 3 === 1 ? "🏆 You Win!" : "🤖 ARRAI Bot Wins!";
  lastMastiLine = `${moves[you]} vs ${moves[bot]} — ${res}`;
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});

// Personal Profile Vibe Badge Switcher
const MY_VIBE_KEY = "arrai_my_vibe_v1";
const VIBES_LIST = ["✨ Vibing", "💻 Coding", "☕ Chai Time", "🎮 Gaming", "🎧 Music Mode", "🔥 Hustling"];
const moodBtn = $("#myMoodStatusBtn");
if (moodBtn) {
  const savedVibe = localStorage.getItem(MY_VIBE_KEY);
  if (savedVibe) moodBtn.textContent = savedVibe;
  moodBtn.addEventListener("click", () => {
    const cur = moodBtn.textContent;
    const idx = VIBES_LIST.indexOf(cur);
    const next = VIBES_LIST[(idx + 1) % VIBES_LIST.length];
    moodBtn.textContent = next;
    localStorage.setItem(MY_VIBE_KEY, next);
  });
}

// Quick Guess 1-10 Mini Game
$("#mastiGuessBtn")?.addEventListener("click", () => {
  const guess = Number(window.prompt("Guess a lucky number between 1 and 10:"));
  if (!guess || guess < 1 || guess > 10) return;
  const secret = 1 + Math.floor(Math.random() * 10);
  lastMastiLine = guess === secret ? `🎯 Spot on! Both picked ${secret} — Legend! 👑` : `🎲 You guessed ${guess}, bot picked ${secret}!`;
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});

// Late-Night Rain Ambient Synth (Web Audio API)
let rainCtx = null, rainNode = null;
$("#lofiToggleBtn")?.addEventListener("click", (e) => {
  const btn = e.currentTarget;
  if (rainNode) {
    try { rainNode.stop(); rainCtx?.close(); } catch {}
    rainNode = null; rainCtx = null;
    btn.textContent = "▶ Play";
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return say("Audio synth not supported.", "error");
  rainCtx = new AC();
  const buf = rainCtx.createBuffer(1, rainCtx.sampleRate * 2, rainCtx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const w = Math.random() * 2 - 1;
    data[i] = (last + 0.02 * w) / 1.02;
    last = data[i];
    data[i] *= 0.25;
  }
  rainNode = rainCtx.createBufferSource();
  rainNode.buffer = buf;
  rainNode.loop = true;
  rainNode.connect(rainCtx.destination);
  rainNode.start();
  btn.textContent = "⏸ Stop";
});

// Quick Brain Teaser in Masti & Fun Zone
$("#mastiQuizBtn")?.addEventListener("click", () => {
  const a = 12 + Math.floor(Math.random() * 25), b = 7 + Math.floor(Math.random() * 18);
  const ans = Number(window.prompt(`🧠 Quick Brain Teaser: What is ${a} + ${b}?`));
  if (Number.isNaN(ans)) return;
  lastMastiLine = ans === a + b ? `🧠 Correct! ${a} + ${b} = ${ans} — Sharp mind! ⚡` : `🧠 Close! ${a} + ${b} = ${a + b} (you said ${ans}) 😂`;
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});

// Auto-Saving Quick Scratchpad
const NOTE_KEY = "arrai_community_note_v1";
const scratch = $("#communityScratchInput");
if (scratch) {
  try { scratch.value = localStorage.getItem(NOTE_KEY) || ""; } catch {}
  scratch.addEventListener("input", () => {
    try { localStorage.setItem(NOTE_KEY, scratch.value); } catch {}
  });
}
$("#noteToPostBtn")?.addEventListener("click", () => {
  if (!scratch?.value.trim()) return window.cuteNotice?.("Write a note first!");
  const ta = $("#postBodyInput");
  if (ta) {
    ta.value = scratch.value.trim();
    ta.dispatchEvent(new Event("input"));
    ta.scrollIntoView({ behavior: "smooth", block: "center" });
    ta.focus();
  }
});

// Feed Text Size Comfort Toggle
let largeFeedText = false;
$("#feedTextSizeBtn")?.addEventListener("click", (e) => {
  largeFeedText = !largeFeedText;
  const feed = $("#postFeed");
  if (feed) feed.style.fontSize = largeFeedText ? "1.08rem" : "";
  e.currentTarget.textContent = largeFeedText ? "Aa+" : "Aa";
});

// Reflex Speed Test in Masti & Fun Zone
let reflexState = "idle", reflexStart = 0, reflexTimer = null;
$("#mastiReflexBtn")?.addEventListener("click", (e) => {
  const btn = e.currentTarget;
  if (reflexState === "idle") {
    reflexState = "waiting";
    btn.textContent = "⏳ Wait…";
    if ($("#mastiOutput")) $("#mastiOutput").textContent = "Wait for GREEN… then tap again!";
    reflexTimer = setTimeout(() => {
      reflexState = "ready";
      reflexStart = performance.now();
      btn.textContent = "🟢 TAP NOW!";
    }, 1200 + Math.random() * 2000);
  } else if (reflexState === "waiting") {
    clearTimeout(reflexTimer);
    reflexState = "idle";
    btn.textContent = "⚡ Reflex Test";
    if ($("#mastiOutput")) $("#mastiOutput").textContent = "😅 Too early! Wait for green next time.";
  } else if (reflexState === "ready") {
    const ms = Math.round(performance.now() - reflexStart);
    reflexState = "idle";
    btn.textContent = "⚡ Reflex Test";
    lastMastiLine = `⚡ My Reflex Speed: ${ms}ms ${ms < 260 ? "— Pro Gamer! 🔥" : "— Solid! 🎯"}`;
    if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
  }
});
$("#postVoiceBtn")?.addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return say("Voice dictation is not supported in this browser.", "error");
  const rec = new SR();
  rec.lang = "en-IN";
  say("Listening… speak your Community update 🎙️", "info");
  rec.onresult = (ev) => {
    const ta = $("#postBodyInput");
    const txt = ev.results?.[0]?.[0]?.transcript || "";
    if (ta && txt) {
      ta.value += (ta.value ? " " : "") + txt;
      ta.dispatchEvent(new Event("input"));
    }
    say("Voice added to your post! ✦", "success");
  };
  rec.onerror = () => say("Could not capture voice. Try again.", "error");
  rec.start();
});
$("#mastiDareBtn")?.addEventListener("click", () => {
  lastMastiLine = MASTI_DARES[Math.floor(Math.random() * MASTI_DARES.length)];
  if ($("#mastiOutput")) $("#mastiOutput").textContent = lastMastiLine;
});
$("#mastiDropLoungeBtn")?.addEventListener("click", () => {
  if (!lastMastiLine) lastMastiLine = MASTI_ROASTS[0];
  if ($("#loungeInput")) $("#loungeInput").value = lastMastiLine;
  $("#loungeForm")?.dispatchEvent(new Event("submit", { cancelable: true }));
});
$("#mastiPartyBtn")?.addEventListener("click", () => {
  const emojis = ["🎉", "🔥", "✨", "🚀", "❤️", "😂", "👑"];
  for (let i = 0; i < 22; i++) {
    const el = document.createElement("span");
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.cssText = `position:fixed;left:${Math.random() * 95}vw;top:-30px;font-size:${18 + Math.random() * 18}px;z-index:99999;pointer-events:none;transition:transform ${1.6 + Math.random() * 1.2}s ease-in, opacity 1.8s ease;`;
    document.body.append(el);
    requestAnimationFrame(() => {
      el.style.transform = `translateY(105vh) rotate(${Math.random() * 360}deg)`;
      el.style.opacity = "0";
    });
    setTimeout(() => el.remove(), 3000);
  }
});
