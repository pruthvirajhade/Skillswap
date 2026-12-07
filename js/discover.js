/* ==========================================================================
   SkillSwap Student Discovery & Swap Request Management JavaScript
   Handles demo student directory filtering/search, View Profile modal,
   Send Swap Request with duplicate prevention, and Incoming/Outgoing
   swap request status management persisted in localStorage.
   ========================================================================== */

const INCOMING_STORAGE_KEY = "skillswap_incoming_requests";
const OUTGOING_STORAGE_KEY = "skillswap_outgoing_requests";
const LEGACY_MATCH_REQUESTS_KEY = "skillswap_demo_swap_requests";
const PROFILE_STORAGE_KEY = "skillswap_student_profile";

// Sample demonstration student profiles (explicitly labeled as demo profiles)
const DEMO_STUDENTS = [
  {
    id: "demo-aarav",
    name: "Aarav Mehta",
    college: "National Institute of Technology",
    academic: "Computer Science • 3rd Year",
    category: "design",
    categoryLabel: "Design & Media",
    bio: "Design lead for our campus hackathon team. Love building clean mobile interfaces and looking to strengthen my Python data skills.",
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
    bio: "Acoustic guitarist and campus radio volunteer. Happy to teach chords and video editing in exchange for web dev basics.",
    teachSkills: ["Acoustic Guitar", "Video Editing"],
    learnSkills: ["HTML & CSS", "JavaScript", "Photography"],
    availableDays: ["Tue", "Thu", "Sat"],
    availableTimes: ["Evening (4 PM – 8 PM)"],
  },
  {
    id: "demo-noah",
    name: "Noah Carter",
    college: "State Institute of Technology",
    academic: "Software Engineering • 2nd Year",
    category: "tech",
    categoryLabel: "Tech & Coding",
    bio: "Backend and automation enthusiast. Always down to help beginners build their first Python scripts or JS mini-apps.",
    teachSkills: ["Python", "JavaScript", "HTML & CSS"],
    learnSkills: ["Acoustic Guitar", "Video Editing", "Calculus & Math"],
    availableDays: ["Tue", "Wed", "Sat"],
    availableTimes: ["Evening (4 PM – 8 PM)", "Night (8 PM – 10 PM)"],
  },
  {
    id: "demo-liam",
    name: "Liam O’Connor",
    college: "Metro Engineering College",
    academic: "Applied Mathematics • 4th Year",
    category: "academics",
    categoryLabel: "Academics",
    bio: "Peer math tutor at the campus learning center. Can help with Calculus II, Linear Algebra, and Excel financial sheets.",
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
    bio: "Debate club captain and bilingual speaker. Looking for coding or design partners while offering relaxed Spanish & speech practice.",
    teachSkills: ["Spanish", "Public Speaking"],
    learnSkills: ["Python", "UI/UX Figma", "Excel Modeling"],
    availableDays: ["Wed", "Fri", "Sun"],
    availableTimes: ["Afternoon (12 PM – 4 PM)", "Evening (4 PM – 8 PM)"],
  },
  {
    id: "demo-zara",
    name: "Zara Khan",
    college: "Harbor Design Academy",
    academic: "Visual Communication • 4th Year",
    category: "design",
    categoryLabel: "Design & Media",
    bio: "Visual storyteller focusing on short-form reels and product photography. Wanting to add interactive JavaScript to my portfolio.",
    teachSkills: ["Video Editing", "Photography", "UI/UX Figma"],
    learnSkills: ["JavaScript", "Public Speaking", "Python"],
    availableDays: ["Mon", "Tue", "Fri"],
    availableTimes: ["Morning (8 AM – 12 PM)", "Evening (4 PM – 8 PM)"],
  },
];

// Initial seeded demo incoming requests for demonstration
const DEFAULT_INCOMING_REQUESTS = [
  {
    id: "inc-1",
    studentName: "Elena Chen",
    college: "State Institute of Technology",
    academic: "Applied Math • 3rd Year",
    offeringSkill: "Calculus & Math",
    requestingSkill: "Python",
    note: "Hey! Would love to trade Calculus exam prep for beginner Python sessions.",
    status: "Pending",
    createdAt: "Demo Request",
  },
  {
    id: "inc-2",
    studentName: "Marcus Vance",
    college: "Pacific Crest University",
    academic: "Graphic Design • 4th Year",
    offeringSkill: "UI/UX Figma",
    requestingSkill: "HTML & CSS",
    note: "Looking to code my design portfolio and happy to review your Figma wireframes.",
    status: "Pending",
    createdAt: "Demo Request",
  },
  {
    id: "inc-3",
    studentName: "Chloe Bennett",
    college: "Lakeside Liberal Arts College",
    academic: "Communications • 2nd Year",
    offeringSkill: "Public Speaking",
    requestingSkill: "Video Editing",
    note: "Can coach club pitch delivery in exchange for quick reel editing tips.",
    status: "Pending",
    createdAt: "Demo Request",
  },
];

let activeCategory = "all";
let searchQuery = "";
let incomingRequests = [];
let outgoingRequests = [];
let currentModalStudent = null;

document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  loadRequestsFromStorage();
  initDirectoryControls();
  initRequestResetControl();
  initProfileModal();
  renderAllViews();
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
   2. localStorage Load & Save Helpers
   -------------------------------------------------------------------------- */
function normalizeStudentId(id) {
  return String(id || "").replace(/^stu-/, "demo-");
}

function loadRequestsFromStorage() {
  // Incoming requests
  const rawIncoming = localStorage.getItem(INCOMING_STORAGE_KEY);
  if (rawIncoming === null) {
    incomingRequests = DEFAULT_INCOMING_REQUESTS.map((item) => ({ ...item }));
    saveIncomingRequests();
  } else {
    try {
      const parsed = JSON.parse(rawIncoming);
      incomingRequests = Array.isArray(parsed)
        ? parsed.filter(
            (item) => item && typeof item === "object" && item.studentName
          )
        : [];
    } catch (error) {
      incomingRequests = DEFAULT_INCOMING_REQUESTS.map((item) => ({ ...item }));
      saveIncomingRequests();
    }
  }

  // Outgoing requests (single source of truth shared with matches.html)
  const rawOutgoing = localStorage.getItem(OUTGOING_STORAGE_KEY);
  if (!rawOutgoing) {
    outgoingRequests = [];
  } else {
    try {
      const parsed = JSON.parse(rawOutgoing);
      outgoingRequests = Array.isArray(parsed)
        ? parsed
            .filter(
              (item) => item && typeof item === "object" && item.studentName
            )
            .map((item) => ({
              ...item,
              studentId: normalizeStudentId(item.studentId),
            }))
        : [];
    } catch (error) {
      outgoingRequests = [];
    }
  }

  // Migrate any legacy matches-only requests cleanly
  try {
    const legacyRaw = localStorage.getItem(LEGACY_MATCH_REQUESTS_KEY);
    if (legacyRaw) {
      const legacyIds = JSON.parse(legacyRaw);
      if (Array.isArray(legacyIds)) {
        let migrated = false;
        legacyIds.forEach((legacyId) => {
          const normalizedId = normalizeStudentId(legacyId);
          const student = DEMO_STUDENTS.find((s) => s.id === normalizedId);
          if (
            student &&
            !outgoingRequests.some(
              (r) => r.studentId === student.id || r.studentName === student.name
            )
          ) {
            outgoingRequests.push({
              id: `out-migrated-${student.id}`,
              studentId: student.id,
              studentName: student.name,
              college: student.college,
              academic: student.academic,
              desiredSkill: student.teachSkills[0],
              offeredSkill: student.learnSkills[0],
              status: "Pending",
              source: "Matches",
              createdAt: "Saved locally",
            });
            migrated = true;
          }
        });
        if (migrated) {
          saveOutgoingRequests();
        }
      }
      localStorage.removeItem(LEGACY_MATCH_REQUESTS_KEY);
    }
  } catch (error) {
    // Ignore malformed legacy array
  }
}

function saveIncomingRequests() {
  try {
    localStorage.setItem(INCOMING_STORAGE_KEY, JSON.stringify(incomingRequests));
  } catch (error) {
    // Ignore storage quota errors in demo mode
  }
}

function saveOutgoingRequests() {
  try {
    localStorage.setItem(OUTGOING_STORAGE_KEY, JSON.stringify(outgoingRequests));
  } catch (error) {
    // Ignore storage quota errors in demo mode
  }
}

function getSavedUserProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

/* --------------------------------------------------------------------------
   3. Directory Search & Category Filters
   -------------------------------------------------------------------------- */
function initDirectoryControls() {
  const filterButtons = document.querySelectorAll(".filter-btn");
  const searchInput = document.getElementById("discover-search");
  const resetBtn = document.getElementById("reset-discover-btn");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      filterButtons.forEach((item) =>
        item.classList.toggle("active", item.dataset.category === activeCategory)
      );
      renderStudentDirectory();
    });
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    renderStudentDirectory();
  });

  resetBtn.addEventListener("click", () => {
    activeCategory = "all";
    searchQuery = "";
    searchInput.value = "";
    filterButtons.forEach((item) =>
      item.classList.toggle("active", item.dataset.category === "all")
    );
    renderStudentDirectory();
  });
}

function initRequestResetControl() {
  const resetIncomingBtn = document.getElementById("reset-incoming-btn");
  resetIncomingBtn.addEventListener("click", () => {
    incomingRequests = DEFAULT_INCOMING_REQUESTS.map((item) => ({ ...item }));
    saveIncomingRequests();
    renderIncomingRequests();
    updateRequestCounters();
    showFeedbackBanner(
      "success",
      "Demo Incoming Requests Reset",
      "Restored the 3 sample incoming swap requests to Pending status."
    );
  });
}

function renderAllViews() {
  renderStudentDirectory();
  renderIncomingRequests();
  renderOutgoingRequests();
  updateRequestCounters();
}

/* --------------------------------------------------------------------------
   4. Render Student Profile Cards
   -------------------------------------------------------------------------- */
function renderStudentDirectory() {
  const grid = document.getElementById("discover-grid");
  const emptyState = document.getElementById("discover-empty");
  const countText = document.getElementById("discover-count-text");

  const filtered = DEMO_STUDENTS.filter((student) => {
    const matchesCategory =
      activeCategory === "all" || student.category === activeCategory;

    const searchable = [
      student.name,
      student.college,
      student.academic,
      student.categoryLabel,
      ...student.teachSkills,
      ...student.learnSkills,
    ]
      .join(" ")
      .toLowerCase();

    return matchesCategory && searchable.includes(searchQuery);
  });

  countText.textContent = `Showing ${filtered.length} of ${DEMO_STUDENTS.length} demo student profiles`;
  grid.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  filtered.forEach((student) => {
    grid.appendChild(createStudentCard(student));
  });
}

function findExistingOutgoingRequest(student, desiredSkill, offeredSkill) {
  return outgoingRequests.find((req) => {
    const sameStudent =
      normalizeStudentId(req.studentId) === student.id ||
      req.studentName === student.name;
    if (sameStudent) return true;

    if (desiredSkill && offeredSkill) {
      return (
        req.studentName === student.name &&
        String(req.desiredSkill || "").toLowerCase() ===
          desiredSkill.toLowerCase() &&
        String(req.offeredSkill || "").toLowerCase() ===
          offeredSkill.toLowerCase()
      );
    }
    return false;
  });
}

function createStudentCard(student) {
  const existingRequest = findExistingOutgoingRequest(student);

  const card = document.createElement("article");
  card.className = "discover-card";

  // Top badges row
  const topRow = document.createElement("div");
  topRow.className = "discover-card-top";

  const demoPill = document.createElement("span");
  demoPill.className = "demo-pill";
  demoPill.textContent = "Demo Profile";

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "skill-category-badge";
  categoryBadge.textContent = student.categoryLabel;

  topRow.append(demoPill, categoryBadge);

  // Identity
  const identity = document.createElement("div");
  identity.className = "match-identity";

  const avatar = document.createElement("div");
  avatar.className = "avatar avatar-indigo";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = getInitials(student.name);

  const info = document.createElement("div");
  const nameHeading = document.createElement("h3");
  nameHeading.textContent = student.name;

  const collegeP = document.createElement("p");
  collegeP.className = "match-college";
  collegeP.textContent = student.college;

  const academicSpan = document.createElement("span");
  academicSpan.className = "match-academic";
  academicSpan.textContent = student.academic;

  info.append(nameHeading, collegeP, academicSpan);
  identity.append(avatar, info);

  const bioP = document.createElement("p");
  bioP.className = "discover-bio";
  bioP.textContent = student.bio;

  // Teach skills
  const teachBlock = document.createElement("div");
  teachBlock.className = "match-skills-block";
  const teachLabel = document.createElement("h4");
  teachLabel.textContent = "Can Teach";
  const teachTags = document.createElement("div");
  teachTags.className = "profile-tags";
  student.teachSkills.forEach((skill) => {
    const tag = document.createElement("span");
    tag.className = "tag tag-teach";
    tag.textContent = skill;
    teachTags.appendChild(tag);
  });
  teachBlock.append(teachLabel, teachTags);

  // Learn skills
  const learnBlock = document.createElement("div");
  learnBlock.className = "match-skills-block";
  const learnLabel = document.createElement("h4");
  learnLabel.textContent = "Wants To Learn";
  const learnTags = document.createElement("div");
  learnTags.className = "profile-tags";
  student.learnSkills.forEach((skill) => {
    const tag = document.createElement("span");
    tag.className = "tag tag-learn";
    tag.textContent = skill;
    learnTags.appendChild(tag);
  });
  learnBlock.append(learnLabel, learnTags);

  // Action Buttons
  const actions = document.createElement("div");
  actions.className = "match-card-actions";

  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.className = "btn btn-secondary btn-sm";
  viewBtn.textContent = "View Profile";
  viewBtn.addEventListener("click", () => openProfileModal(student));

  const requestBtn = document.createElement("button");
  requestBtn.type = "button";
  configureSendRequestButton(requestBtn, existingRequest);
  requestBtn.addEventListener("click", () => handleSendSwapRequest(student));

  actions.append(viewBtn, requestBtn);
  card.append(topRow, identity, bioP, teachBlock, learnBlock, actions);

  return card;
}

function configureSendRequestButton(button, existingRequest) {
  if (!existingRequest) {
    button.className = "btn btn-primary btn-sm";
    button.textContent = "Send Swap Request";
    button.disabled = false;
    return;
  }

  button.disabled = true;
  if (existingRequest.status === "Accepted") {
    button.className = "btn btn-requested btn-sm";
    button.textContent = "Accepted ✓";
  } else if (existingRequest.status === "Rejected") {
    button.className = "btn btn-danger-ghost btn-sm";
    button.textContent = "Rejected";
  } else {
    button.className = "btn btn-requested btn-sm";
    button.textContent = "Requested (Pending)";
  }
}

/* --------------------------------------------------------------------------
   5. Send Swap Request (with Duplicate Prevention)
   -------------------------------------------------------------------------- */
function handleSendSwapRequest(student) {
  const savedProfile = getSavedUserProfile();
  const offeredSkill =
    savedProfile &&
    Array.isArray(savedProfile.teachSkills) &&
    savedProfile.teachSkills.length > 0
      ? savedProfile.teachSkills[0]
      : student.learnSkills[0];
  const desiredSkill = student.teachSkills[0];

  const duplicate = findExistingOutgoingRequest(
    student,
    desiredSkill,
    offeredSkill
  );
  if (duplicate) {
    showFeedbackBanner(
      "warning",
      "Duplicate Request Prevented",
      `You already have a ${duplicate.status} swap request with ${student.name}.`
    );
    updateModalRequestState(student);
    return;
  }

  const newRequest = {
    id: `out-${Date.now()}`,
    studentId: student.id,
    studentName: student.name,
    college: student.college,
    academic: student.academic,
    desiredSkill,
    offeredSkill,
    status: "Pending",
    source: "Discover",
    createdAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  outgoingRequests.unshift(newRequest);
  saveOutgoingRequests();
  renderStudentDirectory();
  renderOutgoingRequests();
  updateRequestCounters();
  updateModalRequestState(student);

  showFeedbackBanner(
    "success",
    `Swap Request Created (${student.name})`,
    `Saved locally in your browser with Pending status. Remember: demo requests are not delivered to other students over a network.`
  );
}

/* --------------------------------------------------------------------------
   6. Render & Manage Incoming Requests (Accept / Reject)
   -------------------------------------------------------------------------- */
function renderIncomingRequests() {
  const container = document.getElementById("incoming-requests-list");
  container.innerHTML = "";

  if (incomingRequests.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-requests-note";
    empty.textContent = "No incoming demo requests.";
    container.appendChild(empty);
    return;
  }

  incomingRequests.forEach((req) => {
    const item = document.createElement("article");
    item.className = "request-item-card";

    const top = document.createElement("div");
    top.className = "request-item-top";

    const leftInfo = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.textContent = req.studentName;
    const collegeEl = document.createElement("p");
    collegeEl.className = "request-meta";
    collegeEl.textContent = `${req.academic} • ${req.college}`;
    leftInfo.append(nameEl, collegeEl);

    const statusBadge = createStatusBadge(req.status);
    top.append(leftInfo, statusBadge);

    const swapDetails = document.createElement("div");
    swapDetails.className = "request-skill-pair";

    const offerTag = document.createElement("span");
    offerTag.className = "tag tag-teach";
    offerTag.textContent = `Offers: ${req.offeringSkill}`;

    const wantTag = document.createElement("span");
    wantTag.className = "tag tag-learn";
    wantTag.textContent = `Wants: ${req.requestingSkill}`;

    swapDetails.append(offerTag, wantTag);

    const noteEl = document.createElement("p");
    noteEl.className = "request-note";
    noteEl.textContent = req.note;

    const actions = document.createElement("div");
    actions.className = "request-item-actions";

    if (req.status === "Pending") {
      const acceptBtn = document.createElement("button");
      acceptBtn.type = "button";
      acceptBtn.className = "btn btn-primary btn-sm";
      acceptBtn.textContent = "Accept";
      acceptBtn.addEventListener("click", () =>
        updateIncomingStatus(req.id, "Accepted")
      );

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn btn-danger-ghost btn-sm";
      rejectBtn.textContent = "Reject";
      rejectBtn.addEventListener("click", () =>
        updateIncomingStatus(req.id, "Rejected")
      );

      actions.append(acceptBtn, rejectBtn);
    } else {
      const resolvedNote = document.createElement("span");
      resolvedNote.className = "request-resolved-text";
      resolvedNote.textContent =
        req.status === "Accepted"
          ? "Swap accepted — saved locally."
          : "Request rejected — saved locally.";
      actions.appendChild(resolvedNote);
    }

    item.append(top, swapDetails, noteEl, actions);
    container.appendChild(item);
  });
}

function updateIncomingStatus(requestId, newStatus) {
  const target = incomingRequests.find((req) => req.id === requestId);
  if (!target) return;

  target.status = newStatus;
  saveIncomingRequests();
  renderIncomingRequests();
  updateRequestCounters();

  showFeedbackBanner(
    newStatus === "Accepted" ? "success" : "warning",
    `Incoming Request ${newStatus}`,
    `Updated demo request from ${target.studentName} to "${newStatus}" in localStorage.`
  );
}

/* --------------------------------------------------------------------------
   7. Render & Manage Outgoing Requests
   -------------------------------------------------------------------------- */
function renderOutgoingRequests() {
  const container = document.getElementById("outgoing-requests-list");
  container.innerHTML = "";

  if (outgoingRequests.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-requests-box";
    empty.innerHTML =
      "<p>You haven’t sent any swap requests yet. Click <strong>Send Swap Request</strong> on any student card above to create one.</p>";
    container.appendChild(empty);
    return;
  }

  outgoingRequests.forEach((req) => {
    const item = document.createElement("article");
    item.className = "request-item-card";

    const top = document.createElement("div");
    top.className = "request-item-top";

    const leftInfo = document.createElement("div");
    const nameEl = document.createElement("h3");
    nameEl.textContent = req.studentName;
    const collegeEl = document.createElement("p");
    collegeEl.className = "request-meta";
    collegeEl.textContent = `${req.academic} • ${req.college}`;
    leftInfo.append(nameEl, collegeEl);

    const statusBadge = createStatusBadge(req.status);
    top.append(leftInfo, statusBadge);

    const swapDetails = document.createElement("div");
    swapDetails.className = "request-skill-pair";

    const learnTag = document.createElement("span");
    learnTag.className = "tag tag-teach";
    learnTag.textContent = `Requested: ${req.desiredSkill}`;

    const offerTag = document.createElement("span");
    offerTag.className = "tag tag-learn";
    offerTag.textContent = `Your Offer: ${req.offeredSkill}`;

    swapDetails.append(learnTag, offerTag);

    const footerRow = document.createElement("div");
    footerRow.className = "request-item-actions";

    const timeNote = document.createElement("span");
    timeNote.className = "request-resolved-text";
    timeNote.textContent = `Demo request saved at ${req.createdAt}`;

    footerRow.appendChild(timeNote);

    if (req.status === "Pending") {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-secondary btn-sm";
      cancelBtn.textContent = "Cancel Request";
      cancelBtn.addEventListener("click", () => cancelOutgoingRequest(req.id));
      footerRow.appendChild(cancelBtn);
    }

    item.append(top, swapDetails, footerRow);
    container.appendChild(item);
  });
}

function cancelOutgoingRequest(requestId) {
  const target = outgoingRequests.find((req) => req.id === requestId);
  outgoingRequests = outgoingRequests.filter((req) => req.id !== requestId);
  saveOutgoingRequests();
  renderAllViews();

  if (currentModalStudent && target && currentModalStudent.id === target.studentId) {
    updateModalRequestState(currentModalStudent);
  }

  if (target) {
    showFeedbackBanner(
      "warning",
      "Outgoing Request Cancelled",
      `Removed your local demo request to ${target.studentName}.`
    );
  }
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

function updateRequestCounters() {
  document.getElementById("incoming-count-badge").textContent =
    incomingRequests.length;
  document.getElementById("outgoing-count-badge").textContent =
    outgoingRequests.length;
  document.getElementById("hero-incoming-count").textContent =
    incomingRequests.length;
  document.getElementById("hero-outgoing-count").textContent =
    outgoingRequests.length;
}

/* --------------------------------------------------------------------------
   8. View Student Profile Modal
   -------------------------------------------------------------------------- */
function initProfileModal() {
  const overlay = document.getElementById("profile-modal-overlay");
  const closeBtn = document.getElementById("view-modal-close-btn");
  const dismissBtn = document.getElementById("view-modal-dismiss-btn");
  const requestBtn = document.getElementById("view-modal-request-btn");

  closeBtn.addEventListener("click", closeProfileModal);
  dismissBtn.addEventListener("click", closeProfileModal);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeProfileModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) {
      closeProfileModal();
    }
  });

  requestBtn.addEventListener("click", () => {
    if (currentModalStudent) {
      handleSendSwapRequest(currentModalStudent);
    }
  });
}

function openProfileModal(student) {
  currentModalStudent = student;
  const overlay = document.getElementById("profile-modal-overlay");

  document.getElementById("view-modal-avatar").textContent = getInitials(
    student.name
  );
  document.getElementById("view-modal-name").textContent = student.name;
  document.getElementById("view-modal-academic").textContent = student.academic;
  document.getElementById("view-modal-college").textContent = student.college;
  document.getElementById("view-modal-bio").textContent = student.bio;

  renderTagList("view-modal-teach-tags", student.teachSkills, "tag tag-teach");
  renderTagList("view-modal-learn-tags", student.learnSkills, "tag tag-learn");
  renderTagList("view-modal-day-tags", student.availableDays, "tag tag-day");
  renderTagList("view-modal-time-tags", student.availableTimes, "tag tag-time");

  updateModalRequestState(student);
  overlay.hidden = false;
  document.getElementById("view-modal-close-btn").focus();
}

function updateModalRequestState(student) {
  const requestBtn = document.getElementById("view-modal-request-btn");
  const feedbackEl = document.getElementById("view-modal-feedback");
  if (!requestBtn || !student) return;

  const existing = findExistingOutgoingRequest(student);
  configureSendRequestButton(requestBtn, existing);

  if (existing) {
    feedbackEl.textContent = `Demo swap request status: ${existing.status} (saved locally in browser).`;
    feedbackEl.hidden = false;
  } else {
    feedbackEl.hidden = true;
  }
}

function closeProfileModal() {
  document.getElementById("profile-modal-overlay").hidden = true;
  currentModalStudent = null;
}

/* --------------------------------------------------------------------------
   9. Feedback Banner & Small Helpers
   -------------------------------------------------------------------------- */
function showFeedbackBanner(type, title, message) {
  const banner = document.getElementById("discover-feedback-banner");
  const icon = document.getElementById("discover-feedback-icon");
  const titleEl = document.getElementById("discover-feedback-title");
  const textEl = document.getElementById("discover-feedback-text");

  banner.classList.remove("alert-success", "alert-warning");
  banner.classList.add(type === "success" ? "alert-success" : "alert-warning");
  icon.textContent = type === "success" ? "✓" : "!";
  titleEl.textContent = title;
  textEl.textContent = message;
  banner.hidden = false;
}

function renderTagList(containerId, items, className) {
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
