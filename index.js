const API = {
  allIssues: "https://phi-lab-server.vercel.app/api/v1/lab/issues",
  singleIssue: (id) => `https://phi-lab-server.vercel.app/api/v1/lab/issue/${id}`,
  searchIssue: (text) =>
    `https://phi-lab-server.vercel.app/api/v1/lab/issues/search?q=${encodeURIComponent(text)}`,
};


const DEMO_USER = {
  username: "admin",
  password: "admin123",
};

// App State

const state = {
  allIssues: [],visibleIssues: [], currentTab: "all",currentSearch: "",loading: false,
};

// DOM Elements
const lginpage = document.getElementById("lginpage");
const mainPage = document.getElementById("mainPage");

const usernameInput= document.getElementById("username");
const passwordInput= document.getElementById("password");

const issuecnt =document.getElementById("issuecnt");
const issueSummary = document.getElementById("issueSummary");
const opencnt =document.getElementById("opencnt");

const closecnt = document.getElementById("closecnt");
const issuesContainer = document.getElementById("issuesContainer");
const feedbackBox = document.getElementById("feedbackBox");


const loginBtn = document.getElementById("loginBtn");
const loginmsg = document.getElementById("loginmsg");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");



const tabButtons = document.querySelectorAll(".tab-btn");
const modalOverlay = document.getElementById("modalOverlay");
const modalContent = document.getElementById("modalContent");




// App Start
// if allready logged in, show main page and load issues, otherwise show login page
function init() {
  const isLoggedIn = localStorage.getItem("issue_tracker_auth") === "true";

  if (isLoggedIn) {
    showMainPage();
    loadAllIssues();
  } else {
    showlginpage();
  }

  bindEvents();
}

// main function to bind all event listeners in one place for better organizaation and readabile

function bindEvents() {
  loginBtn.addEventListener("click", login_handle);
usernameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") login_handle();
  });
 passwordInput.addEventListener("keydown", (event) =>{
    if (event.key === "Enter") login_handle();
  });
 searchBtn.addEventListener("click", search_handle);
  searchInput.addEventListener("keydown", (event) =>{
    if (event.key === "Enter") search_handle();
  });


// for every tab button 
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.currentTab = button.dataset.tab;
      state.currentSearch = "";
      searchInput.value = "";

      updateActiveTab();
      applyFilters();
      setFeedback("");
    });
  });

  // Close when clik on outside of card 
  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay) {
      closeModal();
    }
  });

//  Allow closing modal with Escape key for better UX
  document.addEventListener("keydown", (event) =>{
    if (event.key === "Escape"){
      closeModal();
    } });
}


// toggle between login page and main page
function showlginpage() {
  lginpage.classList.remove("hidden");
  mainPage.classList.add("hidden");
}

function showMainPage() {
  lginpage.classList.add("hidden");
  mainPage.classList.remove("hidden");
}


// type can be "success" or "error", default is "error" 

function setloginmsg(message,type = "error") {
  if (!message){
    loginmsg.innerHTML= "";
    return;
  }
 const boxStyle= type === "success" ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-700";

  loginmsg.innerHTML = `
    <div class="${boxStyle} rounded-xl px-4 py-3 text-sm font-medium">
      ${message}
    </div>
  `;
}

function setFeedback(message, type = "success") {
  if (!message){
    feedbackBox.innerHTML = "";
    return;
  }

  const boxStyle =type === "success" ? "bg-green-50 border border-green-200 text-green-700"  : "bg-red-50 border border-red-200 text-red-700";

  feedbackBox.innerHTML = `<div class="${boxStyle} rounded-xl px-4 py-3 text-sm font-medium">${message}</div> `;
}

// Login Logic

//
function login_handle() {
const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if(!username || !password){
    setloginmsg(" enter  username and password.");
    return;
  }

  if (username === DEMO_USER.username && password === DEMO_USER.password) {
    localStorage.setItem("issue_tracker_auth", "true");
    setloginmsg("Login successful.", "success");
    showMainPage();
    loadAllIssues();
  } else {
    setloginmsg("Invalid credentials. Use the demo username and password.");
  }
}

function handleLogout() {
  localStorage.removeItem("issue_tracker_auth");

  state.allIssues = [];
  state.visibleIssues = [];
  state.currentTab = "all";
  state.currentSearch = "";

  usernameInput.value = "";
  passwordInput.value = "";
  searchInput.value = "";

  updateActiveTab();
  setFeedback("");
  showlginpage();
}





// A helper function to fetch JSON data with error handling
async function fetchJson(url){ const response = await fetch(url);
if(!response.ok){
  throw new Error("Failed  fetch data");
 }
  return response.json();
}




//API jevabe response koruk sekhan theke issue array ber function।
function normalizeIssues(payload){
  if (Array.isArray(payload)) return payload;
if (Array.isArray(payload?.data)) return payload.data;
 if (Array.isArray(payload?.issues)) return payload.issues;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
}

function normalizeSingleIssue(payload){
  if (payload?.data) return payload.data;
 if (payload?.issue) return payload.issue;
  if (payload?.result) return payload.result;
  return payload;
}

// for Data Format Helpers
function getIssueId(issue){
  return issue.id || issue._id || issue.issueId || "";
}

function getIssueStatus(issue){
  return String(issue.status || issue.state || "").toLowerCase();
}

function getIssueAuthor(issue){
  return(
    issue.author || issue.user ||
    issue.createdBy ||
  issue.reporter ||
    issue.username ||
    "N/A"
  );
}

function getIssueLabel(issue){
  return issue.label || issue.labels || "N/A";
}

function getCreatedAt(issue){
  return issue.createdAt || issue.created_at || issue.date || "N/A";
}

function formatValue(value){
  if (value === null || value === undefined || value === "") return "N/A";
 if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "N/A";
  }

 if (typeof value === "object") {
    return value.name || value.title || value.label || JSON.stringify(value);
  }

  return String(value);
}

function formatDate(value) {
  if (!value || value === "N/A") return "N/A";

  const date = new Date(value);
 if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-US");
}

//  Style colour


function getCardBorderClass(status) {  return status === "open" ? "border-t-[4px] border-t-emerald-500"
  : "border-t-[4px] border-t-violet-500";
}

// status icon for open and closed issues
function getStatusIcon(status){
  if (status === "open"){
    return `
      <div class="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
        <img src="./assets/Open-Status.png" alt="Open status" class="w-5 h-5 object-contain">
      </div>
    `;
  }

  return `
    <div class="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
      <img src="./assets/Closed-Status.png" alt="Closed status" class="w-5 h-5 object-contain">
    </div>
  `;
}


// priority badge colors
function getPriorityClass(priority) {
  const value = String(priority || "").toUpperCase();

  if (value === "HIGH") {
    return "bg-[#FEECEC] text-[#EF4444]";
  }

  if (value === "MEDIUM") {
    return "bg-[#FFF6D1] text-[#F59E0B]";
  }

  if (value === "LOW") {
    return "bg-[#9CA3AF] text-[#EEEFF2]";
  }

  return "bg-slate-100 text-slate-500";
}

function getModalPriorityClass(priority) {
  const value = String(priority || "").toUpperCase();

  if (value === "HIGH") return "bg-red-500 text-white";
  if (value === "MEDIUM") return "bg-amber-400 text-white";
  return "bg-slate-400 text-white";
}



// Label Badges for main container
function renderLabelBadges(labelValue){
  const labels=String(labelValue)
    .split(",")
    .map((item)=>item.trim())
    .filter(Boolean);

  if (!labels.length || labels[0] === "N/A"){
    return `
      <span class="rounded-full  px-4 py-2 border border-slate-300 text-slate-500 bg-slate-50 text-sm font-medium">
        NO LABEL
      </span>
    `;
  }

  return labels
    .map((item) =>{
      const upper = item.toUpperCase();

      if (upper.includes("BUG")){
        return `
          <span class="px-4 py-2 rounded-full border border-red-300 text-red-500 bg-red-50 text-sm font-medium">
             BUG
          </span>
        `;
      }if (upper.includes("HELP")){
        return `
          <span class="px-4 py-2 rounded-full border border-amber-400 text-amber-600 bg-amber-50 text-sm font-medium">
             HELP WANTED
          </span>
        `;
      } if (upper.includes("ENHANCEMENT")) {
        return `
          <span class="px-4 py-2 rounded-full border border-emerald-300 text-emerald-600 bg-emerald-50 text-sm font-medium">
             ENHANCEMENT
          </span>
        `;
      }return `
        <span class="px-4 py-2 rounded-full border border-slate-300 text-slate-600 bg-slate-50 text-sm font-medium">
          ${item}
        </span>
      `;
    })
    .join("");
}
// Label Badges for Modal
function renderModalLabels(labelValue){
  const labels =String(labelValue)
  .split(",")
    .map((item) => item.trim())
  .filter(Boolean);

  if(!labels.length || labels[0] === "N/A") {
    return `
   <span class="px-4 py-2 rounded-full border border-slate-300 text-slate-500 bg-slate-50 text-sm font-medium">
        NO LABEL
      </span> `;}

  return labels
    .map((item) => {
      const upper = item.toUpperCase();

      if (upper.includes("BUG")) {
        return `
          <span class="px-4 py-2 rounded-full border border-red-300 text-red-500 bg-red-50 text-lg font-medium">
             BUG
          </span>
        `;
      }

      if (upper.includes("HELP")) {
        return `
          <span class="px-4 py-2 rounded-full border border-amber-400 text-amber-600 bg-amber-50 text-lg font-medium">
            HELP WANTED
          </span>
        `;
      }

      if (upper.includes("ENHANCEMENT")) {
        return `
          <span class="px-4 py-2 rounded-full border border-emerald-300 text-emerald-600 bg-emerald-50 text-lg font-medium">
            ENHANCEMENT
          </span>
        `;
      }

      return `
        <span class="px-4 py-2 rounded-full border border-slate-300 text-slate-600 bg-slate-50 text-lg font-medium">
          ${item}
        </span>
      `;
    })
    .join("");
}

// Tab UI update function to toggle active tab styles
function updateActiveTab(){
  tabButtons.forEach((button) =>{
    if (button.dataset.tab === state.currentTab) {
      button.classList.add("bg-blue-600", "text-white");
      button.classList.remove("bg-blue-50", "text-blue-700");
    }else{
      button.classList.remove("bg-blue-600", "text-white");
      button.classList.add("bg-blue-50", "text-blue-700");
    }
  });
}

// Issue Count + Summary
function getCounts(issueList) {
  const open = issueList.filter((issue) =>getIssueStatus(issue) === "open").length;
  const closed = issueList.filter((issue) =>getIssueStatus(issue) === "closed").length;

  return { open, closed };
}

function updateSummary(){
  issuecnt.textContent = state.visibleIssues.length;

  if (state.currentSearch){
    issueSummary.textContent = `Showing search results for "${state.currentSearch}"`;
  } else if (state.currentTab === "open"){
    issueSummary.textContent = "Showing oppen issues only";
  } else if (state.currentTab === "closed") {
    issueSummary.textContent = "Showing clossed issues only";
  } else {
    issueSummary.textContent = "Track and managge your project issues";
  }

  const source = state.currentSearch ? state.visibleIssues : state.allIssues;
  const counts = getCounts(source);

  opencnt.textContent = counts.open;
  closecnt.textContent = counts.closed;
}

// Render States 
function renderLoading(){
  issuesContainer.innerHTML = `
    <div class="flex items-center justify-center py-20">
    <div class="flex items-center gap-3 text-slate-600 font-semibold">
      <div class="w-8 h-8 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
        <span>loading issues</span>
    </div>
    </div>
  `;
}

function renderEmpty() {
  issuesContainer.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
    <h3 class="text-2xl font-bold mb-2">No issues found</h3>
      <p class="text-slate-500">Try changing the tab or search keyword.<p>
    </div>
  `;
}

// Card Render
function createIssueCard(issue) {
  const id =getIssueId(issue);
const status= getIssueStatus(issue);
  const title =formatValue(issue.title);
 const description = formatValue(issue.description);
  const author= formatValue(getIssueAuthor(issue));
  const priority = formatValue(issue.priority).toUpperCase();
  const label = formatValue(getIssueLabel(issue));
  const createdAt= formatDate(getCreatedAt(issue));



  return `
    <div class="issue-card bg-white rounded-xl border border-slate-200 ${getCardBorderClass(
        status
      )} shadow-sm hover:shadow-md transition overflow-hidden cursor-pointer"
      data-id="${id}"
    >
      <div class="p-6">
        <div class="flex items-start justify-between mb-5">
          ${getStatusIcon(status)}

     <span class="px-5 py-2 rounded-full text-[14px] font-semibold min-w-[120px] text-center ${getPriorityClass(
            priority
          )}">
            ${priority}
          </span>
        </div>

        <h3 class="text-[20px] leading-[1.35] font-semibold text-slate-800 mb-4 min-h-[84px]"> ${title}
        </h3>
        <p class="text-slate-500 text-[16px] leading-8 mb-5 min-h-[96px] overflow-hidden">
          ${description}
        </p>


    <div class="flex flex-wrap gap-3">
          ${renderLabelBadges(label)}
        </div>
   </div>

      <div class="border-t border-slate-200 px-6 py-5 text-slate-500 text-[15px] space-y-3">
        <p>#${id} by ${author}</p>
        <p>${createdAt}</p>
      </div>
    </div>
  `;
}

function renderIssues() {
  if (state.loading) {
    renderLoading();
    return;
  } if (!state.visibleIssues.length) {
    renderEmpty();
    return;
  }

issuesContainer.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      ${state.visibleIssues.map(createIssueCard).join("")}
    </div>
  `;

  document.querySelectorAll(".issue-card").forEach((card) => {
    card.addEventListener("click", () => {
      const issueId = card.dataset.id;
      openIssueModal(issueId);
    });
  });
}

// Filter + Search

function applyFilters() {
  let filteredIssues =[...state.allIssues];

  if (state.currentTab !=="all") {
    filteredIssues = filteredIssues.filter(
      (issue) => getIssueStatus(issue) ===state.currentTab
    );
  } if (state.currentSearch) {
    const searchText = state.currentSearch.toLowerCase();

    filteredIssues = filteredIssues.filter((issue) => {
      const title = formatValue(issue.title).toLowerCase();
      const description = formatValue(issue.description).toLowerCase();
      const author = formatValue(getIssueAuthor(issue)).toLowerCase();
      const label = formatValue(getIssueLabel(issue)).toLowerCase();

      return (
        title.includes(searchText) ||
        description.includes(searchText) ||
        author.includes(searchText) ||
        label.includes(searchText)
      );
    });
  }

  state.visibleIssues = filteredIssues;
  renderIssues();
  updateSummary();
}

async function loadAllIssues() {
  state.loading = true;
  state.currentSearch = "";
  searchInput.value = "";
  setFeedback("");
  renderIssues();

  try {
const response = await fetchJson(API.allIssues);
  state.allIssues = normalizeIssues(response);
    applyFilters();
  } catch (error) {
    issuesContainer.innerHTML = `<div class="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 font-medium">
        Failed  load issues, please try again.
      </div>
    `;
  } finally {
    state.loading = false;
    renderIssues();
    updateSummary();
  }
}

async function search_handle() {
  const query = searchInput.value.trim();
 if (!query){
    state.currentSearch = "";
    applyFilters();
    setFeedback("Search cleared.");
    return;
  }

  state.loading = true;
state.currentSearch= query;
renderIssues();
setFeedback("");

  try{
    const response = await fetchJson(API.searchIssue(query));
    let searchedIssues = normalizeIssues(response);

    if (state.currentTab !== "all") {
      searchedIssues = searchedIssues.filter(
        (issue) => getIssueStatus(issue) === state.currentTab
      );
    }

    state.visibleIssues = searchedIssues;
    setFeedback(`Found ${searchedIssues.length} issue(s) for "${query}".`);
  } catch (error) {
    state.visibleIssues = [];
    setFeedback("Search failed. Please try again.", "error");
  } finally {
    state.loading = false;
    renderIssues();
    updateSummary();
  }
}

// Modal
async function openIssueModal(issueId) {
  if (!issueId) return;

  modalOverlay.classList.remove("hidden");
  modalOverlay.classList.add("flex");

  modalContent.innerHTML = `
    <div class="flex items-center justify-center py-16">
      <div class="flex items-center gap-3 text-slate-600 font-semibold">
        <div class="w-8 h-8 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
        <span>loading issue details...</span>
      </div>
    </div>
  `;

  try{
    const response = await fetchJson(API.singleIssue(issueId));
    const issue = normalizeSingleIssue(response);
    renderModal(issue);
  } catch (error) {
    modalContent.innerHTML = `
      <div class="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-medium">
        Failed to load issue details.
      </div>
    `;
  }
}
//show issue ful details in modal pop up when clik on card
function renderModal(issue) {
  const status = formatValue(getIssueStatus(issue));
const author = formatValue(getIssueAuthor(issue));
  const createdAt = formatDate(getCreatedAt(issue));
  const title = formatValue(issue.title);
const priority = formatValue(issue.priority).toUpperCase();
  const label = formatValue(getIssueLabel(issue));
  const description = formatValue(issue.description);

  const statusBadge =
    status === "open"? `<span class="inline-flex items-center px-4 py-1   rounded-full   bg-emerald-500 text-white   text-sm font-medium">Opened</span>`
      : `<span class="inline-flex items-center   px-4 py-1 rounded-full bg-violet-500 text-white text-sm font-medium">Closed</span>`;

  modalContent.innerHTML = `
    <div class="space-y-10 px-4 py-6">
      <div>
        <h2 class="text-3xl  md:text-4xl  font-bold text-slate-800  mb-4">
          ${title}
        </h2>
   <div class="flex flex-wrap items-center gap-3   text-slate-500 text-lg">
          ${statusBadge}
          <span>•</span>
          <span>Opened by ${author}</span>
          <span>•</span>
          <span>${createdAt}</span>
        </div>
      </div>
      <div class="flex flex-wrap gap-3">
        ${renderModalLabels(label)}
      </div>

      <p class="text-[20px]   leading-9 text-slate-500">
        ${description}
      </p>
      <div class="bg-slate-50   rounded-2xl p-6 md:p-7 grid   grid-cols-1   md:grid-cols-2 gap-8">
   <div>
          <p class="text-slate-500 text-2xl mb-2">Assignee:</p>
          <p class="text-3xl   font-bold text-slate-800">${author}</p>
        </div>

        <div><p class="text-slate-500 text-2xl mb-3">Priority:</p>
        <span class="inline-flex   items-center px-5 py-2   rounded-full text-lg   font-semibold ${getModalPriorityClass( priority)}"> ${priority}  </span>
        </div>
      </div>

<div class="flex justify-end">
        <button id="modalCloseAction" class="bg-purple-600 hover:bg-purple-700 text-white text-2xl font-semibold px-8 py-3 rounded-md transition">Close </button>
  </div>
    </div>
  `;
// Add event listener to close button after rendering modal content
  document.getElementById("modalCloseAction").addEventListener("click", closeModal);
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  modalOverlay.classList.remove("flex");
}


init();