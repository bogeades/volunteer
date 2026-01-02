document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('welcome-user').innerText = `Hello, ${username}!`;

    try {
        const response = await fetch('http://localhost:5000/api/user/events', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const events = await response.json();

        const container = document.getElementById('joined-events-list');
        container.innerHTML = ""; 
        
        // --- NEW: UPDATE STATS ---
        if (document.getElementById('stat-event-count')) {
            document.getElementById('stat-event-count').innerText = events.length;
            // Assuming each event averages 3 hours of community service
            document.getElementById('stat-hours').innerText = events.length * 3;
        }

        if (events.length === 0) {
            container.innerHTML = "<p>You haven't joined any events yet. <a href='home.html'>Browse events here</a>.</p>";
            return;
        }

        events.forEach(event => {
            // Calculate star display (using the avg_rating from the database)
            const ratingScore = Math.round(event.avg_rating || 0);
            const stars = ratingScore > 0 ? "⭐".repeat(ratingScore) : "No reviews yet";

            container.innerHTML += `
                <div class="feature-card">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span class="category-tag">${event.category || 'General'}</span>
                        <span style="font-size: 0.8rem; color: #64748b;">${stars}</span>
                    </div>
                    <h3>${event.title}</h3>
                    <p>${event.description}</p>
                    <p><strong>📍 Location:</strong> ${event.location}</p>
                    <p><strong>📅 Date:</strong> ${new Date(event.event_date).toLocaleDateString()}</p>
                    
                    <div style="margin-top: 15px; display: flex; gap: 10px; align-items: center;">
                        <span class="status-badge">Confirmed</span>
                        <button class="btn-feedback" onclick="openFeedbackModal(${event.id})">
                            Leave Feedback
                        </button>
                    </div>
                </div>
            `;
        });
    } catch (err) {
        console.error("Error loading profile data:", err);
    }
});

function logout() {
    localStorage.clear();
    window.location.href = 'home.html';
}

// --- Feedback Logic ---
function openFeedbackModal(eventId) {
    document.getElementById('feedbackModal').style.display = 'block';
    document.getElementById('feedbackEventId').value = eventId;
}

function closeFeedbackModal() {
    document.getElementById('feedbackModal').style.display = 'none';
}

document.getElementById('feedbackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    const feedbackData = {
        event_id: document.getElementById('feedbackEventId').value,
        rating: document.getElementById('rating').value,
        comment: document.getElementById('comment').value,
        token: token
    };

    try {
        const response = await fetch('http://localhost:5000/api/events/feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(feedbackData)
        });

        if (response.ok) {
            alert("Thank you! Feedback submitted successfully.");
            closeFeedbackModal();
            document.getElementById('feedbackForm').reset();
            // Optional: Reload page to show updated star count/rating
            location.reload(); 
        } else {
            const errorData = await response.json();
            alert("Error: " + errorData.error);
        }
    } catch (err) {
        console.error("Feedback submission error:", err);
        alert("Failed to connect to the server.");
    }
});



function downloadVolunteerReport() {
    const username = localStorage.getItem('username') || 'Volunteer';
    const eventCount = document.getElementById('stat-event-count').innerText;
    const totalHours = document.getElementById('stat-hours').innerText;
    const date = new Date().toLocaleDateString();

    // 1. Create the Header
    let reportContent = `==========================================\n`;
    reportContent += `   VOLUNTEER IMPACT REPORT - ${date}\n`;
    reportContent += `==========================================\n\n`;
    reportContent += `Volunteer Name: ${username}\n`;
    reportContent += `Total Events Joined: ${eventCount}\n`;
    reportContent += `Total Estimated Hours: ${totalHours}\n\n`;
    reportContent += `LIST OF COMPLETED EVENTS:\n`;
    reportContent += `------------------------------------------\n`;

    // 2. Get events from the UI cards
    const eventCards = document.querySelectorAll('.feature-card');
    eventCards.forEach((card, index) => {
        const title = card.querySelector('h3').innerText;
        const details = card.querySelectorAll('p');
        const location = details[1].innerText;
        const eventDate = details[2].innerText;
        
        reportContent += `${index + 1}. ${title}\n`;
        reportContent += `   ${eventDate} | ${location}\n\n`;
    });

    reportContent += `\n==========================================\n`;
    reportContent += `Generated by VolunteerHub Platform\n`;

    // 3. Trigger the Download
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `${username}_Volunteer_Report.txt`;
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}