document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('loginMsg');
    
    const loginData = {
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
    };

    try {
        const response = await fetch('http://localhost:5000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });

        const data = await response.json();

        if (response.ok) {
            // Save token and user info in Browser Storage
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('username', data.username);

            msg.style.color = "green";
            msg.innerText = "Redirecting...";

            // Role-Based Redirection
            if (data.role === 'Admin') {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'home.html'; // We will create Volunteer Dashboard next
            }
        } else {
            msg.style.color = "red";
            msg.innerText = data.error;
        }
    } catch (error) {
        msg.innerText = "Server connection failed.";
    }
});