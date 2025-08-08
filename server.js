// Time Zone App - Node.js Express Server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const db = new sqlite3.Database(process.env.DATABASE_PATH || './database.sqlite', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('✅ Connected to SQLite database');
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve static files from 'public' directory

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// API Routes

// User Registration
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user already exists
        db.get('SELECT id FROM users WHERE email = ? OR username = ?', [email, username], async (err, row) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Database error' });
            }

            if (row) {
                return res.status(409).json({ error: 'User already exists' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert new user
            db.run(
                'INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, datetime("now"))',
                [username, email, hashedPassword],
                function(err) {
                    if (err) {
                        console.error('Error creating user:', err);
                        return res.status(500).json({ error: 'Failed to create user' });
                    }

                    const userId = this.lastID;
                    const token = jwt.sign({ userId, username }, process.env.JWT_SECRET, { expiresIn: '7d' });

                    res.status(201).json({
                        message: 'User created successfully',
                        token,
                        user: { id: userId, username, email }
                    });
                }
            );
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Database error' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Check password
            const validPassword = await bcrypt.compare(password, user.password_hash);
            if (!validPassword) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Create token
            const token = jwt.sign(
                { userId: user.id, username: user.username }, 
                process.env.JWT_SECRET, 
                { expiresIn: '7d' }
            );

            res.json({
                message: 'Login successful',
                token,
                user: { 
                    id: user.id, 
                    username: user.username, 
                    email: user.email 
                }
            });
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user's selected cities
app.get('/api/cities', authenticateToken, (req, res) => {
    const userId = req.user.userId;

    db.all(`
        SELECT c.city_name, c.timezone, c.coordinates_x, c.coordinates_y, c.flag
        FROM user_cities uc
        JOIN cities c ON uc.city_name = c.city_name
        WHERE uc.user_id = ?
        ORDER BY uc.created_at
    `, [userId], (err, rows) => {
        if (err) {
            console.error('Error fetching cities:', err);
            return res.status(500).json({ error: 'Failed to fetch cities' });
        }

        res.json(rows);
    });
});

// Add city to user's selection
app.post('/api/cities', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const { cityName } = req.body;

    if (!cityName) {
        return res.status(400).json({ error: 'City name is required' });
    }

    // Check if city exists in our cities table
    db.get('SELECT * FROM cities WHERE city_name = ?', [cityName], (err, city) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }

        if (!city) {
            return res.status(404).json({ error: 'City not found' });
        }

        // Check if user already has this city
        db.get('SELECT * FROM user_cities WHERE user_id = ? AND city_name = ?', [userId, cityName], (err, existing) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Database error' });
            }

            if (existing) {
                return res.status(409).json({ error: 'City already in your selection' });
            }

            // Add city to user's selection
            db.run('INSERT INTO user_cities (user_id, city_name, created_at) VALUES (?, ?, datetime("now"))', 
                [userId, cityName], function(err) {
                if (err) {
                    console.error('Error adding city:', err);
                    return res.status(500).json({ error: 'Failed to add city' });
                }

                res.status(201).json({ 
                    message: 'City added successfully',
                    city: city 
                });
            });
        });
    });
});

// Remove city from user's selection
app.delete('/api/cities/:cityName', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const cityName = req.params.cityName;

    db.run('DELETE FROM user_cities WHERE user_id = ? AND city_name = ?', [userId, cityName], function(err) {
        if (err) {
            console.error('Error removing city:', err);
            return res.status(500).json({ error: 'Failed to remove city' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'City not found in your selection' });
        }

        res.json({ message: 'City removed successfully' });
    });
});

// Get all available cities
app.get('/api/cities/available', (req, res) => {
    db.all('SELECT * FROM cities ORDER BY city_name', (err, rows) => {
        if (err) {
            console.error('Error fetching available cities:', err);
            return res.status(500).json({ error: 'Failed to fetch cities' });
        }

        res.json(rows);
    });
});

// Save user preferences (like selected time)
app.post('/api/preferences', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const { selectedTime, weekOffset } = req.body;

    db.run(`
        INSERT OR REPLACE INTO user_preferences 
        (user_id, selected_time, week_offset, updated_at) 
        VALUES (?, ?, ?, datetime("now"))
    `, [userId, selectedTime, weekOffset || 0], function(err) {
        if (err) {
            console.error('Error saving preferences:', err);
            return res.status(500).json({ error: 'Failed to save preferences' });
        }

        res.json({ message: 'Preferences saved successfully' });
    });
});

// Get user preferences
app.get('/api/preferences', authenticateToken, (req, res) => {
    const userId = req.user.userId;

    db.get('SELECT * FROM user_preferences WHERE user_id = ?', [userId], (err, row) => {
        if (err) {
            console.error('Error fetching preferences:', err);
            return res.status(500).json({ error: 'Failed to fetch preferences' });
        }

        res.json(row || {});
    });
});

// Serve the frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📱 API available at http://localhost:${PORT}/api`);
});