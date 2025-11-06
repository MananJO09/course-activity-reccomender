

// ---------- Data model & storage ----------
const STORAGE_KEY = "course_recommender_v1";
const USER_KEY = "course_recommender_user_v1";

// sample starter courses
let defaultCourses = [
  { name: "Web Development", difficulty: 1, activity: "Build a portfolio website", prereq: ["HTML","CSS"], status: "Not Started", favorite:false },
  { name: "Algorithms", difficulty: 2, activity: "Solve sorting problems", prereq: ["Math"], status: "Not Started", favorite:false },
  { name: "Data Structures", difficulty: 3, activity: "Implement linked lists, stacks", prereq: ["Programming Basics"], status: "Not Started", favorite:false },
  { name: "Database Systems", difficulty: 4, activity: "Design ER diagrams & SQL queries", prereq: ["Data Structures"], status: "Not Started", favorite:false },
  { name: "Machine Learning", difficulty: 5, activity: "Train a simple ML model", prereq: ["Probability","Linear Algebra"], status: "Not Started", favorite:false },
  { name: "Operating Systems", difficulty: 3, activity: "Implement process scheduling", prereq: ["Data Structures"], status: "Not Started", favorite:false },
  { name: "Computer Networks", difficulty: 2, activity: "Simulate packet routing", prereq: ["Basics of OS"], status: "Not Started", favorite:false }
];

let courses = [];
let user = { xp: 0, name: "You" };

// load from storage if present
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) courses = JSON.parse(raw);
    else {
      courses = defaultCourses;
      save(); // seed
    }
  } catch (e) {
    console.error("Load error", e);
    courses = defaultCourses;
  }
  try {
    const u = localStorage.getItem(USER_KEY);
    if (u) user = JSON.parse(u);
  } catch(e) { console.error("User load:", e) }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}
function saveUser() {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
load();

// ---------- Utilities: Bubble Sort & Binary Search ----------
function bubbleSortByDifficulty(arr) {
  // returns a new array reference (we copy)
  let a = arr.slice();
  let n = a.length;
  for(let i=0;i<n-1;i++){
    for(let j=0;j<n-i-1;j++){
      if(a[j].difficulty > a[j+1].difficulty){
        [a[j], a[j+1]] = [a[j+1], a[j]];
      }
    }
  }
  return a;
}

function binarySearchByName(sortedArr, target) {
  // case-insensitive
  let low = 0, high = sortedArr.length - 1;
  target = target.toLowerCase();
  while(low <= high){
    let mid = Math.floor((low+high)/2);
    let midName = sortedArr[mid].name.toLowerCase();
    if(midName === target) return { found: true, item: sortedArr[mid], index: mid };
    if(midName < target) low = mid + 1;
    else high = mid - 1;
  }
  return { found: false, index: -1 };
}

// ---------- Rendering ----------
const courseListEl = document.getElementById("courseList");
const suggestionsEl = document.getElementById("suggestions");
const resultArea = document.getElementById("result");
const xpText = document.getElementById("xpText");
const xpBar = document.getElementById("xpBar");
const levelText = document.getElementById("levelText");
const leaderboardEl = document.getElementById("leaderboard");
const meEntry = document.getElementById("meEntry");

function calcLevel(xp){
  // simple leveling: every 100 XP -> level up
  return Math.floor(xp/100) + 1;
}

function updateUserUI(){
  xpText.textContent = `XP: ${user.xp}`;
  let pct = Math.min(100, (user.xp % 100));
  xpBar.style.width = pct + "%";
  levelText.textContent = `Level: ${calcLevel(user.xp)}`;
  meEntry.textContent = `${user.name} — ${user.xp} XP`;
  saveUser();
}

function createCourseCard(course, idx){
  const div = document.createElement("div");
  div.className = `course-card d${course.difficulty}`;
  
  // header
  const h3 = document.createElement("h3");
  h3.textContent = course.name;
  div.appendChild(h3);
  
  // meta
  const meta = document.createElement("div");
  meta.className = "course-meta";
  meta.innerHTML = `Difficulty: <span class="pill">${course.difficulty}</span> &nbsp; Status: <span class="pill">${course.status || "Not Started" }</span>`;
  div.appendChild(meta);
  
  // activity snippet
  const act = document.createElement("div");
  act.style.fontWeight = "500";
  act.style.marginTop = "8px";
  act.textContent = course.activity;
  div.appendChild(act);
  
  // buttons
  const btns = document.createElement("div");
  btns.className = "btns";
  
  // details
  const detailBtn = document.createElement("button");
  detailBtn.textContent = "Details";
  detailBtn.onclick = () => showDetails(idx);
  btns.appendChild(detailBtn);
  
  const favBtn = document.createElement("button");
  favBtn.innerHTML = course.favorite ? "★ Unfavorite" : "☆ Favorite";
  favBtn.onclick = (e)=>{
    e.stopPropagation();
    toggleFavorite(idx);
  };
  btns.appendChild(favBtn);
  
  const statusBtn = document.createElement("button");
  statusBtn.innerHTML = course.status === "Completed" ? "Mark In Progress" : "Mark Completed";
  statusBtn.onclick = (e)=>{
    e.stopPropagation();
    toggleStatus(idx);
  };
  btns.appendChild(statusBtn);
  
  div.appendChild(btns);
  
  // clicking on card opens details too
  div.addEventListener("click", ()=> showDetails(idx));
  return div;
}

function renderList(list = courses){
  courseListEl.innerHTML = "";
  if(list.length === 0){
    courseListEl.innerHTML = "<p>No courses match criteria.</p>";
    return;
  }
  list.forEach((c, i) => {
    const card = createCourseCard(c, i);
    courseListEl.appendChild(card);
  });
}

// ---------- Actions ----------
function toggleFavorite(index){
  courses[index].favorite = !courses[index].favorite;
  save();
  renderList(currentView());
}
function toggleStatus(index){
  // toggles between "Completed" and "In Progress"
  const prev = courses[index].status || "Not Started";
  if(prev === "Completed") {
    courses[index].status = "In Progress";
    // if un-completing, remove XP? keep XP as earned historically
  } else {
    courses[index].status = "Completed";
    // award XP for completion
    awardXP(30 + courses[index].difficulty * 10); // difficulty weighted XP
  }
  save();
  renderList(currentView());
  updateUserUI();
}

function awardXP(value){
  user.xp = (user.xp || 0) + value;
  updateUserUI();
}

// Modal for details
function showDetails(index){
  const c = courses[index];
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  const box = document.createElement("div");
  box.className = "modal-box";
  box.innerHTML = `
    <h2>${c.name}</h2>
    <p><strong>Difficulty:</strong> ${c.difficulty}</p>
    <p><strong>Activity:</strong> ${c.activity}</p>
    <p><strong>Prerequisites:</strong> ${ (c.prereq && c.prereq.length) ? c.prereq.join(", ") : (c.prereq || "None") }</p>
    <p><strong>Status:</strong> ${c.status || "Not Started"}</p>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
      <button id="modalFav">${c.favorite ? "★ Unfavorite":"☆ Favorite"}</button>
      <button id="modalStatus">${c.status === "Completed" ? "Mark In Progress":"Mark Completed"}</button>
      <button id="modalClose">Close</button>
    </div>
  `;
  overlay.appendChild(box);
  document.body.appendChild(overlay);

  document.getElementById("modalClose").onclick = () => overlay.remove();
  document.getElementById("modalFav").onclick = () => {
    toggleFavorite(index);
    overlay.remove();
  };
  document.getElementById("modalStatus").onclick = () => {
    toggleStatus(index);
    overlay.remove();
  };
}

// ---------- Filtering & view state ----------
let viewState = { mode: "all", filter: "all" };

function currentView(){
  let arr = courses.slice();
  // apply filter difficulty
  if(viewState.filter !== "all"){
    arr = arr.filter(c => String(c.difficulty) === String(viewState.filter));
  }
  // apply mode
  if(viewState.mode === "favorites") arr = arr.filter(c => c.favorite);
  else if(viewState.mode === "inprogress") arr = arr.filter(c => c.status === "In Progress");
  else if(viewState.mode === "completed") arr = arr.filter(c => c.status === "Completed");
  return arr;
}

// ---------- Search & Autocomplete ----------
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

function updateSuggestions(){
  const q = searchInput.value.trim().toLowerCase();
  suggestionsEl.innerHTML = "";
  if(!q) return;
  const matches = courses.filter(c => c.name.toLowerCase().startsWith(q)).slice(0,6);
  matches.forEach(m => {
    const li = document.createElement("li");
    li.textContent = m.name;
    li.onclick = () => { searchInput.value = m.name; suggestionsEl.innerHTML = ""; doBinarySearch(m.name); };
    suggestionsEl.appendChild(li);
  });
}

searchInput.addEventListener("input", updateSuggestions);

function doBinarySearch(query){
  // binary search needs sorted by name array
  const sorted = courses.slice().sort((a,b)=> a.name.localeCompare(b.name));
  const res = binarySearchByName(sorted, query);
  if(res.found){
    // show item + recommendations
    const item = res.item;
    // find easier/harder recommendations
    const easier = courses.find(c => c.difficulty === item.difficulty - 1);
    const harder = courses.find(c => c.difficulty === item.difficulty + 1);
    showFoundResult(item, easier, harder);
  } else {
    showNotFound(query);
  }
}

searchBtn.addEventListener("click", ()=>{
  const q = searchInput.value.trim();
  if(!q){ alert("Type a course name to search."); return; }
  suggestionsEl.innerHTML = "";
  doBinarySearch(q);
});

// ---------- Show results ----------
function showFoundResult(item, easier=null, harder=null){
  // small transient modal-like area
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  const box = document.createElement("div");
  box.className = "modal-box";
  box.innerHTML = `
    <h2>Found: ${item.name}</h2>
    <p><strong>Activity:</strong> ${item.activity}</p>
    <p><strong>Difficulty:</strong> ${item.difficulty}</p>
    ${ easier ? `<p>👉 Easier option: <strong>${easier.name}</strong> (${easier.difficulty})</p>` : "" }
    ${ harder ? `<p>🚀 Next challenge: <strong>${harder.name}</strong> (${harder.difficulty})</p>` : "" }
    <div style="text-align:right;margin-top:10px">
      <button id="resultClose">Close</button>
    </div>
  `;
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  document.getElementById("resultClose").onclick = ()=> overlay.remove();
}

function showNotFound(q){
  alert(`Course "${q}" not found. Try similar keywords or add it.`);
}

// ---------- Sort controls ----------
document.getElementById("sortDifficultyBtn").addEventListener("click", ()=>{
  courses = bubbleSortByDifficulty(courses);
  save();
  renderList(currentView());
});

document.getElementById("sortNameBtn").addEventListener("click", ()=>{
  courses = courses.slice().sort((a,b)=> a.name.localeCompare(b.name));
  save();
  renderList(currentView());
});

// ---------- Filter controls ----------
document.getElementById("filter").addEventListener("change", (e)=>{
  viewState.filter = e.target.value;
  renderList(currentView());
});

// view mode buttons
document.getElementById("showAll").addEventListener("click", ()=>{
  viewState.mode = "all"; renderList(currentView());
});
document.getElementById("showFavorites").addEventListener("click", ()=>{
  viewState.mode = "favorites"; renderList(currentView());
});
document.getElementById("showInProgress").addEventListener("click", ()=>{
  viewState.mode = "inprogress"; renderList(currentView());
});
document.getElementById("showCompleted").addEventListener("click", ()=>{
  viewState.mode = "completed"; renderList(currentView());
});

// ---------- Add new course ----------
document.getElementById("addCourseBtn").addEventListener("click", ()=>{
  const name = document.getElementById("newName").value.trim();
  const diff = parseInt(document.getElementById("newDifficulty").value,10);
  const activity = document.getElementById("newActivity").value.trim();
  const prereq = document.getElementById("newPrereq").value.trim();

  if(!name || !diff || !activity){ alert("Please fill name, difficulty(1-5) and activity."); return; }
  const newCourse = { name, difficulty: diff, activity, prereq: prereq ? prereq.split(",").map(s=>s.trim()) : [], status: "Not Started", favorite:false };
  courses.push(newCourse);
  save();
  renderList(currentView());
  // clear inputs
  document.getElementById("newName").value = "";
  document.getElementById("newDifficulty").value = "";
  document.getElementById("newActivity").value = "";
  document.getElementById("newPrereq").value = "";
});

// ---------- Dark mode ----------
document.getElementById("darkModeBtn").addEventListener("click", ()=>{
  document.body.classList.toggle("dark");
});

// ---------- Initial render & user UI ----------
function init(){
  renderList(currentView());
  updateUserUI();
}
init();
