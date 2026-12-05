const postGrid = document.querySelector("#post-grid");
const postCount = document.querySelector("#post-count");
const searchInput = document.querySelector("#post-search");
const categoryFilters = document.querySelector("#category-filters");
let posts = [];
let activeCategory = "All";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function renderFilters() {
  const categories = ["All", ...new Set(posts.map((post) => post.category))];
  categoryFilters.replaceChildren();

  for (const category of categories) {
    const button = createElement("button", "writing-category", category);
    button.type = "button";
    button.setAttribute("aria-pressed", String(category === activeCategory));
    button.classList.toggle("is-active", category === activeCategory);
    const count = category === "All"
      ? posts.length
      : posts.filter((post) => post.category === category).length;
    const countElement = createElement("span", "", String(count));
    button.append(countElement);
    button.addEventListener("click", () => {
      activeCategory = category;
      renderFilters();
      renderPosts();
    });
    categoryFilters.append(button);
  }
}

function renderPosts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visiblePosts = posts.filter((post) => {
    const matchesCategory = activeCategory === "All" || post.category === activeCategory;
    const searchableText = [post.title, post.excerpt, post.category, ...post.tags]
      .join(" ")
      .toLocaleLowerCase();
    return matchesCategory && searchableText.includes(query);
  });

  postCount.textContent = String(visiblePosts.length);
  postGrid.replaceChildren();

  if (visiblePosts.length === 0) {
    postGrid.append(createElement("p", "empty-state", "No posts match that search. Try another topic or category."));
    return;
  }

  const total = posts.length;
  for (let index = 0; index < visiblePosts.length; index += 1) {
    const post = visiblePosts[index];
    const row = createElement("article", "writing-row");

    const link = createElement("a", "writing-row-link");
    link.href = post.url;
    link.setAttribute("aria-label", `Read ${post.title}`);
    if (new URL(post.url, window.location.href).origin !== window.location.origin) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    const number = createElement("span", "writing-index-number", String(total - index).padStart(2, "0"));
    const name = createElement("div", "writing-name");
    name.append(createElement("h2", "", post.title));
    name.append(createElement("p", "", post.excerpt));

    const topic = createElement("span", "writing-topic");
    topic.append(createElement("i"));
    topic.append(document.createTextNode(post.category));

    const tags = createElement("span", "writing-tags", post.tags.slice(0, 3).map((tag) => `#${tag}`).join(" · "));
    const date = createElement("time", "writing-date", formatShortDate(post.date));
    date.dateTime = post.date;

    row.append(link, number, name, topic, tags, date);
    postGrid.append(row);
  }
}

async function loadPosts() {
  try {
    const response = await fetch("posts/posts.json");
    if (!response.ok) throw new Error(`Could not load posts (${response.status}).`);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("The post index must contain a JSON array.");

    posts = data
      .map((post) => {
        if (
          !post ||
          typeof post.title !== "string" ||
          typeof post.excerpt !== "string" ||
          typeof post.category !== "string" ||
          typeof post.date !== "string" ||
          typeof post.url !== "string" ||
          !Array.isArray(post.tags) ||
          !post.tags.every((tag) => typeof tag === "string")
        ) {
          throw new Error("A post entry is missing a required field.");
        }
        return post;
      })
      .sort((first, second) => second.date.localeCompare(first.date));

    renderFilters();
    renderPosts();
  } catch (error) {
    postGrid.replaceChildren(
      createElement("p", "empty-state", "Posts could not be loaded. Check posts/posts.json and refresh the page."),
    );
    postCount.textContent = "Post index unavailable";
    console.error("Blog post index failed to load:", error);
  }
}

searchInput.addEventListener("input", renderPosts);
loadPosts();
