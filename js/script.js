/* ==========================================================================
   SkillSwap JavaScript
   Handles navigation, dynamic skill cards, filtering, search, swap builder,
   and FAQ accordions using clean, beginner-friendly vanilla JS.
   ========================================================================== */

// 1. Sample Campus Skills Data
const skillsData = [
  {
    id: 1,
    title: "Python & Data Analysis",
    category: "tech",
    categoryLabel: "Tech & Coding",
    emoji: "💻",
    description:
      "Learn Python fundamentals, pandas data frames, and building your first campus project.",
    mentor: "Ananya R.",
    major: "Computer Science ’27",
    wantsToLearn: "Acoustic Guitar",
  },
  {
    id: 2,
    title: "UI/UX Design in Figma",
    category: "design",
    categoryLabel: "Design & Media",
    emoji: "🎨",
    description:
      "Design clean mobile screens, reusable components, and interactive prototypes from scratch.",
    mentor: "Marcus T.",
    major: "Graphic Design ’26",
    wantsToLearn: "HTML & CSS",
  },
  {
    id: 3,
    title: "Acoustic Guitar Basics",
    category: "music",
    categoryLabel: "Music & Arts",
    emoji: "🎸",
    description:
      "Master open chords, strumming patterns, and play your first three campfire songs.",
    mentor: "Leo Brooks",
    major: "Music & Audio ’26",
    wantsToLearn: "Python Basics",
  },
  {
    id: 4,
    title: "Calculus II & Linear Algebra",
    category: "academics",
    categoryLabel: "Academics",
    emoji: "📐",
    description:
      "Step-by-step exam prep for integration techniques, series, matrices, and eigenvalues.",
    mentor: "Elena Chen",
    major: "Applied Math ’27",
    wantsToLearn: "Public Speaking",
  },
  {
    id: 5,
    title: "Conversational Spanish",
    category: "languages",
    categoryLabel: "Languages",
    emoji: "🗣️",
    description:
      "Practice everyday campus conversations, pronunciation, and real-world travel phrases.",
    mentor: "Carlos Vega",
    major: "International Studies ’26",
    wantsToLearn: "Video Editing",
  },
  {
    id: 6,
    title: "Short-Form Video Editing",
    category: "design",
    categoryLabel: "Design & Media",
    emoji: "🎬",
    description:
      "Cut snappy club reels, add clean captions, and balance audio using free editing tools.",
    mentor: "Priya Nair",
    major: "Media Arts ’28",
    wantsToLearn: "Excel Modeling",
  },
];

// Track active filter and search query
let activeCategory = "all";
let searchQuery = "";
let latestPreviewCard = null;

// Wait until the HTML document is fully loaded
document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  initSkillDirectory();
  initSwapBuilder();
  initFaqAccordion();
  initFooterShortcuts();
  setCurrentYear();
});

/* --------------------------------------------------------------------------
   2. Navbar Scroll Effect & Mobile Menu Toggle
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById("navbar");
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");

  // Add subtle shadow/border when user scrolls down
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 10);
  });

  // Toggle mobile navigation drawer
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.classList.toggle("active", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  // Close mobile menu after clicking any navigation link
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* --------------------------------------------------------------------------
   3. Popular Skills Rendering, Filtering & Search
   -------------------------------------------------------------------------- */
function initSkillDirectory() {
  const filterButtons = document.querySelectorAll(".filter-btn");
  const searchInput = document.getElementById("skill-search");
  const resetBtn = document.getElementById("reset-filters-btn");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      updateActiveFilterButton(activeCategory);
      renderSkills();
    });
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    renderSkills();
  });

  resetBtn.addEventListener("click", () => {
    activeCategory = "all";
    searchQuery = "";
    searchInput.value = "";
    updateActiveFilterButton("all");
    renderSkills();
  });

  // Initial render
  renderSkills();
}

function updateActiveFilterButton(category) {
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === category);
  });
}

function renderSkills() {
  const grid = document.getElementById("skills-grid");
  const emptyState = document.getElementById("skills-empty");

  const filteredSkills = skillsData.filter((skill) => {
    const matchesCategory =
      activeCategory === "all" || skill.category === activeCategory;

    const searchableText = [
      skill.title,
      skill.categoryLabel,
      skill.description,
      skill.mentor,
      skill.wantsToLearn,
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  grid.innerHTML = "";

  if (filteredSkills.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  filteredSkills.forEach((skill) => {
    const card = createSkillCardElement(skill);
    grid.appendChild(card);
  });
}

function createSkillCardElement(skill) {
  const article = document.createElement("article");
  article.className = "skill-card";

  // Build elements safely with textContent to avoid HTML injection
  const top = document.createElement("div");
  top.className = "skill-card-top";

  const emoji = document.createElement("span");
  emoji.className = "skill-emoji";
  emoji.setAttribute("aria-hidden", "true");
  emoji.textContent = skill.emoji;

  const badge = document.createElement("span");
  badge.className = "skill-category-badge";
  badge.textContent = skill.categoryLabel;

  top.append(emoji, badge);

  const title = document.createElement("h3");
  title.textContent = skill.title;

  const desc = document.createElement("p");
  desc.textContent = skill.description;

  const mentorBox = document.createElement("div");
  mentorBox.className = "skill-mentor";

  const mentorName = document.createElement("strong");
  mentorName.textContent = `${skill.mentor} (${skill.major})`;

  const mentorWants = document.createElement("span");
  mentorWants.textContent = `Wants to learn: ${skill.wantsToLearn}`;

  mentorBox.append(mentorName, mentorWants);

  const footer = document.createElement("div");
  footer.className = "skill-card-footer";

  const teachTag = document.createElement("span");
  teachTag.className = "tag tag-teach";
  teachTag.textContent = "Peer Swap";

  const requestBtn = document.createElement("button");
  requestBtn.type = "button";
  requestBtn.className = "btn btn-secondary btn-sm";
  requestBtn.textContent = "Request Swap";
  requestBtn.addEventListener("click", () => prefillSwapBuilder(skill));

  footer.append(teachTag, requestBtn);
  article.append(top, title, desc, mentorBox, footer);

  return article;
}

// Pre-fills the "Get Started" form when a user clicks Request Swap on any card
function prefillSwapBuilder(skill) {
  const learnInput = document.getElementById("learn-skill");
  const teachInput = document.getElementById("teach-skill");
  const getStartedSection = document.getElementById("get-started");

  learnInput.value = skill.title;
  if (!teachInput.value.trim()) {
    teachInput.value = skill.wantsToLearn;
  }

  getStartedSection.scrollIntoView({ behavior: "smooth" });
  document.getElementById("student-name").focus();
}

/* --------------------------------------------------------------------------
   4. Interactive "Get Started" Swap Card Builder
   -------------------------------------------------------------------------- */
function initSwapBuilder() {
  const form = document.getElementById("swap-form");
  const errorBox = document.getElementById("form-error");
  const previewBox = document.getElementById("swap-preview-result");
  const addToBoardBtn = document.getElementById("add-to-board-btn");
  const addedFeedback = document.getElementById("added-feedback");

  const categoryMap = {
    tech: { label: "Tech & Coding", emoji: "💻" },
    design: { label: "Design & Media", emoji: "🎨" },
    music: { label: "Music & Arts", emoji: "🎵" },
    academics: { label: "Academics", emoji: "📚" },
    languages: { label: "Languages", emoji: "🗣️" },
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("student-name").value.trim();
    const major = document.getElementById("student-major").value.trim();
    const teach = document.getElementById("teach-skill").value.trim();
    const learn = document.getElementById("learn-skill").value.trim();
    const category = document.getElementById("skill-category").value;
    const mode = document.getElementById("meetup-mode").value;

    if (!name || !major || !teach || !learn) {
      errorBox.textContent =
        "Please fill in your name, major, a skill to teach, and a skill to learn.";
      errorBox.hidden = false;
      previewBox.hidden = true;
      return;
    }

    errorBox.hidden = true;
    addedFeedback.hidden = true;
    addToBoardBtn.disabled = false;

    // Populate live preview card
    document.getElementById("preview-mode-text").textContent = mode;
    document.getElementById("preview-title").textContent = `${name}’s Skill Swap`;
    document.getElementById("preview-meta").textContent = major;
    document.getElementById("preview-teach-tag").textContent = `Teaches: ${teach}`;
    document.getElementById("preview-learn-tag").textContent = `Wants: ${learn}`;

    // Find potential matches in existing skillsData
    const matches = skillsData.filter((item) => {
      const l = learn.toLowerCase();
      const t = teach.toLowerCase();
      return (
        item.title.toLowerCase().includes(l) ||
        l.includes(item.title.toLowerCase()) ||
        item.wantsToLearn.toLowerCase().includes(t)
      );
    });

    const matchesBox = document.getElementById("preview-matches");
    if (matches.length > 0) {
      const names = matches.map((m) => `${m.mentor} (${m.title})`).join(", ");
      matchesBox.textContent = `Suggested campus match: ${names}`;
    } else {
      matchesBox.textContent =
        "No exact match listed yet—add your card to the Popular Skills board so fellow students can find you!";
    }

    latestPreviewCard = {
      id: Date.now(),
      title: teach,
      category,
      categoryLabel: categoryMap[category].label,
      emoji: categoryMap[category].emoji,
      description: `Available for ${mode.toLowerCase()} swap sessions with fellow students.`,
      mentor: name,
      major,
      wantsToLearn: learn,
    };

    previewBox.hidden = false;
  });

  // Allow adding the previewed card into the local session's skills list
  addToBoardBtn.addEventListener("click", () => {
    if (!latestPreviewCard) return;

    skillsData.unshift(latestPreviewCard);
    activeCategory = "all";
    searchQuery = "";
    document.getElementById("skill-search").value = "";
    updateActiveFilterButton("all");
    renderSkills();

    addToBoardBtn.disabled = true;
    addedFeedback.hidden = false;
  });
}

/* --------------------------------------------------------------------------
   5. FAQ Accordion
   -------------------------------------------------------------------------- */
function initFaqAccordion() {
  const faqButtons = document.querySelectorAll(".faq-question");

  faqButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const isExpanded = button.getAttribute("aria-expanded") === "true";
      const answer = button.nextElementSibling;

      // Close other items for a tidy accordion experience
      faqButtons.forEach((otherBtn) => {
        otherBtn.setAttribute("aria-expanded", "false");
        otherBtn.nextElementSibling.hidden = true;
      });

      if (!isExpanded) {
        button.setAttribute("aria-expanded", "true");
        answer.hidden = false;
      }
    });
  });
}

/* --------------------------------------------------------------------------
   6. Footer Category Shortcuts & Copyright Year
   -------------------------------------------------------------------------- */
function initFooterShortcuts() {
  document.querySelectorAll(".footer-category-link").forEach((link) => {
    link.addEventListener("click", () => {
      const category = link.dataset.category;
      activeCategory = category;
      updateActiveFilterButton(category);
      renderSkills();
    });
  });
}

function setCurrentYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}
