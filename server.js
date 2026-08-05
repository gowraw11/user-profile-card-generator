const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/create-profile', (req, res) => {
    const { name, bio, skills, socialLinks } = req.body;
    
    // Server-side validation
    if (!name || name.trim().length < 2) {
        return res.status(400).json({ error: 'Name is required and must be at least 2 characters' });
    }
    
    if (!bio || bio.trim().length < 10) {
        return res.status(400).json({ error: 'Bio is required and must be at least 10 characters' });
    }
    
    // Process skills - split by comma and clean up
    const skillsArray = skills ? skills.split(',').map(s => s.trim()).filter(s => s) : [];
    
    // Process social links
    let socialLinksArray = [];
    if (socialLinks) {
        socialLinksArray = socialLinks.split(',').map(link => link.trim()).filter(link => link);
    }
    
    // Store in database
    const stmt = db.prepare('INSERT INTO profiles (name, bio, skills, social_links) VALUES (?, ?, ?, ?)');
    stmt.run(name, bio, JSON.stringify(skillsArray), JSON.stringify(socialLinksArray), function(err) {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Failed to save profile' });
        }
        
        // Generate dynamic HTML card
        const profileData = {
            id: this.lastID,
            name,
            bio,
            skills: skillsArray,
            socialLinks: socialLinksArray,
            avatarColor: generateAvatarColor(name),
            createdAt: new Date().toISOString()
        };
        
        // Render the profile card
        res.render('profile', { profile: profileData });
    });
});

app.get('/api/profiles', (req, res) => {
    db.all('SELECT * FROM profiles ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Failed to fetch profiles' });
        }
        
        // Parse JSON fields
        const profiles = rows.map(row => ({
            ...row,
            skills: JSON.parse(row.skills || '[]'),
            social_links: JSON.parse(row.social_links || '[]')
        }));
        
        res.json(profiles);
    });
});

app.get('/profile/:id', (req, res) => {
    const id = req.params.id;
    db.get('SELECT * FROM profiles WHERE id = ?', [id], (err, row) => {
        if (err || !row) {
            return res.status(404).send('Profile not found');
        }
        
        const profile = {
            ...row,
            skills: JSON.parse(row.skills || '[]'),
            socialLinks: JSON.parse(row.social_links || '[]'),
            avatarColor: generateAvatarColor(row.name)
        };
        
        res.render('profile', { profile });
    });
});

// Helper function to generate avatar color based on name
function generateAvatarColor(name) {
    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#FF8A5C', '#A29BFE', '#FD79A8', '#00B894'
    ];
    
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    return colors[Math.abs(hash) % colors.length];
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});