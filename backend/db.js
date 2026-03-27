const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'rim@281005',
    database: 'focusforge_db'
});

db.connect((err) => {
    if (err) throw err;
    console.log("✅ MySQL Connected");
});

module.exports = db;