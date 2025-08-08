// Database Setup Script
require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database(process.env.DATABASE_PATH || './database.sqlite');

console.log('🔧 Setting up database...');

db.serialize(() => {
    // Users table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username VARCHAR(50) UNIQUE NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating users table:', err);
        } else {
            console.log('✅ Users table created');
        }
    });

    // Cities table (predefined cities with coordinates)
    db.run(`
        CREATE TABLE IF NOT EXISTS cities (
            city_name VARCHAR(100) PRIMARY KEY,
            timezone VARCHAR(100) NOT NULL,
            coordinates_x INTEGER NOT NULL,
            coordinates_y INTEGER NOT NULL,
            flag VARCHAR(10) NOT NULL,
            country VARCHAR(100) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating cities table:', err);
        } else {
            console.log('✅ Cities table created');
        }
    });

    // User selected cities (many-to-many relationship)
    db.run(`
        CREATE TABLE IF NOT EXISTS user_cities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            city_name VARCHAR(100) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (city_name) REFERENCES cities (city_name) ON DELETE CASCADE,
            UNIQUE(user_id, city_name)
        )
    `, (err) => {
        if (err) {
            console.error('Error creating user_cities table:', err);
        } else {
            console.log('✅ User cities table created');
        }
    });

    // User preferences table
    db.run(`
        CREATE TABLE IF NOT EXISTS user_preferences (
            user_id INTEGER PRIMARY KEY,
            selected_time DATETIME,
            week_offset INTEGER DEFAULT 0,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) {
            console.error('Error creating preferences table:', err);
        } else {
            console.log('✅ User preferences table created');
        }
    });

    // Insert initial cities data
    const cities = [
        ['New York', 'America/New_York', 250, 150, '🇺🇸', 'United States'],
        ['Los Angeles', 'America/Los_Angeles', 150, 180, '🇺🇸', 'United States'],
        ['Chicago', 'America/Chicago', 220, 160, '🇺🇸', 'United States'],
        ['London', 'Europe/London', 480, 120, '🇬🇧', 'United Kingdom'],
        ['Paris', 'Europe/Paris', 500, 130, '🇫🇷', 'France'],
        ['Berlin', 'Europe/Berlin', 520, 115, '🇩🇪', 'Germany'],
        ['Tokyo', 'Asia/Tokyo', 820, 170, '🇯🇵', 'Japan'],
        ['Sydney', 'Australia/Sydney', 860, 380, '🇦🇺', 'Australia'],
        ['Shanghai', 'Asia/Shanghai', 780, 180, '🇨🇳', 'China'],
        ['Mumbai', 'Asia/Kolkata', 650, 220, '🇮🇳', 'India'],
        ['Dubai', 'Asia/Dubai', 600, 210, '🇦🇪', 'UAE'],
        ['São Paulo', 'America/Sao_Paulo', 280, 380, '🇧🇷', 'Brazil'],
        ['Mexico City', 'America/Mexico_City', 180, 220, '🇲🇽', 'Mexico'],
        ['Toronto', 'America/Toronto', 240, 140, '🇨🇦', 'Canada'],
        ['Moscow', 'Europe/Moscow', 580, 100, '🇷🇺', 'Russia'],
        ['Seoul', 'Asia/Seoul', 800, 160, '🇰🇷', 'South Korea'],
        ['Singapore', 'Asia/Singapore', 750, 280, '🇸🇬', 'Singapore'],
        ['Bangkok', 'Asia/Bangkok', 720, 240, '🇹🇭', 'Thailand'],
        ['Cairo', 'Africa/Cairo', 540, 200, '🇪🇬', 'Egypt']
    ];

    const insertCity = db.prepare(`
        INSERT OR REPLACE INTO cities 
        (city_name, timezone, coordinates_x, coordinates_y, flag, country) 
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    cities.forEach(city => {
        insertCity.run(city);
    });

    insertCity.finalize((err) => {
        if (err) {
            console.error('Error inserting cities:', err);
        } else {
            console.log('✅ Cities data inserted');
        }
    });

    console.log('🎉 Database setup complete!');
});

db.close((err) => {
    if (err) {
        console.error('Error closing database:', err);
    } else {
        console.log('📚 Database connection closed');
    }
});