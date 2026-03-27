const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();

const multer = require('multer');
const pdf = require('pdf-parse');
const fs = require('fs');

const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());

/* TEST ROUTE */
app.get('/', (req, res) => {
    res.send("🚀 FocusForge Backend Running");
});

app.post('/register', (req, res) => {
    const { name, email, password } = req.body;

    db.query(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        [name, email, password],
        (err) => {
            if (err) {
                res.send("User already exists");
            } else {
                res.send("Registration successful");
            }
        }
    );
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;

    db.query(
        'SELECT * FROM users WHERE email=? AND password=?',
        [email, password],
        (err, result) => {
            if (result.length > 0) {
                res.json({
                    success: true,
                    user: result[0]
                });
            } else {
                res.json({
                    success: false
                });
            }
        }
    );
});

app.post('/addUser', (req, res) => {
    const { name } = req.body;

    db.query(
        'INSERT INTO users (name) VALUES (?)',
        [name],
        (err) => {
            if (err) throw err;
            res.send("User added");
        }
    );
});

app.post('/addTask', (req, res) => {
    const { user_id, title } = req.body;

    db.query(
        'INSERT INTO tasks (user_id, title, status) VALUES (?, ?, "pending")',
        [user_id, title],
        (err) => {
            if (err) throw err;
            res.send("Task added");
        }
    );
});

app.get('/tasks/:userId', (req, res) => {
    const userId = req.params.userId;

    db.query(
        'SELECT * FROM tasks WHERE user_id=?',
        [userId],
        (err, result) => res.send(result)
    );
});

app.put('/updateTask/:id', (req, res) => {
    const id = req.params.id;

    db.query(
        'UPDATE tasks SET status="completed" WHERE id=?',
        [id],
        (err) => {
            if (err) throw err;
            res.send("Task updated");
        }
    );
});

app.delete('/deleteTask/:id', (req, res) => {
    const id = req.params.id;

    db.query(
        'DELETE FROM tasks WHERE id=?',
        [id],
        (err) => {
            if (err) throw err;
            res.send("Task deleted");
        }
    );
});

app.put('/startTask/:id', (req, res) => {
    const id = req.params.id;

    db.query(
        'UPDATE tasks SET start_time = NOW() WHERE id=?',
        [id],
        () => res.send("Timer started")
    );
});

app.put('/stopTask/:id', (req, res) => {
    const id = req.params.id;

    db.query(
        `
        UPDATE tasks 
        SET end_time = NOW(),
        duration = IFNULL(TIMESTAMPDIFF(SECOND, start_time, NOW()),0)
        WHERE id=?
        `,
        [id],
        () => res.send("Timer stopped")
    );
});

app.post('/addDistraction', (req, res) => {
    const { user_id, type, minutes } = req.body;

    db.query(
        'INSERT INTO distractions (user_id, type, minutes, date) VALUES (?, ?, ?, CURDATE())',
        [user_id, type, minutes],
        (err) => {
            if (err) throw err;
            res.send("Distraction logged");
        }
    );
});

app.get('/distractions', (req, res) => {
    db.query('SELECT * FROM distractions', (err, result) => {
        if (err) throw err;
        res.send(result);
    });
});

app.listen(3000, () => {
    console.log("🔥 Server running on port 3000");
});

app.get('/stats/:userId', (req, res) => {
    const userId = req.params.userId;

    // Total tasks
    db.query(
        'SELECT COUNT(*) AS total FROM tasks WHERE user_id=?',
        [userId],
        (err, totalResult) => {

            // Completed tasks
            db.query(
                'SELECT COUNT(*) AS completed FROM tasks WHERE user_id=? AND status="completed"',
                [userId],
                (err, completedResult) => {

                    // Total distraction minutes
                    db.query(
                        'SELECT IFNULL(SUM(minutes),0) AS distraction FROM distractions WHERE user_id=?',
                        [userId],
                        (err, distractionResult) => {

                            const total = totalResult[0].total;
                            const completed = completedResult[0].completed;
                            const distraction = distractionResult[0].distraction;

                            // Productivity calculation
                            let score = 0;
                            if (total > 0) {
                                score = (completed / total) * 100 - (distraction / 10);
                            }

                            res.json({
                                total,
                                completed,
                                distraction,
                                score: score.toFixed(2)
                            });
                        }
                    );
                }
            );
        }
    );
});

app.get('/users', (req, res) => {
    db.query('SELECT id, name, email, role FROM users', (err, result) => {
        res.send(result);
    });
});

app.get('/allTasks', (req, res) => {
    db.query(`
        SELECT tasks.*, users.name 
        FROM tasks
        JOIN users ON tasks.user_id = users.id
    `, (err, result) => {
        res.send(result);
    });
});

app.get('/adminStats', (req, res) => {
    db.query(`
        SELECT 
            users.name,
            COUNT(tasks.id) AS total_tasks,
            SUM(CASE WHEN tasks.status='completed' THEN 1 ELSE 0 END) AS completed_tasks,
            SUM(IFNULL(tasks.duration,0)) AS total_time
        FROM users
        LEFT JOIN tasks ON users.id = tasks.user_id
        GROUP BY users.id
    `, (err, result) => {
        res.send(result);
    });
});

app.post('/upload/:taskId', upload.single('file'), async (req, res) => {
    const taskId = req.params.taskId;

    const dataBuffer = fs.readFileSync(req.file.path);
    const data = await pdf(dataBuffer);

    const text = data.text.toLowerCase();

    // simple keyword extraction
    const words = text.split(/\W+/);

    const keywords = [...new Set(words)].slice(0, 20).join(',');

    db.query(
        'UPDATE tasks SET keywords=? WHERE id=?',
        [keywords, taskId],
        () => {
            res.send("PDF processed and keywords stored");
        }
    );
});

app.post('/checkActivity', (req, res) => {
    const { taskId, text } = req.body;

    db.query(
        'SELECT keywords FROM tasks WHERE id=?',
        [taskId],
        (err, result) => {

            if (!result[0].keywords) {
                return res.json({ status: "no_keywords" });
            }

            const keywords = result[0].keywords.split(',');

            const input = text.toLowerCase();

            let match = false;

            keywords.forEach(word => {
                if (input.includes(word)) {
                    match = true;
                }
            });

            if (match) {
                res.json({ status: "productive" });
            } else {
                res.json({ status: "distracted" });
            }
        }
    );
});

app.get('/stats/:userId', (req, res) => {
    const userId = req.params.userId;

    db.query(`
        SELECT 
            COUNT(*) AS total,
            SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed,
            IFNULL(SUM(duration),0) AS totalTime
        FROM tasks
        WHERE user_id=?
    `, [userId], (err, taskResult) => {

        if (err) {
            console.error(err);
            return res.status(500).send("Error");
        }

        db.query(
            'SELECT IFNULL(SUM(minutes),0) AS distraction FROM distractions WHERE user_id=?',
            [userId],
            (err, distractionResult) => {

                if (err) {
                    console.error(err);
                    return res.status(500).send("Error");
                }

                const total = taskResult[0].total || 0;
                const completed = taskResult[0].completed || 0;
                const totalTime = taskResult[0].totalTime || 0;
                const distraction = distractionResult[0].distraction || 0;

                let score = 0;

                if (total > 0) {
                    score =
                        (completed / total) * 100 +
                        (totalTime / 60) -
                        (distraction / 10);
                }

                res.json({
                    total,
                    completed,
                    totalTime,
                    distraction,
                    score: score.toFixed(2)
                });
            }
        );
    });
});

app.get('/distractions/:userId', (req, res) => {
    const userId = req.params.userId;

    db.query(
        'SELECT * FROM distractions WHERE user_id=? ORDER BY id DESC',
        [userId],
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).send("Error");
            }

            res.json(result);
        }
    );
});