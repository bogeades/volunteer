function updateNavbar() {
    const role = localStorage.getItem('role');
    const token = localStorage.getItem('token');
    
    const adminLink = document.getElementById('admin-link');
    const authItem = document.getElementById('auth-item');

    // DEBUGGING: This tells us why it's failing
    if (!token) {
        console.log("No token found. User is logged out.");
    } else {
        console.log("Token found. Role in storage is:", role);
    }

    // Role check
    if (token && role && role.toLowerCase() === 'admin') {
        adminLink.style.display = 'block';
        console.log("Success: Admin link shown.");
    } else {
        adminLink.style.display = 'none';
        console.log("Check failed: Either no token or role is not Admin.");
    }

    if (token) {
        authItem.innerHTML = `<a href="#" onclick="logout()" class="btn-login" style="background: #dc2626;">Logout</a>`;
    }
}

function logout() {
    localStorage.clear();
    location.reload();
}


async function loadEventsOnHome() {
    const eventContainer = document.getElementById('features');
    try {
        const response = await fetch('http://localhost:5000/api/events');
        const events = await response.json();

        eventContainer.innerHTML = ''; // Clear previous content

        events.forEach(event => {
            const card = document.createElement('div');
            card.className = 'feature-card';
            card.innerHTML = `
                <h3>${event.title}</h3>
                <p>${event.description}</p>
                <p>📍 ${event.location}</p>
                <p>📅 ${new Date(event.event_date).toLocaleDateString()}</p>
                <button class="btn-sub" onclick="joinEvent(${event.id})">Join Event</button>
            `;
            eventContainer.appendChild(card);
        });
    } catch (err) {
        console.error("Error loading events:", err);
    }
}


async function joinEvent(eventId) {
    const token = localStorage.getItem('token');
    if (!token) {
        alert("Please login to join events!");
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/events/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ event_id: eventId, token: token })
        });

        const data = await response.json();

        if (response.ok) {
            // Success! 
            alert(data.message); // Will say "Joined successfully! Check your email..."
        } else {
            // This handles the 400 Bad Request (Already registered, etc.)
            alert("Action failed: " + (data.error || "Unknown error"));
        }
        
    } catch (err) {
        console.error("Join Error:", err);
        alert("Failed to connect to the server.");
    }
}

// This variable will store all events fetched from the server
let allEvents = [];

async function loadEventsOnHome() {
    try {
        const response = await fetch('http://localhost:5000/api/events');
        allEvents = await response.json(); // Store data globally
        displayEvents(allEvents); // Initial display
    } catch (err) {
        console.error("Error loading events:", err);
    }
}

// Function to handle the actual rendering of cards
function displayEvents(eventsToDisplay) {
    const eventContainer = document.getElementById('features');
    eventContainer.innerHTML = ''; 

    eventsToDisplay.forEach(event => {
        // Create star string based on avg_rating
        const stars = "⭐".repeat(Math.round(event.avg_rating)) || "No ratings yet";
        
        const card = document.createElement('div');
        card.className = 'feature-card';
        card.innerHTML = `
            <div class="card-header">
                <span class="category-tag">${event.category || 'General'}</span>
                <span class="rating-tag">${stars} (${event.review_count})</span>
            </div>
            <h3>${event.title}</h3>
            <p>${event.description}</p>
            <p><strong>📍 Location:</strong> ${event.location}</p>
            <p><strong>📅 Date:</strong> ${new Date(event.event_date).toLocaleDateString()}</p>
            <button class="btn-sub" onclick="joinEvent(${event.id})">Join Event</button>
        `;
        eventContainer.appendChild(card);
    });
}
// The Filter Function triggered by 'onkeyup'
function filterEvents() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    const filtered = allEvents.filter(event => {
        return (
            event.title.toLowerCase().includes(searchTerm) || 
            event.location.toLowerCase().includes(searchTerm)
        );
    });

    displayEvents(filtered);
}



let currentCategory = 'All';

function filterByCategory(category) {
    currentCategory = category;
    
    // Update button UI
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        btn.classList.remove('active');
        if(btn.innerText === category) btn.classList.add('active');
    });

    filterEvents(); // Trigger the main filter
}

function filterEvents() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    const filtered = allEvents.filter(event => {
        const matchesSearch = event.title.toLowerCase().includes(searchTerm) || 
                              event.location.toLowerCase().includes(searchTerm);
        
        const matchesCategory = (currentCategory === 'All' || event.category === currentCategory);
        
        return matchesSearch && matchesCategory;
    });

    displayEvents(filtered);
}


// Initialize
window.onload = loadEventsOnHome;
// Call this inside your DOMContentLoaded listener
document.addEventListener('DOMContentLoaded', () => {
    updateNavbar();
    loadEvents(); // Assuming this is your function name
});

function updateNavbar() {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');

    // Get elements and check if they exist before touching them
    const authSection = document.getElementById('auth-section');
    const profileLink = document.getElementById('profile-link');
    const adminLink = document.getElementById('admin-link');

    if (token && username) {
        // Show hidden links
        if (profileLink) profileLink.style.display = 'block';
        if (adminLink && role === 'Admin') adminLink.style.display = 'block';

        // Update Login button to User Pill
        if (authSection) {
            authSection.innerHTML = `
                <div style="display:flex; align-items:center; gap:12px; background:#f1f5f9; padding:5px 15px; border-radius:50px;">
                    <span style="color:#1e293b; font-size:0.9rem;">Hi, <strong>${username}</strong></span>
                    <button onclick="logout()" style="background:#ef4444; color:white; border:none; padding:4px 10px; border-radius:20px; cursor:pointer; font-size:0.8rem;">Logout</button>
                </div>
            `;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');

    const authSection = document.getElementById('auth-section');
    const profileLink = document.getElementById('profile-link');
    const adminLink = document.getElementById('admin-link');

    if (token && username) {
        // 1. Show Profile Link
        profileLink.style.display = 'block';

        // 2. Show Admin Link if user is Admin
        if (role === 'Admin') {
            adminLink.style.display = 'block';
        }

        // 3. Change Login button to a Welcome message + Logout
        authSection.innerHTML = `
            <div class="user-pill">
                <span>Hi, <strong>${username}</strong></span>
                <button onclick="logout()" class="logout-small">Logout</button>
            </div>
        `;
    }
});

function logout() {
    localStorage.clear();
    window.location.href = 'home.html';
}
document.addEventListener('DOMContentLoaded', updateNavbar);