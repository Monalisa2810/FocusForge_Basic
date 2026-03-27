const API = "http://localhost:3000";

// 🔥 GET LOGGED IN USER
const user = JSON.parse(localStorage.getItem("user"));

if (!user) {
    alert("Please login first");
    window.location.href = "login.html";
}

// ✅ DEFINE userId ONCE HERE
const userId = user.id;

/* ADD TASK */
function addTask() {
    const title = document.getElementById("taskTitle").value;

    fetch(`${API}/addTask`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ user_id: userId, title })
    })
    .then(res => res.text())
    .then(data => {
        console.log(data);
        fetchTasks();
    })
    .catch(err => console.error(err));
}

/* FETCH TASKS */
function fetchTasks() {
    fetch(`${API}/tasks/${userId}`)
    .then(res => res.json())
    .then(data => {
        const list = document.getElementById("taskList");
        list.innerHTML = "";

        data.forEach(task => {
            const li = document.createElement("li");

            li.innerHTML = `
                ${task.title} (${task.status}) 
                ⏱ ${task.duration || 0}s

                <input type="file" onchange="uploadPDF(event, ${task.id})">

                <button onclick="startTimer(${task.id})">▶</button>
                <button onclick="stopTimer(${task.id})">⏹</button>
                <button onclick="completeTask(${task.id})">✔</button>
                <button onclick="deleteTask(${task.id})">❌</button>
            `;

            list.appendChild(li);
        });
    })
    .catch(err => console.error(err));
}

/* START TIMER */
function startTimer(id) {
    console.log("Starting timer:", id);

    fetch(`${API}/startTask/${id}`, { method: "PUT" })
    .then(res => res.text())
    .then(data => {
        console.log(data);
        alert("Timer started");
    })
    .catch(err => console.error(err));
}

/* STOP TIMER */
function stopTimer(id) {
    console.log("Stopping timer:", id);

    fetch(`${API}/stopTask/${id}`, { method: "PUT" })
    .then(res => res.text())
    .then(data => {
        console.log(data);
        alert("Timer stopped");
        fetchTasks();
    })
    .catch(err => console.error(err));
}

/* COMPLETE TASK */
function completeTask(id) {
    fetch(`${API}/updateTask/${id}`, { method: "PUT" })
    .then(() => fetchTasks());
}

/* DELETE TASK */
function deleteTask(id) {
    fetch(`${API}/deleteTask/${id}`, { method: "DELETE" })
    .then(() => fetchTasks());
}

/* LOAD TASKS */
fetchTasks();

/* ADD DISTRACTION */
function addDistraction() {
    const type = document.getElementById("type").value;
    const minutes = document.getElementById("minutes").value;

    fetch(`${API}/addDistraction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            user_id: userId,  // ✅ use logged-in user
            type, 
            minutes 
        })
    })
    .then(res => res.text())
    .then(data => {
        alert(data);
        fetchDistractions();
    })
    .catch(err => console.error(err));
}

/* Load tasks on start */
fetchTasks();

function getStats() {
    fetch(`${API}/stats/${userId}`)
    .then(res => res.json())
    .then(data => {

        document.getElementById("time").innerText = data.totalTime || 0;
        document.getElementById("total").innerText = data.total;
        document.getElementById("completed").innerText = data.completed;
        document.getElementById("distraction").innerText = data.distraction;
        
        document.getElementById("score").innerText = data.score;
        console.log(data);
        drawUserChart(data);

        // Optional alert
        if (data.distraction > 120) {
            alert("⚠️ Too many distractions! Stay focused!");
        }
    })
    .catch(err => console.error(err));
}

function uploadPDF(event, taskId) {
    const file = event.target.files[0];

    const formData = new FormData();
    formData.append("file", file);

    fetch(`${API}/upload/${taskId}`, {
        method: "POST",
        body: formData
    })
    .then(res => res.text())
    .then(data => alert(data));
}

function fetchDistractions() {
    fetch(`${API}/distractions/${userId}`)
    .then(res => res.json())
    .then(data => {
        const list = document.getElementById("distractionList");
        list.innerHTML = "";

        data.forEach(d => {
            const li = document.createElement("li");

            li.innerHTML = `
                ${d.type} - ${d.minutes} min
            `;

            list.appendChild(li);
        });
    })
    .catch(err => console.error(err));
}

fetchDistractions();

function toggleTheme() {
    document.body.classList.toggle("light");
}

function drawUserChart(data) {
    const ctx = document.getElementById("userChart").getContext("2d");

    new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Remaining", "Distraction"],
            datasets: [{
                data: [
                    data.completed,
                    data.total - data.completed,
                    data.distraction
                ]
            }]
        }
    });
}