document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('profileForm');
    const previewSection = document.getElementById('profilePreview');
    const recentProfilesContainer = document.getElementById('recentProfiles');
    
    // Load recent profiles
    loadRecentProfiles();
    
    // Form validation
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Clear previous errors
        clearErrors();
        
        // Get form data
        const formData = new FormData(form);
        const name = formData.get('name').trim();
        const bio = formData.get('bio').trim();
        const skills = formData.get('skills').trim();
        const socialLinks = formData.get('socialLinks').trim();
        
        // Validate
        let isValid = true;
        
        if (name.length < 2) {
            showError('nameError', 'Name must be at least 2 characters');
            isValid = false;
        }
        
        if (bio.length < 10) {
            showError('bioError', 'Bio must be at least 10 characters');
            isValid = false;
        }
        
        if (!isValid) {
            return;
        }
        
        // Submit the form
        try {
            const response = await fetch('/create-profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name,
                    bio,
                    skills,
                    socialLinks
                })
            });
            
            if (response.ok) {
                const html = await response.text();
                previewSection.innerHTML = html;
                loadRecentProfiles();
                form.reset();
            } else {
                const errorData = await response.json();
                alert(errorData.error || 'Failed to create profile');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred while creating the profile');
        }
    });
    
    async function loadRecentProfiles() {
        try {
            const response = await fetch('/api/profiles');
            if (response.ok) {
                const profiles = await response.json();
                displayRecentProfiles(profiles);
            }
        } catch (error) {
            console.error('Error loading profiles:', error);
        }
    }
    
    function displayRecentProfiles(profiles) {
        if (!profiles || profiles.length === 0) {
            recentProfilesContainer.innerHTML = `
                <div class="empty-preview">
                    <p>No profiles created yet. Be the first!</p>
                </div>
            `;
            return;
        }
        
        recentProfilesContainer.innerHTML = profiles.slice(0, 6).map(profile => `
            <div class="profile-mini-card" onclick="window.location.href='/profile/${profile.id}'">
                <div class="avatar-mini" style="background: ${getAvatarColor(profile.name)}">
                    ${profile.name.charAt(0).toUpperCase()}
                </div>
                <h4>${profile.name}</h4>
                <p>${profile.bio.substring(0, 60)}${profile.bio.length > 60 ? '...' : ''}</p>
                ${profile.skills && profile.skills.length > 0 ? `
                    <div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px;">
                        ${profile.skills.slice(0, 3).map(skill => `
                            <span style="background: #e0e0e0; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">${skill}</span>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
    }
    
    function getAvatarColor(name) {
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
    
    function showError(id, message) {
        const errorElement = document.getElementById(id);
        if (errorElement) {
            errorElement.textContent = message;
        }
    }
    
    function clearErrors() {
        document.querySelectorAll('.error-message').forEach(el => {
            el.textContent = '';
        });
    }
});