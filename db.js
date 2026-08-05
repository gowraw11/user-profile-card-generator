const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.db');

// Check if database file exists and is valid
let db;

try {
    // If file exists but might be corrupted, try to open it
    db = new sqlite3.Database(dbPath);
} catch (err) {
    console.error('Error opening database:', err);
    // Delete the corrupted file
    if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
        console.log('Deleted corrupted database file');
    }
    // Create new database
    db = new sqlite3.Database(dbPath);
}

// Create table if it doesn't exist
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            bio TEXT NOT NULL,
            skills TEXT,
            social_links TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating table:', err);
            // If there's still an error, try to recreate the database
            if (err.code === 'SQLITE_NOTADB') {
                console.log('Database corrupted, recreating...');
                db.close();
                if (fs.existsSync(dbPath)) {
                    fs.unlinkSync(dbPath);
                }
                // Reopen database
                db = new sqlite3.Database(dbPath);
                db.run(`
                    CREATE TABLE IF NOT EXISTS profiles (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        bio TEXT NOT NULL,
                        skills TEXT,
                        social_links TEXT,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `, (err2) => {
                    if (err2) {
                        console.error('Failed to recreate table:', err2);
                    } else {
                        console.log('Database recreated successfully');
                    }
                });
            }
        } else {
            console.log('Database table ready');
        }
    });
});

module.exports = db;