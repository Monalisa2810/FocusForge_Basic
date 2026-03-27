CREATE DATABASE focusforge_db;

USE focusforge_db;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50)
);

CREATE TABLE tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    title VARCHAR(100),
    status ENUM('pending', 'completed'),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE distractions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    type VARCHAR(50),
    minutes INT,
    date DATE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

ALTER TABLE users 
ADD COLUMN email VARCHAR(100) UNIQUE,
ADD COLUMN password VARCHAR(100),
ADD COLUMN role ENUM('user','admin') DEFAULT 'user';

INSERT INTO users (name, email, password, role)
VALUES ('Admin', 'admin@gmail.com', 'admin123', 'admin');

ALTER TABLE tasks 
ADD COLUMN start_time DATETIME,
ADD COLUMN end_time DATETIME,
ADD COLUMN duration INT;

ALTER TABLE tasks 
ADD COLUMN keywords TEXT;