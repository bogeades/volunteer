// 1. Security & Global Variables
const token = localStorage.getItem("token");
const role = localStorage.getItem("role");

// Protection: Redirect if not logged in as Admin
if (!token || role !== "Admin") {
  alert("Access Denied! Admins only.");
  window.location.href = "login.html";
}

// 2. Load Dashboard Stats and User List
async function loadAdminDashboard() {
  try {
    const headers = {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    };

    // Fetch Stats
    const statsRes = await fetch("http://localhost:5000/api/admin/stats", {
      headers,
    });
    if (statsRes.ok) {
      const stats = await statsRes.json();
      document.getElementById("total-volunteers").innerText =
        stats.totalVolunteers || 0;
      document.getElementById("total-events").innerText =
        stats.totalEvents || 0;
      document.getElementById("pending-tasks").innerText =
        stats.pendingApprovals || 0;
    }

    // Fetch Users
    const usersRes = await fetch("http://localhost:5000/api/admin/users", {
      headers,
    });
    if (usersRes.ok) {
      const users = await usersRes.json();
      const tableBody = document.getElementById("user-list-body");
      tableBody.innerHTML = users
        .map(
          (user) => `
                <tr>
                    <td>${user.id}</td>
                    <td>${user.username}</td>
                    <td>${user.email}</td>
                    <td><span class="role-badge">${user.role_name}</span></td>
                    <td><button class="btn-delete" onclick="deleteUser(${user.id})">Remove</button></td>
                </tr>
            `
        )
        .join("");
    }

    // Fetch Events for the Management Table
    const eventRes = await fetch("http://localhost:5000/api/events");
    if (eventRes.ok) {
      const events = await eventRes.json();
      const eventList = document.getElementById("admin-event-list");
      eventList.innerHTML = events
        .map(
          (ev) => `
                <tr>
                    <td>${ev.title}</td>
                    <td>${new Date(ev.event_date).toLocaleDateString()}</td>
                    <td>
                        <button onclick="openEditModal(${ev.id}, '${
            ev.title
          }', '${ev.event_date}', '${ev.location}', '${ev.description}')" 
                                style="background:#f59e0b; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">
                            Edit
                        </button>
                    </td>
                </tr>
            `
        )
        .join("");
    }
  } catch (error) {
    console.error("Error loading dashboard:", error);
  }
}

// 3. Load data for the certificate dropdowns
async function loadCertDropdowns() {
  const headers = { Authorization: "Bearer " + token };
  try {
    const evRes = await fetch("http://localhost:5000/api/events");
    const events = await evRes.json();
    const evSelect = document.getElementById("cert-event-list");
    evSelect.innerHTML =
      '<option value="">-- Select Event --</option>' +
      events
        .map((e) => `<option value="${e.title}">${e.title}</option>`)
        .join("");

    const usRes = await fetch("http://localhost:5000/api/admin/users", {
      headers,
    });
    const users = await usRes.json();
    const usSelect = document.getElementById("cert-user-list");
    usSelect.innerHTML =
      '<option value="">-- Select Volunteer --</option>' +
      users
        .filter((u) => u.role_name !== "Admin")
        .map((u) => `<option value="${u.username}">${u.username}</option>`)
        .join("");
  } catch (err) {
    console.error("Error loading dropdowns:", err);
  }
}

// 4. Delete User Function
async function deleteUser(userId) {
  if (!confirm("Are you sure you want to remove this user?")) return;
  try {
    const response = await fetch(
      `http://localhost:5000/api/admin/users/${userId}`,
      {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      }
    );
    if (response.ok) {
      alert("User removed");
      loadAdminDashboard();
      loadCertDropdowns();
    }
  } catch (err) {
    alert("Delete failed. Check server connection.");
  }
}

// 5. Handle Event Publishing (Fixed Syntax & URLs)
document.getElementById("eventForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("eventMsg");
  const btn = document.getElementById("publishBtn");

  msg.innerText = "Processing...";
  btn.disabled = true;

  const eventData = {
    title: document.getElementById("eventTitle").value,
    description: document.getElementById("eventDesc").value,
    event_date: document.getElementById("eventDate").value,
    location: document.getElementById("eventLocation").value,
    max_volunteers: parseInt(document.getElementById("eventMax").value),
    category: document.getElementById("eventCategory").value,
  };

  try {
    // Updated URL to match Admin path
    const response = await fetch("http://localhost:5000/api/admin/events/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(eventData),
    });

    const result = await response.json();

    if (response.ok) {
      msg.innerText = "✓ Event published successfully!";
      msg.style.color = "#16a34a";
      document.getElementById("eventForm").reset();
      loadAdminDashboard();
      loadCertDropdowns();
    } else {
      msg.innerText = "Error: " + (result.error || "Failed to save");
      msg.style.color = "#dc2626";
    }
  } catch (err) {
    msg.innerText = "Connection Failed! Is the server running?";
    msg.style.color = "#dc2626";
  } finally {
    btn.disabled = false;
  }
});

// 6. Generate Certificate
function generateCertificate() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape" });
  const volunteerName = document.getElementById("cert-user-list").value;
  const eventName = document.getElementById("cert-event-list").value;

  if (!volunteerName || !eventName) {
    alert("Please select both a volunteer and an event.");
    return;
  }

  doc.rect(10, 10, 277, 190);
  doc.setFontSize(40);
  doc.setTextColor(37, 99, 235);
  doc.text("Certificate of Appreciation", 148, 50, { align: "center" });
  doc.setFontSize(20);
  doc.setTextColor(0, 0, 0);
  doc.text("This is to certify that", 148, 80, { align: "center" });
  doc.setFontSize(30);
  doc.setFont("helvetica", "bold");
  doc.text(volunteerName, 148, 100, { align: "center" });
  doc.text(`has successfully contributed to ${eventName}`, 148, 140, {
    align: "center",
    fontSize: 20,
  });
  doc.save(`${volunteerName}_Certificate.pdf`);
}

// 7. Modal Controls
function openEditModal(id, title, date, location, desc) {
  document.getElementById("editModal").style.display = "block";
  document.getElementById("editEventId").value = id;
  document.getElementById("editTitle").value = title;
  document.getElementById("editLocation").value = location;
  document.getElementById("editDesc").value = desc;
  document.getElementById("editDate").value = new Date(date)
    .toISOString()
    .split("T")[0];
}

function closeModal() {
  document.getElementById("editModal").style.display = "none";
}

// 8. Handle Update Submission
document
  .getElementById("editEventForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editEventId").value;
    const updatedData = {
      title: document.getElementById("editTitle").value,
      description: document.getElementById("editDesc").value,
      event_date: document.getElementById("editDate").value,
      location: document.getElementById("editLocation").value,
    };

    try {
      const response = await fetch(
        `http://localhost:5000/api/events/update/${id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify(updatedData),
        }
      );

      if (response.ok) {
        alert("Event updated!");
        closeModal();
        loadAdminDashboard();
      }
    } catch (err) {
      alert("Update failed.");
    }
  });

// 9. Initialize Everything on Load
window.onload = () => {
  loadAdminDashboard();
  loadCertDropdowns();
};
