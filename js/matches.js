/* ==========================================================================
   SkillSwap Smart Skill Matching Engine JavaScript
   Reads the saved student profile from localStorage, compares teach/learn
   skills against 6 labeled demo profiles, computes transparent match scores,
   powers search/category filters, and drives the Match Details modal.
   ========================================================================== */

const STORAGE_KEY = "skillswap_student_profile";
const OUTGOING_STORAGE_KEY = "skillswap_outgoing_requests";
const LEGACY_MATCH_REQUESTS_KEY = "skillswap_demo_swap_requests";

// Sample demonstration student profiles (explicitly labeled as demo profiles)
const DEMO_STUDENTS = [
  {
    id: "demo-aarav",
    name: "Aarav Mehta",
    college: "National Institute of Technology",
    academic: "Computer Science • 3rd Year",
    category: "design",
    categoryLabel: "Design & Media",
    teachSkills: ["UI/UX Figma", "Photography", "HTML & CSS"],
    learnSkills: ["Python", "Data Analysis"],
    availableDays: ["Mon", "Wed", "Fri"],
    availableTimes: ["Afternoon (12 PM – 4 PM)", "Evening (4 PM – 8 PM)"],
  },
  {
    id: "demo-maya",
    name: "Maya Lin",
    college: "Pacific Crest University",
    academic: "Music & Media • 2nd Year",
    category: "music",
    categoryLabel: "Music & Arts",
    teachSkills: ["Acoustic Guitar", "Video Editing"],
    learnSkills: ["HTML & CSS", "JavaScript", "Photography"],
    availableDays: ["Tue", "Thu", "Sat"],
    availableTimes: ["Evening (4 PM – 8 PM)"],
  },
  {
    id: "demo-liam",
    name: "Liam O’Connor",
    college: "Metro Engineering College",
    academic: "Applied Mathematics • 4th Year",
    category: "academics",
    categoryLabel: "Academics",
    teachSkills: ["Calculus & Math", "Excel Modeling", "Data Analysis"],
    learnSkills: ["Public Speaking", "Spanish"],
    availableDays: ["Mon", "Thu"],
    availableTimes: ["Morning (8 AM – 12 PM)", "Afternoon (12 PM – 4 PM)"],
  },
  {
    id: "demo-sofia",
    name: "Sofia Alvarez",
    college: "Lakeside Liberal Arts College",
    academic: "International Studies • 3rd Year",
    category: "languages",
    categoryLabel: "Languages",
    teachSkills: ["Spanish", "Public Speaking"],
    learnSkills: ["Python", "UI/UX Figma", "Excel Modeling"],
    availableDays: ["Wed", "Fri", "Sun"],
    availableTimes: ["Afternoon (12 PM – 4 PM)", "Evening (4 PM – 8 PM)"],
  },
  {
    id: "demo-noah",
    name: "Noah Carter",
    college: "State Institute of Technology",
    academic: "Software Engineering • 2nd Year",
    category: "tech",
    categoryLabel: "Tech & Coding",
    teachSkills: ["Python", "JavaScript", "HTML & CSS"],
    learnSkills: ["Acoustic Guitar", "Video Editing", "Calculus & Math"],
    availableDays: ["Tue", "Wed", "Sat"],
    availableTimes: ["Evening (4 PM – 8 PM)", "Night (8 PM – 10 PM)"],
  },
  {
    id: "demo-zara",
    name: "Zara Khan",
    college: "Harbor Design Academy",
    academic: "Visual Communication • 4th Year",
    category: "design",
    categoryLabel: "Design & Media",
    teachSkills: ["Video Editing", "Photography", "UI/UX Figma"],
    learnSkills: ["JavaScript", "Public Speaking", "Python"],
    availableDays: ["Mon", "Tue", "Fri"],
    availableTimes: ["Morning (8 AM – 12 PM)", "Evening (4 PM – 8 PM)"],
  },
];

// Temporary preview profile used only if the user clicks "Preview With Sample Profile"
const SAMPLE_PREVIEW_PROFILE = {
  fullName: "Sample Student (Preview)",
  college: "State Institute of Technology",
  department: "Computer Science",
  yearOfStudy: "3rd Year (Junior)",
  teachSkills: ["Python", "HTML & CSS"],
  learnSkills: ["UI/UX Figma", "Acoustic Guitar"],
  availableDays: ["Mon", "Wed", "Fri"],
  availableTimes: ["Afternoon (12 PM – 4 PM)", "Evening (4 PM – 8 PM)"],
  isPreviewOnly: true,
};

let activeProfile = null;
let activeCategory = "all";
let searchQuery = "";
let mutualOnly = false;
let outgoingRequests = [];
let currentModalMatch = null;

document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  loadSavedRequests();
  loadUserProfile();
  initToolbarFilters();
  initModalControls();
  renderMatches();
  setCurrentYear();
});

/* --------------------------------------------------------------------------
   1. Navbar Scroll Effect & Mobile Menu Toggle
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
   2. Load Profile & Requests from localStorage
   -------------------------------------------------------------------------- */
function loadUserProfile() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const activeCard = document.getElementById("active-profile-card");
  const missingCard = document.getElementById("missing-profile-card");
  const trySampleBtn = document.getElementById("try-sample-btn");

  if (trySampleBtn) {
    trySampleBtn.addEventListener("click", () => {
      activeProfile = SAMPLE_PREVIEW_PROFILE;
      displayActiveProfile(activeProfile);
      renderMatches();
    });
  }

  if (!raw) {
    activeProfile = null;
    activeCard.hidden = true;
    missingCard.hidden = false;
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.fullName) {
      activeProfile = null;
      activeCard.hidden = true;
      missingCard.hidden = false;
      return;
    }

    activeProfile = {
      ...parsed,
      teachSkills: Array.isArray(parsed.teachSkills) ? parsed.teachSkills : [],
      learnSkills: Array.isArray(parsed.learnSkills) ? parsed.learnSkills : [],
      availableDays: Array.isArray(parsed.availableDays) ? parsed.availableDays : [],
      availableTimes: Array.isArray(parsed.availableTimes) ? parsed.availableTimes : [],
    };
    displayActiveProfile(activeProfile);
  } catch (error) {
    activeProfile = null;
    activeCard.hidden = true;
    missingCard.hidden = false;
  }
}

function displayActiveProfile(profile) {
  const activeCard = document.getElementById("active-profile-card");
  const missingCard = document.getElementById("missing-profile-card");
  const badge = document.getElementById("active-profile-badge");

  badge.textContent = profile.isPreviewOnly
    ? "Temporary Preview Profile"
    : "Your Saved Profile (localStorage)";

  document.getElementById("active-profile-name").textContent = profile.fullName;
  document.getElementById(
    "active-profile-meta"
  ).textContent = `${profile.department} • ${profile.yearOfStudy} • ${profile.college}`;

  renderTagChips("active-teach-tags", profile.teachSkills || [], "tag tag-teach");
  renderTagChips("active-learn-tags", profile.learnSkills || [], "tag tag-learn");

  missingCard.hidden = true;
  activeCard.hidden = false;
}

function normalizeStudentId(id) {
  return String(id || "").replace(/^stu-/, "demo-");
}

function loadSavedRequests() {
  outgoingRequests = [];
  try {
    const raw = localStorage.getItem(OUTGOING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        outgoingRequests = parsed
          .filter((item) => item && typeof item === "object" && item.studentName)
          .map((item) => ({
            ...item,
            studentId: normalizeStudentId(item.studentId),
          }));
      }
    }

    // Migrate any legacy matches-only IDs into the unified outgoing requests key
    const legacyRaw = localStorage.getItem(LEGACY_MATCH_REQUESTS_KEY);
    if (legacyRaw) {
      const legacyIds = JSON.parse(legacyRaw);
      if (Array.isArray(legacyIds)) {
        let migrated = false;
        legacyIds.forEach((legacyId) => {
          const normalizedId = normalizeStudentId(legacyId);
          const demo = DEMO_STUDENTS.find((s) => s.id === normalizedId);
          if (
            demo &&
            !outgoingRequests.some(
              (r) => r.studentId === demo.id || r.studentName === demo.name
            )
          ) {
            outgoingRequests.push({
              id: `out-migrated-${demo.id}`,
              studentId: demo.id,
              studentName: demo.name,
              college: demo.college,
              academic: demo.academic,
              desiredSkill: demo.teachSkills[0],
              offeredSkill: demo.learnSkills[0],
              status: "Pending",
              source: "Matches",
              createdAt: "Saved locally",
            });
            migrated = true;
          }
        });
        if (migrated) {
          persistOutgoingRequests();
        }
      }
      localStorage.removeItem(LEGACY_MATCH_REQUESTS_KEY);
    }
  } catch (error) {
    outgoingRequests = [];
  }
}

function persistOutgoingRequests() {
  try {
    localStorage.setItem(OUTGOING_STORAGE_KEY, JSON.stringify(outgoingRequests));
  } catch (error) {
    // Ignore storage quota errors in demo mode
  }
}

function findOutgoingRequest(student) {
  return outgoingRequests.find(
    (req) =>
      normalizeStudentId(req.studentId) === student.id ||
      req.studentName === student.name
  );
}

/* --------------------------------------------------------------------------
   3. Smart Skill Matching Algorithm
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

function computeMatchResult(demoStudent, userProfile) {
  if (!userProfile) {
    return {
      student: demoStudent,
      score: 0,
      learnPoints: 0,
      teachPoints: 0,
      mutualBonus: 0,
      isMutual: false,
      matchTypeLabel: "Profile Needed",
      matchedUserLearnSkills: [],
      matchedUserTeachSkills: [],
      matchedDemoTeachSkills: [],
      matchedDemoLearnSkills: [],
      sharedDays: [],
      sharedTimes: [],
    };
  }

  const userLearn = userProfile.learnSkills || [];
  const userTeach = userProfile.teachSkills || [];

  // Skills the demo student can teach that the user wants to learn
  const matchedUserLearnSkills = userLearn.filter((uSkill) =>
    demoStudent.teachSkills.some((dSkill) => skillsMatch(uSkill, dSkill))
  );

  // Skills the demo student teaches (for highlighting on their card)
  const matchedDemoTeachSkills = demoStudent.teachSkills.filter((dSkill) =>
    userLearn.some((uSkill) => skillsMatch(dSkill, uSkill))
  );

  // Skills the user can teach that the demo student wants to learn
  const matchedUserTeachSkills = userTeach.filter((uSkill) =>
    demoStudent.learnSkills.some((dSkill) => skillsMatch(uSkill, dSkill))
  );

  // Skills the demo student wants to learn (for highlighting on their card)
  const matchedDemoLearnSkills = demoStudent.learnSkills.filter((dSkill) =>
    userTeach.some((uSkill) => skillsMatch(dSkill, uSkill))
  );

  const learnRatio =
    userLearn.length > 0 ? matchedUserLearnSkills.length / userLearn.length : 0;
  const teachRatio =
    userTeach.length > 0 ? matchedUserTeachSkills.length / userTeach.length : 0;

  const learnPoints = Math.round(learnRatio * 45);
  const teachPoints = Math.round(teachRatio * 45);
  const isMutual =
    matchedUserLearnSkills.length > 0 && matchedUserTeachSkills.length > 0;
  const mutualBonus = isMutual ? 10 : 0;
  const score = Math.min(100, learnPoints + teachPoints + mutualBonus);

  let matchTypeLabel = "No Skill Overlap";
  if (isMutual) {
    matchTypeLabel = "Mutual Swap";
  } else if (matchedUserLearnSkills.length > 0) {
    matchTypeLabel = "They Can Teach You";
  } else if (matchedUserTeachSkills.length > 0) {
    matchTypeLabel = "You Can Teach Them";
  }

  const userDays = userProfile.availableDays || [];
  const userTimes = userProfile.availableTimes || [];
  const sharedDays = demoStudent.availableDays.filter((day) =>
    userDays.includes(day)
  );
  const sharedTimes = demoStudent.availableTimes.filter((time) =>
    userTimes.includes(time)
  );

  return {
    student: demoStudent,
    score,
    learnPoints,
    teachPoints,
    mutualBonus,
    isMutual,
    matchTypeLabel,
    matchedUserLearnSkills,
    matchedUserTeachSkills,
    matchedDemoTeachSkills,
    matchedDemoLearnSkills,
    sharedDays,
    sharedTimes,
  };
}

/* --------------------------------------------------------------------------
   4. Search, Category & Mutual Filters
   -------------------------------------------------------------------------- */
function initToolbarFilters() {
  const filterButtons = document.querySelectorAll(".filter-btn");
  const searchInput = document.getElementById("match-search");
  const mutualCheckbox = document.getElementById("mutual-only-checkbox");
  const resetBtn = document.getElementById("reset-matches-btn");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      filterButtons.forEach((item) =>
        item.classList.toggle("active", item.dataset.category === activeCategory)
      );
      renderMatches();
    });
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    renderMatches();
  });

  mutualCheckbox.addEventListener("change", (event) => {
    mutualOnly = event.target.checked;
    renderMatches();
  });

  resetBtn.addEventListener("click", () => {
    activeCategory = "all";
    searchQuery = "";
    mutualOnly = false;
    searchInput.value = "";
    mutualCheckbox.checked = false;
    filterButtons.forEach((item) =>
      item.classList.toggle("active", item.dataset.category === "all")
    );
    renderMatches();
  });
}

/* --------------------------------------------------------------------------
   5. Render Match Cards
   -------------------------------------------------------------------------- */
function renderMatches() {
  const grid = document.getElementById("matches-grid");
  const emptyState = document.getElementById("matches-empty");
  const countText = document.getElementById("matches-count-text");

  const scoredResults = DEMO_STUDENTS.map((student) =>
    computeMatchResult(student, activeProfile)
  );

  // Sort by highest match score, then mutual status, then name
  scoredResults.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.isMutual !== b.isMutual) return a.isMutual ? -1 : 1;
    return a.student.name.localeCompare(b.student.name);
  });

  const filteredResults = scoredResults.filter((result) => {
    const s = result.student;
    const matchesCategory =
      activeCategory === "all" || s.category === activeCategory;
    const matchesMutual = !mutualOnly || result.isMutual;

    const searchable = [
      s.name,
      s.college,
      s.academic,
      s.categoryLabel,
      ...s.teachSkills,
      ...s.learnSkills,
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchable.includes(searchQuery);
    return matchesCategory && matchesMutual && matchesSearch;
  });

  const mutualCount = filteredResults.filter((r) => r.isMutual).length;
  const compatibleCount = filteredResults.filter((r) => r.score > 0).length;
  countText.textContent = activeProfile
    ? `Showing ${filteredResults.length} demo profile${
        filteredResults.length === 1 ? "" : "s"
      } (${compatibleCount} compatible • ${mutualCount} mutual swap${
        mutualCount === 1 ? "" : "s"
      })`
    : `Showing ${filteredResults.length} demo profile${
        filteredResults.length === 1 ? "" : "s"
      }`;

  grid.innerHTML = "";

  if (filteredResults.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  filteredResults.forEach((result) => {
    grid.appendChild(createMatchCardElement(result));
  });
}

function createMatchCardElement(result) {
  const { student, score, isMutual, matchTypeLabel } = result;
  const existingRequest = findOutgoingRequest(student);

  const card = document.createElement("article");
  card.className = "match-card";
  if (isMutual) {
    card.classList.add("match-card-mutual");
  }

  // Top Row: Demo Label + Match Percentage
  const topRow = document.createElement("div");
  topRow.className = "match-card-top";

  const badgesGroup = document.createElement("div");
  badgesGroup.className = "match-badges-group";

  const demoPill = document.createElement("span");
  demoPill.className = "demo-pill";
  demoPill.textContent = "Demo Profile";

  const typeBadge = document.createElement("span");
  typeBadge.className = isMutual
    ? "match-type-badge is-mutual"
    : "match-type-badge";
  typeBadge.textContent = matchTypeLabel;

  badgesGroup.append(demoPill, typeBadge);

  const scoreBadge = document.createElement("span");
  scoreBadge.className = "match-score-pill";
  scoreBadge.textContent = activeProfile ? `${score}% Match` : "No Profile";

  topRow.append(badgesGroup, scoreBadge);

  // Student Identity
  const identity = document.createElement("div");
  identity.className = "match-identity";

  const avatar = document.createElement("div");
  avatar.className = isMutual
    ? "avatar avatar-indigo"
    : "avatar avatar-emerald";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = getInitials(student.name);

  const nameBlock = document.createElement("div");
  const nameHeading = document.createElement("h3");
  nameHeading.textContent = student.name;

  const collegeText = document.createElement("p");
  collegeText.className = "match-college";
  collegeText.textContent = student.college;

  const academicText = document.createElement("span");
  academicText.className = "match-academic";
  academicText.textContent = `${student.academic} • ${student.categoryLabel}`;

  nameBlock.append(nameHeading, collegeText, academicText);
  identity.append(avatar, nameBlock);

  // Progress bar for Match Score
  const meterWrap = document.createElement("div");
  meterWrap.className = "match-meter-wrap";
  const meterBar = document.createElement("div");
  meterBar.className = "match-meter-bar";
  meterBar.style.width = activeProfile ? `${score}%` : "0%";
  meterWrap.appendChild(meterBar);

  // Skills They Can Teach
  const teachSection = document.createElement("div");
  teachSection.className = "match-skills-block";
  const teachHeading = document.createElement("h4");
  teachHeading.textContent = "Can Teach";
  const teachList = document.createElement("div");
  teachList.className = "profile-tags";

  student.teachSkills.forEach((skill) => {
    const chip = document.createElement("span");
    const isMatched = result.matchedDemoTeachSkills.includes(skill);
    chip.className = isMatched
      ? "tag tag-teach tag-highlighted"
      : "tag tag-teach";
    chip.textContent = isMatched ? `✓ ${skill}` : skill;
    teachList.appendChild(chip);
  });
  teachSection.append(teachHeading, teachList);

  // Skills They Want To Learn
  const learnSection = document.createElement("div");
  learnSection.className = "match-skills-block";
  const learnHeading = document.createElement("h4");
  learnHeading.textContent = "Wants To Learn";
  const learnList = document.createElement("div");
  learnList.className = "profile-tags";

  student.learnSkills.forEach((skill) => {
    const chip = document.createElement("span");
    const isMatched = result.matchedDemoLearnSkills.includes(skill);
    chip.className = isMatched
      ? "tag tag-learn tag-highlighted"
      : "tag tag-learn";
    chip.textContent = isMatched ? `✓ ${skill}` : skill;
    learnList.appendChild(chip);
  });
  learnSection.append(learnHeading, learnList);

  // Action Buttons
  const actions = document.createElement("div");
  actions.className = "match-card-actions";

  const detailsBtn = document.createElement("button");
  detailsBtn.type = "button";
  detailsBtn.className = "btn btn-secondary btn-sm";
  detailsBtn.textContent = "Match Details";
  detailsBtn.addEventListener("click", () => openMatchModal(result));

  const requestBtn = document.createElement("button");
  requestBtn.type = "button";
  configureMatchRequestButton(requestBtn, existingRequest);
  requestBtn.addEventListener("click", () => sendMatchSwapRequest(result));

  actions.append(detailsBtn, requestBtn);

  card.append(
    topRow,
    identity,
    meterWrap,
    teachSection,
    learnSection,
    actions
  );

  return card;
}

function configureMatchRequestButton(btn, existingRequest, defaultLabel = "Request Swap") {
  if (!existingRequest) {
    btn.className = "btn btn-primary btn-sm";
    btn.textContent = defaultLabel;
    btn.disabled = false;
    return;
  }

  btn.disabled = true;
  if (existingRequest.status === "Accepted") {
    btn.className = "btn btn-requested btn-sm";
    btn.textContent = "Accepted ✓";
  } else if (existingRequest.status === "Rejected") {
    btn.className = "btn btn-danger-ghost btn-sm";
    btn.textContent = "Rejected";
  } else {
    btn.className = "btn btn-requested btn-sm";
    btn.textContent = "Requested (Pending)";
  }
}

/* --------------------------------------------------------------------------
   6. Request Swap Action & Toast (Unified with discover.html & Duplicate Safe)
   -------------------------------------------------------------------------- */
function sendMatchSwapRequest(result) {
  const { student } = result;
  const toast = document.getElementById("swap-request-toast");
  const toastTitle = document.getElementById("swap-toast-title");
  const toastText = document.getElementById("swap-toast-text");

  const existing = findOutgoingRequest(student);
  if (existing) {
    toastTitle.textContent = `Duplicate Request Blocked (${student.name})`;
    toastText.textContent = `You already have a ${existing.status} swap request with ${student.name}. Manage outgoing requests on the Discover or Dashboard page.`;
    toast.hidden = false;
    if (currentModalMatch && currentModalMatch.student.id === student.id) {
      updateModalRequestButton(student);
    }
    return;
  }

  const desiredSkill =
    (result.matchedDemoTeachSkills && result.matchedDemoTeachSkills[0]) ||
    student.teachSkills[0];
  const offeredSkill =
    (result.matchedUserTeachSkills && result.matchedUserTeachSkills[0]) ||
    (activeProfile &&
      activeProfile.teachSkills &&
      activeProfile.teachSkills[0]) ||
    student.learnSkills[0];

  const newRequest = {
    id: `out-${Date.now()}`,
    studentId: student.id,
    studentName: student.name,
    college: student.college,
    academic: student.academic,
    desiredSkill,
    offeredSkill,
    status: "Pending",
    source: "Matches",
    createdAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  outgoingRequests.unshift(newRequest);
  persistOutgoingRequests();

  toastTitle.textContent = `Swap Request Sent to ${student.name} (Demo)`;
  toastText.textContent = `Saved locally in Sent Requests (${desiredSkill} ↔ ${offeredSkill}). Connecting real students across devices requires a shared database such as Firebase.`;
  toast.hidden = false;
  renderMatches();

  // Keep modal request button synced if modal is open
  if (currentModalMatch && currentModalMatch.student.id === student.id) {
    updateModalRequestButton(student);
  }
}

/* --------------------------------------------------------------------------
   7. Match Details Popup Modal
   -------------------------------------------------------------------------- */
function initModalControls() {
  const overlay = document.getElementById("match-modal-overlay");
  const closeBtn = document.getElementById("modal-close-btn");
  const dismissBtn = document.getElementById("modal-dismiss-btn");
  const modalRequestBtn = document.getElementById("modal-request-btn");

  closeBtn.addEventListener("click", closeMatchModal);
  dismissBtn.addEventListener("click", closeMatchModal);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeMatchModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) {
      closeMatchModal();
    }
  });

  modalRequestBtn.addEventListener("click", () => {
    if (currentModalMatch) {
      sendMatchSwapRequest(currentModalMatch);
    }
  });
}

function openMatchModal(result) {
  currentModalMatch = result;
  const { student } = result;
  const overlay = document.getElementById("match-modal-overlay");

  document.getElementById("modal-student-name").textContent = student.name;
  document.getElementById(
    "modal-student-college"
  ).textContent = `${student.academic} • ${student.college}`;

  const scoreValue = document.getElementById("modal-score-value");
  const typeBadge = document.getElementById("modal-match-type");
  const explanation = document.getElementById("modal-explanation");

  if (!activeProfile) {
    scoreValue.textContent = "Profile Required";
    typeBadge.textContent = "Demo Preview";
    typeBadge.className = "match-type-badge";
    explanation.textContent =
      "Save your own student profile on the Registration page (or preview with the Sample Profile) to see an exact compatibility score with this demo student.";
  } else {
    scoreValue.textContent = `${result.score}% Match`;
    typeBadge.textContent = result.matchTypeLabel;
    typeBadge.className = result.isMutual
      ? "match-type-badge is-mutual"
      : "match-type-badge";

    if (result.isMutual) {
      explanation.textContent = `Great two-way match! ${student.name} can teach ${result.matchedUserLearnSkills.join(
        ", "
      )} while learning ${result.matchedUserTeachSkills.join(", ")} from you.`;
    } else if (result.matchedUserLearnSkills.length > 0) {
      explanation.textContent = `One-way learning match: ${student.name} teaches ${result.matchedUserLearnSkills.join(
        ", "
      )}, which is on your learn list, though your current teach skills do not overlap with what they want yet.`;
    } else if (result.matchedUserTeachSkills.length > 0) {
      explanation.textContent = `One-way teaching match: ${student.name} wants to learn ${result.matchedUserTeachSkills.join(
        ", "
      )} from you, though their current teach skills do not match your learn list.`;
    } else {
      explanation.textContent = `No direct skill overlap found between your saved profile and ${student.name}’s demo profile.`;
    }
  }

  document.getElementById("modal-learn-pts").textContent = `${result.learnPoints}/45 pts`;
  document.getElementById("modal-teach-pts").textContent = `${result.teachPoints}/45 pts`;

  renderModalSkillChips(
    "modal-they-teach-tags",
    result.matchedDemoTeachSkills,
    "tag tag-teach tag-highlighted",
    "No matching teach skills"
  );

  renderModalSkillChips(
    "modal-you-teach-tags",
    result.matchedUserTeachSkills,
    "tag tag-learn tag-highlighted",
    "No matching learn requests"
  );

  document.getElementById("modal-bonus-line").textContent = result.isMutual
    ? `Mutual Swap Bonus: +${result.mutualBonus} pts (${result.learnPoints} + ${result.teachPoints} + ${result.mutualBonus} = ${result.score}%)`
    : `Mutual Swap Bonus: +0 pts (${result.learnPoints} + ${result.teachPoints} = ${result.score}%)`;

  const dayOverlapText =
    result.sharedDays.length > 0
      ? result.sharedDays.join(", ")
      : "No exact day overlap";
  const timeOverlapText =
    result.sharedTimes.length > 0
      ? result.sharedTimes.join(", ")
      : "Different preferred time slots";
  document.getElementById("modal-availability-line").textContent = activeProfile
    ? `Shared Availability: ${dayOverlapText} • ${timeOverlapText}`
    : `Demo Availability: ${student.availableDays.join(", ")} • ${student.availableTimes.join(", ")}`;

  updateModalRequestButton(student);
  overlay.hidden = false;
  document.getElementById("modal-close-btn").focus();
}

function renderModalSkillChips(containerId, skills, className, fallbackText) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  if (!skills || skills.length === 0) {
    const emptyNote = document.createElement("span");
    emptyNote.className = "modal-empty-chip";
    emptyNote.textContent = fallbackText;
    container.appendChild(emptyNote);
    return;
  }

  skills.forEach((skill) => {
    const chip = document.createElement("span");
    chip.className = className;
    chip.textContent = `✓ ${skill}`;
    container.appendChild(chip);
  });
}

function updateModalRequestButton(student) {
  const btn = document.getElementById("modal-request-btn");
  const feedback = document.getElementById("modal-request-feedback");
  const existing = findOutgoingRequest(student);
  configureMatchRequestButton(btn, existing, "Request Swap");
  btn.classList.remove("btn-sm");
  if (feedback) {
    feedback.hidden = !existing;
    if (existing) {
      feedback.textContent = `Demo swap request status: ${existing.status} (saved locally in browser).`;
    }
  }
}

function closeMatchModal() {
  document.getElementById("match-modal-overlay").hidden = true;
  currentModalMatch = null;
}

/* --------------------------------------------------------------------------
   8. Small Shared Helpers
   -------------------------------------------------------------------------- */
function renderTagChips(containerId, items, className) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  items.forEach((item) => {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = item;
    container.appendChild(span);
  });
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
