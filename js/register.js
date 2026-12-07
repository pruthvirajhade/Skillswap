/* ==========================================================================
   SkillSwap Student Registration & Profile Creation JavaScript
   Handles multi-select skill chips, custom skill addition, availability
   selection, field validation, and localStorage persistence.
   ========================================================================== */

const STORAGE_KEY = "skillswap_student_profile";

const PRESET_SKILLS = [
  "Python",
  "HTML & CSS",
  "JavaScript",
  "UI/UX Figma",
  "Data Analysis",
  "Acoustic Guitar",
  "Video Editing",
  "Calculus & Math",
  "Public Speaking",
  "Spanish",
  "Photography",
  "Excel Modeling",
];

const AVAILABLE_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const AVAILABLE_TIME_SLOTS = [
  "Morning (8 AM – 12 PM)",
  "Afternoon (12 PM – 4 PM)",
  "Evening (4 PM – 8 PM)",
  "Night (8 PM – 10 PM)",
];

// Mutable lists so users can add custom skills
const teachSkillOptions = [...PRESET_SKILLS];
const learnSkillOptions = [...PRESET_SKILLS];

document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  initChipSelectors();
  initCustomSkillAdders();
  initRegistrationForm();
  initProfileActions();
  loadSavedProfile();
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
   2. Multi-Select Chip Rendering (Skills, Days, Time Slots)
   -------------------------------------------------------------------------- */
function initChipSelectors() {
  renderChipGrid("teach-skills-grid", teachSkillOptions, "teachSkills", "teach-count");
  renderChipGrid("learn-skills-grid", learnSkillOptions, "learnSkills", "learn-count");
  renderChipGrid("available-days-grid", AVAILABLE_DAYS, "availableDays", "days-count");
  renderChipGrid(
    "available-times-grid",
    AVAILABLE_TIME_SLOTS,
    "availableTimes",
    "times-count"
  );
}

function renderChipGrid(containerId, items, groupName, countId, selectedValues = []) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  items.forEach((itemValue) => {
    const label = document.createElement("label");
    label.className = "chip-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = groupName;
    checkbox.value = itemValue;
    checkbox.checked = selectedValues.includes(itemValue);

    const text = document.createElement("span");
    text.textContent = itemValue;

    if (checkbox.checked) {
      label.classList.add("selected");
    }

    checkbox.addEventListener("change", () => {
      label.classList.toggle("selected", checkbox.checked);
      updateSelectionCount(groupName, countId);
    });

    label.append(checkbox, text);
    container.appendChild(label);
  });

  updateSelectionCount(groupName, countId);
}

function getSelectedValues(groupName) {
  return Array.from(
    document.querySelectorAll(`input[name="${groupName}"]:checked`)
  ).map((input) => input.value);
}

function updateSelectionCount(groupName, countId) {
  const count = getSelectedValues(groupName).length;
  const counterEl = document.getElementById(countId);
  if (counterEl) {
    counterEl.textContent = `${count} selected`;
  }
}

/* --------------------------------------------------------------------------
   3. Custom Skill Additions for Teach & Learn
   -------------------------------------------------------------------------- */
function initCustomSkillAdders() {
  setupCustomAdder({
    inputId: "custom-teach-input",
    buttonId: "add-teach-btn",
    optionsList: teachSkillOptions,
    gridId: "teach-skills-grid",
    groupName: "teachSkills",
    countId: "teach-count",
  });

  setupCustomAdder({
    inputId: "custom-learn-input",
    buttonId: "add-learn-btn",
    optionsList: learnSkillOptions,
    gridId: "learn-skills-grid",
    groupName: "learnSkills",
    countId: "learn-count",
  });
}

function setupCustomAdder({
  inputId,
  buttonId,
  optionsList,
  gridId,
  groupName,
  countId,
}) {
  const input = document.getElementById(inputId);
  const button = document.getElementById(buttonId);

  const addSkill = () => {
    const rawValue = input.value.trim();
    if (!rawValue) return;

    // Prevent case-insensitive duplicates
    const existing = optionsList.find(
      (item) => item.toLowerCase() === rawValue.toLowerCase()
    );
    const currentSelected = getSelectedValues(groupName);

    if (!existing) {
      optionsList.push(rawValue);
      currentSelected.push(rawValue);
    } else if (!currentSelected.includes(existing)) {
      currentSelected.push(existing);
    }

    renderChipGrid(gridId, optionsList, groupName, countId, currentSelected);
    input.value = "";
    input.focus();
  };

  button.addEventListener("click", addSkill);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addSkill();
    }
  });
}

/* --------------------------------------------------------------------------
   4. Form Validation & Saving to localStorage
   -------------------------------------------------------------------------- */
function initRegistrationForm() {
  const form = document.getElementById("registration-form");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearValidationErrors();

    const fullName = document.getElementById("reg-full-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const college = document.getElementById("reg-college").value.trim();
    const department = document.getElementById("reg-department").value.trim();
    const yearOfStudy = document.getElementById("reg-year").value;
    const teachSkills = getSelectedValues("teachSkills");
    const learnSkills = getSelectedValues("learnSkills");
    const availableDays = getSelectedValues("availableDays");
    const availableTimes = getSelectedValues("availableTimes");

    const errors = [];

    if (fullName.length < 2) {
      showFieldError("reg-full-name", "error-full-name", "Please enter your full name.");
      errors.push("Full Name");
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      showFieldError("reg-email", "error-email", "Please enter a valid email address.");
      errors.push("Email Address");
    }

    if (!college) {
      showFieldError("reg-college", "error-college", "Please enter your college name.");
      errors.push("College Name");
    }

    if (!department) {
      showFieldError("reg-department", "error-department", "Please enter your department.");
      errors.push("Department");
    }

    if (!yearOfStudy) {
      showFieldError("reg-year", "error-year", "Please select your year of study.");
      errors.push("Year of Study");
    }

    if (teachSkills.length === 0) {
      showFieldError(
        "teach-skills-grid",
        "error-teach",
        "Select at least one skill you can teach."
      );
      errors.push("Skills I Can Teach");
    }

    if (learnSkills.length === 0) {
      showFieldError(
        "learn-skills-grid",
        "error-learn",
        "Select at least one skill you want to learn."
      );
      errors.push("Skills I Want To Learn");
    }

    if (availableDays.length === 0) {
      showFieldError(
        "available-days-grid",
        "error-days",
        "Select at least one available day."
      );
      errors.push("Available Days");
    }

    if (availableTimes.length === 0) {
      showFieldError(
        "available-times-grid",
        "error-times",
        "Select at least one preferred time slot."
      );
      errors.push("Preferred Time Slots");
    }

    const errorBanner = document.getElementById("reg-error-banner");
    const successBanner = document.getElementById("reg-success-banner");

    if (errors.length > 0) {
      successBanner.hidden = true;
      errorBanner.textContent = `Please complete the required fields: ${errors.join(", ")}.`;
      errorBanner.hidden = false;
      errorBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    errorBanner.hidden = true;

    let existingCreatedAt = new Date().toISOString();
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      if (existingRaw) {
        const existingParsed = JSON.parse(existingRaw);
        if (existingParsed && existingParsed.createdAt) {
          existingCreatedAt = existingParsed.createdAt;
        }
      }
    } catch (ignoreError) {
      // Ignore invalid existing JSON and overwrite safely
    }

    const profileData = {
      fullName,
      email,
      college,
      department,
      yearOfStudy,
      teachSkills,
      learnSkills,
      availableDays,
      availableTimes,
      createdAt: existingCreatedAt,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profileData));
    } catch (storageError) {
      errorBanner.textContent =
        "Unable to save profile to browser localStorage. Please check your browser storage settings.";
      errorBanner.hidden = false;
      return;
    }

    renderSavedProfile(profileData);

    const successText = document.getElementById("reg-success-text");
    successText.textContent = `Welcome, ${fullName}! Your SkillSwap profile (${teachSkills.length} teach, ${learnSkills.length} learn) is saved in localStorage.`;
    successBanner.hidden = false;
    successBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function showFieldError(controlId, errorId, message) {
  const control = document.getElementById(controlId);
  const errorEl = document.getElementById(errorId);

  if (control) {
    control.classList.add("is-invalid");
  }
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }
}

function clearValidationErrors() {
  document.querySelectorAll(".is-invalid").forEach((el) => {
    el.classList.remove("is-invalid");
  });
  document.querySelectorAll(".field-error").forEach((el) => {
    el.hidden = true;
    el.textContent = "";
  });
  document.getElementById("reg-error-banner").hidden = true;
}

/* --------------------------------------------------------------------------
   5. Load, Render, Edit & Clear Saved Profile
   -------------------------------------------------------------------------- */
function loadSavedProfile() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const profile = JSON.parse(raw);
    if (!profile || typeof profile !== "object" || !profile.fullName) return;

    const normalizedProfile = {
      ...profile,
      teachSkills: Array.isArray(profile.teachSkills) ? profile.teachSkills : [],
      learnSkills: Array.isArray(profile.learnSkills) ? profile.learnSkills : [],
      availableDays: Array.isArray(profile.availableDays) ? profile.availableDays : [],
      availableTimes: Array.isArray(profile.availableTimes) ? profile.availableTimes : [],
    };

    populateFormFromProfile(normalizedProfile);
    renderSavedProfile(normalizedProfile);
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function populateFormFromProfile(profile) {
  document.getElementById("reg-full-name").value = profile.fullName || "";
  document.getElementById("reg-email").value = profile.email || "";
  document.getElementById("reg-college").value = profile.college || "";
  document.getElementById("reg-department").value = profile.department || "";
  document.getElementById("reg-year").value = profile.yearOfStudy || "";

  // Ensure any custom skills stored in localStorage appear in the chip grids
  (profile.teachSkills || []).forEach((skill) => {
    if (!teachSkillOptions.includes(skill)) {
      teachSkillOptions.push(skill);
    }
  });
  (profile.learnSkills || []).forEach((skill) => {
    if (!learnSkillOptions.includes(skill)) {
      learnSkillOptions.push(skill);
    }
  });

  renderChipGrid(
    "teach-skills-grid",
    teachSkillOptions,
    "teachSkills",
    "teach-count",
    profile.teachSkills || []
  );
  renderChipGrid(
    "learn-skills-grid",
    learnSkillOptions,
    "learnSkills",
    "learn-count",
    profile.learnSkills || []
  );
  renderChipGrid(
    "available-days-grid",
    AVAILABLE_DAYS,
    "availableDays",
    "days-count",
    profile.availableDays || []
  );
  renderChipGrid(
    "available-times-grid",
    AVAILABLE_TIME_SLOTS,
    "availableTimes",
    "times-count",
    profile.availableTimes || []
  );
}

function renderSavedProfile(profile) {
  const emptyState = document.getElementById("profile-empty-state");
  const populatedState = document.getElementById("profile-populated-state");

  document.getElementById("profile-avatar").textContent = getInitials(profile.fullName);
  document.getElementById("profile-display-name").textContent = profile.fullName;
  document.getElementById(
    "profile-display-academic"
  ).textContent = `${profile.department} • ${profile.yearOfStudy}`;
  document.getElementById("profile-display-college").textContent = profile.college;
  document.getElementById("profile-display-email").textContent = profile.email;

  if (profile.updatedAt) {
    const formattedTime = new Date(profile.updatedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    document.getElementById("profile-updated-at").textContent = `Updated ${formattedTime}`;
  }

  renderTagList("profile-teach-tags", profile.teachSkills, "tag tag-teach");
  renderTagList("profile-learn-tags", profile.learnSkills, "tag tag-learn");
  renderTagList("profile-day-tags", profile.availableDays, "tag tag-day");
  renderTagList("profile-time-tags", profile.availableTimes, "tag tag-time");

  emptyState.hidden = true;
  populatedState.hidden = false;
}

function renderTagList(containerId, items = [], className) {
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

function initProfileActions() {
  const editBtn = document.getElementById("edit-profile-btn");
  const clearBtn = document.getElementById("clear-profile-btn");

  editBtn.addEventListener("click", () => {
    const nameInput = document.getElementById("reg-full-name");
    nameInput.scrollIntoView({ behavior: "smooth", block: "center" });
    nameInput.focus();
  });

  clearBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    document.getElementById("registration-form").reset();
    clearValidationErrors();
    initChipSelectors();

    document.getElementById("reg-success-banner").hidden = true;
    document.getElementById("profile-populated-state").hidden = true;
    document.getElementById("profile-empty-state").hidden = false;
  });
}

function setCurrentYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}
