/* ==========================================================================
   SkillSwap Student Dashboard JavaScript
   Reads saved student profile, incoming requests, and outgoing requests from
   localStorage. Computes real match suggestions and statistics without
   fabricating data when localStorage is empty.
   ========================================================================== */

const PROFILE_KEY = "skillswap_student_profile";
const INCOMING_KEY = "skillswap_incoming_requests";
const OUTGOING_KEY = "skillswap_outgoing_requests";
const MATCH_REQUESTS_KEY = "skillswap_demo_swap_requests";

// Demo student profiles used by matches.html so dashboard match counts stay consistent
const DEMO_PROFILES = [
  {
    id: "demo-aarav",
    name: "Aarav Mehta",
    college: "National Institute of Technology",
    teachSkills: ["UI/UX Figma", "Photography", "HTML & CSS"],
    learnSkills: ["Python", "Data Analysis"],
  },
  {
    id: "demo-maya",
    name: "Maya Lin",
    college: "Pacific Crest University",
    teachSkills: ["Acoustic Guitar", "Video Editing"],
    learnSkills: ["HTML & CSS", "JavaScript", "Photography"],
  },
  {
    id: "demo-liam",
    name: "Liam O’Connor",
    college: "Metro Engineering College",
    teachSkills: ["Calculus & Math", "Excel Modeling", "Data Analysis"],
    learnSkills: ["Public Speaking", "Spanish"],
  },
  {
    id: "demo-sofia",
    name: "Sofia Alvarez",
    college: "Lakeside Liberal Arts College",
    teachSkills: ["Spanish", "Public Speaking"],
    learnSkills: ["Python", "UI/UX Figma", "Excel Modeling"],
  },
  {
    id: "demo-noah",
    name: "Noah Carter",
    college: "State Institute of Technology",
    teachSkills: ["Python", "JavaScript", "HTML & CSS"],
    learnSkills: ["Acoustic Guitar", "Video Editing", "Calculus & Math"],
  },
  {
    id: "demo-zara",
    name: "Zara Khan",
    college: "Harbor Design Academy",
    teachSkills: ["Video Editing", "Photography", "UI/UX Figma"],
    learnSkills: ["JavaScript", "Public Speaking", "Python"],
  },
];

let studentProfile = null;
let incomingRequests = [];
let outgoingRequests = [];
let matchPageRequests = [];

document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  initSidebarNavigation();
  initSettingsControls();
  loadAllLocalStorageData();
  renderDashboard();
  setCurrentYear();
});

/* --------------------------------------------------------------------------
   1. Top Navbar & Mobile Menu Toggle
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById("navbar");
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");

  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 10);
  });

  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.classList.toggle("active", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* --------------------------------------------------------------------------
   2. Sidebar Navigation & Mobile Drawer
   -------------------------------------------------------------------------- */
function initSidebarNavigation() {
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebar = document.getElementById("dashboard-sidebar");
  const sidebarLinks = document.querySelectorAll(".sidebar-link");

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", () => {
      const isOpen = sidebar.classList.toggle("open");
      sidebarToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  sidebarLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const href = link.getAttribute("href") || "";
      if (href.startsWith("#")) {
        sidebarLinks.forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
      }

      if (sidebar) {
        sidebar.classList.remove("open");
      }
      if (sidebarToggle) {
        sidebarToggle.setAttribute("aria-expanded", "false");
      }
    });
  });
}

/* --------------------------------------------------------------------------
   3. Read Real Data from localStorage (No Fabricated Statistics)
   -------------------------------------------------------------------------- */
function safeParseJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function normalizeProfile(profile) {
  if (!profile || typeof profile !== "object" || !profile.fullName) {
    return null;
  }
  return {
    ...profile,
    teachSkills: Array.isArray(profile.teachSkills) ? profile.teachSkills : [],
    learnSkills: Array.isArray(profile.learnSkills) ? profile.learnSkills : [],
    availableDays: Array.isArray(profile.availableDays)
      ? profile.availableDays
      : [],
    availableTimes: Array.isArray(profile.availableTimes)
      ? profile.availableTimes
      : [],
  };
}

function loadAllLocalStorageData() {
  studentProfile = normalizeProfile(safeParseJSON(PROFILE_KEY, null));

  const incoming = safeParseJSON(INCOMING_KEY, []);
  incomingRequests = Array.isArray(incoming)
    ? incoming.filter((r) => r && typeof r === "object" && r.studentName)
    : [];

  const outgoing = safeParseJSON(OUTGOING_KEY, []);
  outgoingRequests = Array.isArray(outgoing)
    ? outgoing.filter((r) => r && typeof r === "object" && r.studentName)
    : [];

  const matchReqIds = safeParseJSON(MATCH_REQUESTS_KEY, []);
  matchPageRequests = Array.isArray(matchReqIds) ? matchReqIds : [];
}

/* --------------------------------------------------------------------------
   4. Match Scoring Helper (Matches js/matches.js Formula)
   -------------------------------------------------------------------------- */
function skillsMatch(skillA, skillB) {
  const a = String(skillA || "").trim().toLowerCase();
  const b = String(skillB || "").trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 3 && b.length >= 3) {
    return a.includes(b) || b.includes(a);
  }
  return false;
}

function getComputedMatches() {
  if (!studentProfile) return [];

  const userLearn = studentProfile.learnSkills || [];
  const userTeach = studentProfile.teachSkills || [];

  return DEMO_PROFILES.map((demo) => {
    const matchedLearn = userLearn.filter((uSkill) =>
      demo.teachSkills.some((dSkill) => skillsMatch(uSkill, dSkill))
    );
    const matchedTeach = userTeach.filter((uSkill) =>
      demo.learnSkills.some((dSkill) => skillsMatch(uSkill, dSkill))
    );

    const learnPts = userLearn.length
      ? Math.round((matchedLearn.length / userLearn.length) * 45)
      : 0;
    const teachPts = userTeach.length
      ? Math.round((matchedTeach.length / userTeach.length) * 45)
      : 0;
    const isMutual = matchedLearn.length > 0 && matchedTeach.length > 0;
    const score = Math.min(100, learnPts + teachPts + (isMutual ? 10 : 0));

    return {
      demo,
      score,
      isMutual,
      matchedLearn,
      matchedTeach,
    };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

function getCombinedSentRequests() {
  const items = outgoingRequests.map((req) => ({
    id: req.id,
    studentName: req.studentName,
    college: req.college,
    desiredSkill: req.desiredSkill,
    offeredSkill: req.offeredSkill,
    status: req.status || "Pending",
    source: "Discover",
    timeLabel: req.createdAt || "Saved locally",
  }));

  // Also surface demo requests saved from matches.html without duplicating same student name
  matchPageRequests.forEach((demoId) => {
    const demo = DEMO_PROFILES.find((d) => d.id === demoId);
    if (!demo) return;
    const alreadyInOutgoing = items.some(
      (existing) => existing.studentName === demo.name
    );
    if (!alreadyInOutgoing) {
      items.push({
        id: demo.id,
        studentName: demo.name,
        college: demo.college,
        desiredSkill: demo.teachSkills[0],
        offeredSkill:
          studentProfile && studentProfile.teachSkills && studentProfile.teachSkills[0]
            ? studentProfile.teachSkills[0]
            : demo.learnSkills[0],
        status: "Pending",
        source: "Matches",
        timeLabel: "Saved from Matches",
      });
    }
  });

  return items;
}

/* --------------------------------------------------------------------------
   5. Render Entire Dashboard
   -------------------------------------------------------------------------- */
function renderDashboard() {
  const computedMatches = getComputedMatches();
  const sentRequests = getCombinedSentRequests();
  const acceptedIncoming = incomingRequests.filter(
    (req) => req.status === "Accepted"
  );
  const acceptedSent = sentRequests.filter((req) => req.status === "Accepted");
  const allAccepted = [
    ...acceptedIncoming.map((r) => ({ ...r, direction: "Incoming" })),
    ...acceptedSent.map((r) => ({ ...r, direction: "Sent" })),
  ];

  renderWelcomeSection();
  renderStatistics(computedMatches, allAccepted);
  renderSidebarCounts(computedMatches.length, sentRequests.length, allAccepted.length);
  renderProfileAndSkills();
  renderRecentActivity(computedMatches, sentRequests, allAccepted);
  renderIncomingPanel();
  renderSentPanel(sentRequests);
  renderAcceptedPanel(allAccepted);
  renderSettingsStatus(sentRequests.length);
}

function renderWelcomeSection() {
  const welcomeHeading = document.getElementById("welcome-heading");
  const welcomeSub = document.getElementById("welcome-subheading");
  const statusPill = document.getElementById("welcome-status-pill");
  const emptyCallout = document.getElementById("welcome-empty-callout");
  const quickProfileBtn = document.getElementById("quick-profile-btn");
  const sidebarTag = document.getElementById("sidebar-student-tag");

  if (!studentProfile) {
    statusPill.textContent = "No Saved Profile";
    welcomeHeading.textContent = "Welcome to SkillSwap!";
    welcomeSub.textContent =
      "Create your student profile to track your skills, smart demo matches, and campus swap requests.";
    emptyCallout.hidden = false;
    quickProfileBtn.textContent = "Create Profile";
    sidebarTag.textContent = "Not Registered";
    return;
  }

  statusPill.textContent = "Profile Active";
  welcomeHeading.textContent = `Welcome back, ${studentProfile.fullName}!`;
  welcomeSub.textContent = `${studentProfile.department} • ${studentProfile.yearOfStudy} • ${studentProfile.college}`;
  emptyCallout.hidden = true;
  quickProfileBtn.textContent = "Edit Profile";
  sidebarTag.textContent = studentProfile.fullName;
}

function renderStatistics(computedMatches, allAccepted) {
  // 1. Total Skills
  const totalSkillsEl = document.getElementById("stat-total-skills");
  const skillsSubEl = document.getElementById("stat-skills-sub");
  if (studentProfile) {
    const teachCount = (studentProfile.teachSkills || []).length;
    const learnCount = (studentProfile.learnSkills || []).length;
    totalSkillsEl.textContent = teachCount + learnCount;
    skillsSubEl.textContent = `${teachCount} teach • ${learnCount} learn`;
  } else {
    totalSkillsEl.textContent = "0";
    skillsSubEl.textContent = "No profile saved yet";
  }

  // 2. Total Matches
  const totalMatchesEl = document.getElementById("stat-total-matches");
  const matchesSubEl = document.getElementById("stat-matches-sub");
  if (studentProfile) {
    const mutualCount = computedMatches.filter((m) => m.isMutual).length;
    const oneWayCount = computedMatches.length - mutualCount;
    totalMatchesEl.textContent = computedMatches.length;
    matchesSubEl.textContent = `${mutualCount} mutual • ${oneWayCount} one-way (demo)`;
  } else {
    totalMatchesEl.textContent = "0";
    matchesSubEl.textContent = "Register to calculate matches";
  }

  // 3. Incoming Requests
  const incomingEl = document.getElementById("stat-incoming-requests");
  const incomingSubEl = document.getElementById("stat-incoming-sub");
  const pendingIncoming = incomingRequests.filter(
    (r) => r.status === "Pending"
  ).length;
  incomingEl.textContent = incomingRequests.length;
  incomingSubEl.textContent =
    incomingRequests.length > 0
      ? `${pendingIncoming} pending review`
      : "No incoming requests saved";

  // 4. Accepted Swaps
  const acceptedEl = document.getElementById("stat-accepted-swaps");
  const acceptedSubEl = document.getElementById("stat-accepted-sub");
  acceptedEl.textContent = allAccepted.length;
  acceptedSubEl.textContent =
    allAccepted.length > 0
      ? `${allAccepted.length} active demo swap${allAccepted.length === 1 ? "" : "s"}`
      : "No accepted swaps yet";
}

function renderSidebarCounts(matchCount, sentCount, acceptedCount) {
  document.getElementById("sidebar-matches-count").textContent = matchCount;
  document.getElementById("sidebar-incoming-count").textContent =
    incomingRequests.length;
  document.getElementById("sidebar-sent-count").textContent = sentCount;
  document.getElementById("sidebar-accepted-count").textContent = acceptedCount;
}

function renderProfileAndSkills() {
  const profileEmpty = document.getElementById("dash-profile-empty");
  const profileDetails = document.getElementById("dash-profile-details");
  const skillsEmpty = document.getElementById("dash-skills-empty");
  const skillsDetails = document.getElementById("dash-skills-details");
  const profileLink = document.getElementById("profile-section-link");

  if (!studentProfile) {
    profileEmpty.hidden = false;
    profileDetails.hidden = true;
    skillsEmpty.hidden = false;
    skillsDetails.hidden = true;
    profileLink.textContent = "Create Profile →";
    return;
  }

  profileEmpty.hidden = true;
  profileDetails.hidden = false;
  skillsEmpty.hidden = true;
  skillsDetails.hidden = false;
  profileLink.textContent = "Edit Profile →";

  document.getElementById("dash-avatar").textContent = getInitials(
    studentProfile.fullName
  );
  document.getElementById("dash-name").textContent = studentProfile.fullName;
  document.getElementById(
    "dash-academic"
  ).textContent = `${studentProfile.department} • ${studentProfile.yearOfStudy}`;
  document.getElementById("dash-college").textContent = studentProfile.college;
  document.getElementById("dash-email").textContent = studentProfile.email;

  renderTags("dash-days", studentProfile.availableDays || [], "tag tag-day");
  renderTags("dash-times", studentProfile.availableTimes || [], "tag tag-time");
  renderTags("dash-teach-skills", studentProfile.teachSkills || [], "tag tag-teach");
  renderTags("dash-learn-skills", studentProfile.learnSkills || [], "tag tag-learn");
}

function renderRecentActivity(computedMatches, sentRequests, allAccepted) {
  // 1. Recent Match Suggestions
  const matchesList = document.getElementById("recent-matches-list");
  matchesList.innerHTML = "";
  if (!studentProfile) {
    matchesList.appendChild(
      createEmptyActivityItem(
        "Register your profile to preview top demo skill matches.",
        "register.html",
        "Create Profile"
      )
    );
  } else if (computedMatches.length === 0) {
    matchesList.appendChild(
      createEmptyActivityItem(
        "No matching demo profiles found for your current skills.",
        "matches.html",
        "View Matches"
      )
    );
  } else {
    computedMatches.slice(0, 3).forEach((item) => {
      const card = document.createElement("div");
      card.className = "activity-item";

      const title = document.createElement("strong");
      title.textContent = `${item.demo.name} (${item.score}% Match)`;

      const meta = document.createElement("span");
      meta.textContent = item.isMutual
        ? `Mutual Swap • Teaches ${item.matchedLearn.join(", ")}`
        : `Demo Match • ${item.demo.college}`;

      card.append(title, meta);
      matchesList.appendChild(card);
    });
  }

  // 2. Recent Swap Requests
  const requestsList = document.getElementById("recent-requests-list");
  requestsList.innerHTML = "";
  const combinedRecent = [
    ...sentRequests.map((r) => ({
      title: `Sent to ${r.studentName}`,
      meta: `${r.desiredSkill} • ${r.status}`,
      status: r.status,
    })),
    ...incomingRequests.map((r) => ({
      title: `From ${r.studentName}`,
      meta: `${r.offeringSkill} ↔ ${r.requestingSkill}`,
      status: r.status,
    })),
  ];

  if (combinedRecent.length === 0) {
    requestsList.appendChild(
      createEmptyActivityItem(
        "No swap requests found in localStorage yet.",
        "discover.html",
        "Find Students"
      )
    );
  } else {
    combinedRecent.slice(0, 3).forEach((entry) => {
      const card = document.createElement("div");
      card.className = "activity-item";

      const row = document.createElement("div");
      row.className = "activity-item-top";

      const title = document.createElement("strong");
      title.textContent = entry.title;

      const badge = createStatusBadge(entry.status);
      row.append(title, badge);

      const meta = document.createElement("span");
      meta.textContent = entry.meta;

      card.append(row, meta);
      requestsList.appendChild(card);
    });
  }

  // 3. Accepted Requests
  const acceptedList = document.getElementById("recent-accepted-list");
  acceptedList.innerHTML = "";
  if (allAccepted.length === 0) {
    acceptedList.appendChild(
      createEmptyActivityItem(
        "No accepted requests yet. Accept an incoming request to see it here.",
        "discover.html#incoming-requests",
        "Review Requests"
      )
    );
  } else {
    allAccepted.slice(0, 3).forEach((entry) => {
      const card = document.createElement("div");
      card.className = "activity-item";

      const row = document.createElement("div");
      row.className = "activity-item-top";

      const title = document.createElement("strong");
      title.textContent = entry.studentName;

      const badge = createStatusBadge("Accepted");
      row.append(title, badge);

      const meta = document.createElement("span");
      meta.textContent =
        entry.direction === "Incoming"
          ? `${entry.offeringSkill} ↔ ${entry.requestingSkill}`
          : `${entry.desiredSkill} ↔ ${entry.offeredSkill}`;

      card.append(row, meta);
      acceptedList.appendChild(card);
    });
  }
}

function renderIncomingPanel() {
  const container = document.getElementById("dash-incoming-list");
  container.innerHTML = "";

  if (incomingRequests.length === 0) {
    container.appendChild(
      createEmptyPanelBox(
        "No incoming requests saved in localStorage yet. Visit Student Discovery to load and test demo incoming requests.",
        "discover.html#incoming-requests",
        "Go to Incoming Requests"
      )
    );
    return;
  }

  incomingRequests.forEach((req) => {
    const item = document.createElement("article");
    item.className = "request-item-card";

    const top = document.createElement("div");
    top.className = "request-item-top";

    const info = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.textContent = req.studentName;
    const collegeEl = document.createElement("p");
    collegeEl.className = "request-meta";
    collegeEl.textContent = `${req.academic || "Student"} • ${req.college}`;
    info.append(nameEl, collegeEl);

    top.append(info, createStatusBadge(req.status));

    const tags = document.createElement("div");
    tags.className = "request-skill-pair";
    const offer = document.createElement("span");
    offer.className = "tag tag-teach";
    offer.textContent = `Offers: ${req.offeringSkill}`;
    const want = document.createElement("span");
    want.className = "tag tag-learn";
    want.textContent = `Wants: ${req.requestingSkill}`;
    tags.append(offer, want);

    const actions = document.createElement("div");
    actions.className = "request-item-actions";

    if (req.status === "Pending") {
      const acceptBtn = document.createElement("button");
      acceptBtn.type = "button";
      acceptBtn.className = "btn btn-primary btn-sm";
      acceptBtn.textContent = "Accept";
      acceptBtn.addEventListener("click", () =>
        updateIncomingRequestStatus(req.id, "Accepted")
      );

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn btn-danger-ghost btn-sm";
      rejectBtn.textContent = "Reject";
      rejectBtn.addEventListener("click", () =>
        updateIncomingRequestStatus(req.id, "Rejected")
      );

      actions.append(acceptBtn, rejectBtn);
    } else {
      const note = document.createElement("span");
      note.className = "request-resolved-text";
      note.textContent = `Status: ${req.status} (saved in localStorage)`;
      actions.appendChild(note);
    }

    item.append(top, tags, actions);
    container.appendChild(item);
  });
}

function updateIncomingRequestStatus(requestId, newStatus) {
  const target = incomingRequests.find((req) => req.id === requestId);
  if (!target) return;

  target.status = newStatus;
  try {
    localStorage.setItem(INCOMING_KEY, JSON.stringify(incomingRequests));
  } catch (error) {
    // Ignore storage quota errors
  }

  renderDashboard();
  showDashboardFeedback(
    `Request ${newStatus}`,
    `Updated demo incoming request from ${target.studentName} to "${newStatus}".`
  );
}

function renderSentPanel(sentRequests) {
  const container = document.getElementById("dash-sent-list");
  container.innerHTML = "";

  if (sentRequests.length === 0) {
    container.appendChild(
      createEmptyPanelBox(
        "You haven’t sent any swap requests yet. Browse students on Discover or Matches to send one.",
        "discover.html",
        "Find Students"
      )
    );
    return;
  }

  sentRequests.forEach((req) => {
    const item = document.createElement("article");
    item.className = "request-item-card";

    const top = document.createElement("div");
    top.className = "request-item-top";

    const info = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.textContent = req.studentName;
    const metaEl = document.createElement("p");
    metaEl.className = "request-meta";
    metaEl.textContent = `${req.college} • Via ${req.source}`;
    info.append(nameEl, metaEl);

    top.append(info, createStatusBadge(req.status));

    const tags = document.createElement("div");
    tags.className = "request-skill-pair";
    const want = document.createElement("span");
    want.className = "tag tag-teach";
    want.textContent = `Requested: ${req.desiredSkill}`;
    const offer = document.createElement("span");
    offer.className = "tag tag-learn";
    offer.textContent = `Your Offer: ${req.offeredSkill}`;
    tags.append(want, offer);

    item.append(top, tags);
    container.appendChild(item);
  });
}

function renderAcceptedPanel(allAccepted) {
  const container = document.getElementById("dash-accepted-list");
  container.innerHTML = "";

  if (allAccepted.length === 0) {
    container.appendChild(
      createEmptyPanelBox(
        "No accepted swaps yet. Accept a pending incoming request to track active swaps here.",
        "discover.html#incoming-requests",
        "Review Incoming Requests"
      )
    );
    return;
  }

  allAccepted.forEach((swap) => {
    const item = document.createElement("article");
    item.className = "request-item-card";

    const top = document.createElement("div");
    top.className = "request-item-top";

    const info = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.textContent = swap.studentName;
    const metaEl = document.createElement("p");
    metaEl.className = "request-meta";
    metaEl.textContent = `${swap.college} • ${swap.direction} Swap`;
    info.append(nameEl, metaEl);

    top.append(info, createStatusBadge("Accepted"));

    const tags = document.createElement("div");
    tags.className = "request-skill-pair";
    const tagA = document.createElement("span");
    tagA.className = "tag tag-teach";
    tagA.textContent =
      swap.direction === "Incoming"
        ? `Teaches You: ${swap.offeringSkill}`
        : `Teaches You: ${swap.desiredSkill}`;
    const tagB = document.createElement("span");
    tagB.className = "tag tag-learn";
    tagB.textContent =
      swap.direction === "Incoming"
        ? `Learns From You: ${swap.requestingSkill}`
        : `Learns From You: ${swap.offeredSkill}`;
    tags.append(tagA, tagB);

    item.append(top, tags);
    container.appendChild(item);
  });
}

/* --------------------------------------------------------------------------
   6. Settings & Storage Management
   -------------------------------------------------------------------------- */
function renderSettingsStatus(sentCount) {
  const profileStatus = document.getElementById("setting-profile-status");
  const requestsStatus = document.getElementById("setting-requests-status");

  profileStatus.textContent = studentProfile
    ? `Saved for ${studentProfile.fullName}`
    : "No profile currently saved";

  requestsStatus.textContent = `${incomingRequests.length} incoming • ${sentCount} sent saved locally`;
}

function initSettingsControls() {
  const clearRequestsBtn = document.getElementById("clear-requests-btn");
  const resetAllBtn = document.getElementById("reset-all-data-btn");
  const resetModal = document.getElementById("confirm-reset-modal");
  const closeResetModalBtn = document.getElementById("close-reset-modal-btn");
  const cancelResetBtn = document.getElementById("cancel-reset-btn");
  const confirmResetBtn = document.getElementById("confirm-reset-btn");

  const closeResetModal = () => {
    if (resetModal) resetModal.hidden = true;
  };

  // Clearing requests preserves the saved student profile and keeps demo incoming cleared until reset
  clearRequestsBtn.addEventListener("click", () => {
    localStorage.setItem(INCOMING_KEY, JSON.stringify([]));
    localStorage.setItem(OUTGOING_KEY, JSON.stringify([]));
    localStorage.removeItem(MATCH_REQUESTS_KEY);
    loadAllLocalStorageData();
    renderDashboard();
    showDashboardFeedback(
      "Local Requests Cleared",
      "Removed incoming and outgoing swap requests from localStorage while keeping your student profile intact."
    );
  });

  // Reset All Local Data requires explicit confirmation
  resetAllBtn.addEventListener("click", () => {
    if (resetModal) {
      resetModal.hidden = false;
      cancelResetBtn.focus();
    }
  });

  if (closeResetModalBtn) {
    closeResetModalBtn.addEventListener("click", closeResetModal);
  }
  if (cancelResetBtn) {
    cancelResetBtn.addEventListener("click", closeResetModal);
  }
  if (resetModal) {
    resetModal.addEventListener("click", (event) => {
      if (event.target === resetModal) {
        closeResetModal();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && resetModal && !resetModal.hidden) {
      closeResetModal();
    }
  });

  if (confirmResetBtn) {
    confirmResetBtn.addEventListener("click", () => {
      localStorage.removeItem(PROFILE_KEY);
      localStorage.removeItem(INCOMING_KEY);
      localStorage.removeItem(OUTGOING_KEY);
      localStorage.removeItem(MATCH_REQUESTS_KEY);
      closeResetModal();
      loadAllLocalStorageData();
      renderDashboard();
      showDashboardFeedback(
        "All Local Data Cleared",
        "Confirmed: removed your saved profile and all demo requests from localStorage."
      );
    });
  }
}

/* --------------------------------------------------------------------------
   7. Reusable DOM Helpers
   -------------------------------------------------------------------------- */
function createEmptyActivityItem(message, href, linkText) {
  const box = document.createElement("div");
  box.className = "activity-empty";

  const p = document.createElement("p");
  p.textContent = message;

  const link = document.createElement("a");
  link.href = href;
  link.className = "dash-inline-link";
  link.textContent = `${linkText} →`;

  box.append(p, link);
  return box;
}

function createEmptyPanelBox(message, href, btnText) {
  const box = document.createElement("div");
  box.className = "empty-requests-box";

  const p = document.createElement("p");
  p.textContent = message;

  const link = document.createElement("a");
  link.href = href;
  link.className = "btn btn-secondary btn-sm empty-box-btn";
  link.textContent = btnText;

  box.append(p, link);
  return box;
}

function createStatusBadge(status) {
  const badge = document.createElement("span");
  badge.className = "status-badge";
  if (status === "Accepted") {
    badge.classList.add("status-accepted");
  } else if (status === "Rejected") {
    badge.classList.add("status-rejected");
  } else {
    badge.classList.add("status-pending");
  }
  badge.textContent = status;
  return badge;
}

function renderTags(containerId, items, className) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  items.forEach((item) => {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = item;
    container.appendChild(span);
  });
}

function showDashboardFeedback(title, message) {
  const banner = document.getElementById("dashboard-feedback");
  document.getElementById("dashboard-feedback-title").textContent = title;
  document.getElementById("dashboard-feedback-text").textContent = message;
  banner.hidden = false;
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function setCurrentYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}
