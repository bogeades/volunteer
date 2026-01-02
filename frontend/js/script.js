document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const msg = document.getElementById('msg');
    const submitBtn = e.target.querySelector('button');
    
    // Clear previous messages and disable button
    msg.innerText = "Registering...";
    msg.style.color = "#64748b";
    submitBtn.disabled = true;

    const userData = {
        username: document.getElementById('username').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };

    try {
        const response = await fetch('http://localhost:5000/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (response.ok) {
            msg.innerText = "✓ " + data.message;
            msg.style.color = "#16a34a";
            document.getElementById('registerForm').reset();
        } else {
            msg.innerText = "✕ " + (data.error || "Registration failed");
            msg.style.color = "#dc2626";
        }
    } catch (error) {
        msg.innerText = "✕ Connection error. Is the server running?";
        msg.style.color = "#dc2626";
    } finally {
        submitBtn.disabled = false;
    }
});