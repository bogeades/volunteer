-- ======================================================
-- VOLUNTEER HUB DATABASE SETUP
-- ======================================================

-- 1. Create the Database
CREATE DATABASE IF NOT EXISTS volunteer_hub;
USE volunteer_hub;

-- 2. Drop existing tables to start fresh (Order matters due to Foreign Keys!)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS event_feedback;
DROP TABLE IF EXISTS event_participants;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;

-- 3. Roles Table (Required for Login JOIN logic)
CREATE TABLE roles (
    id INT PRIMARY KEY,
    role_name VARCHAR(20) NOT NULL
);

INSERT INTO roles (id, role_name) VALUES 
(1, 'Admin'), 
(2, 'Volunteer');

-- 4. Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role_id INT DEFAULT 2,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 5. Events Table
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'General',
    location VARCHAR(100),
    event_date DATE,
    max_volunteers INT DEFAULT 50,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Event Participants Table (The "Join" functionality)
CREATE TABLE event_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_registration (event_id, user_id),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. Event Feedback Table
CREATE TABLE event_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Sample Data for Testing
INSERT INTO events (title, description, category, location, event_date) VALUES 
('City Park Cleanup', 'Join us to keep our park green!', 'Environment', 'Central Park', '2026-03-15'),
('Tech Workshop', 'Teach elders how to use smartphones.', 'Education', 'Community Center', '2026-04-10'),
('Community Soup Kitchen', 'Helping serve meals to those in need.', 'Social', 'Downtown', '2026-05-05');

-- Create an Admin account (Password is 'admin123' hashed with bcrypt)
-- Note: Replace this password hash if you use a different one in your app
INSERT INTO users (username, email, password, role_id) VALUES 
('admin', 'dessalegnabreham22@.com', '$2a$10$76P/vVl/PzV3D/xY6S/5OuG.LqM0uG5G2C4W8O5j5V0m/m5.n6.K.', 1);