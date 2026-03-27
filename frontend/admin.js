const API = "http://localhost:3000";

/* LOAD USERS */
function loadUsers() {
    fetch(`${API}/users`)
    .then(res => res.json())
    .then(data => {
        const list = document.getElementById("userList");
        list.innerHTML = "";

        data.forEach(user => {
            list.innerHTML += `<li>${user.name} (${user.email})</li>`;
        });
    });
}

/* LOAD TASKS */
function loadTasks() {
    fetch(`${API}/allTasks`)
    .then(res => res.json())
    .then(data => {
        const list = document.getElementById("taskList");
        list.innerHTML = "";

        data.forEach(task => {
            list.innerHTML += `
                <li>
                    ${task.name} → ${task.title} (${task.status}) 
                    ⏱ ${task.duration || 0}s
                </li>
            `;
        });
    });
}

/* LOAD STATS */
function loadStats() {
    fetch(`${API}/adminStats`)
    .then(res => res.json())
    .then(data => {
        drawAdminChart(data);
        const list = document.getElementById("statsList");
        list.innerHTML = "";

        data.forEach(stat => {
            list.innerHTML += `
                <li>
                    ${stat.name} → ${stat.completed_tasks}/${stat.total_tasks} tasks 
                    ⏱ ${stat.total_time}s
                </li>
            `;
        });
    });
}

/* SEARCH */
function search() {
    const query = document.getElementById("search").value.toLowerCase();

    const items = document.querySelectorAll("li");

    items.forEach(item => {
        if (item.innerText.toLowerCase().includes(query)) {
            item.style.display = "block";
        } else {
            item.style.display = "none";
        }
    });
}

/* LOAD EVERYTHING */
loadUsers();
loadTasks();
loadStats();

function toggleTheme() {
    document.body.classList.toggle("light");
}

function drawAdminChart(data) {
    const ctx = document.getElementById("adminChart").getContext("2d");

    const names = data.map(d => d.name);
    const scores = data.map(d => 
        (d.completed_tasks / d.total_tasks) * 100
    );

    new Chart(ctx, {
        type: "bar",
        data: {
            labels: names,
            datasets: [{
                label: "Productivity %",
                data: scores
            }]
        }
    });
}