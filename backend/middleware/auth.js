const jwt = require('jsonwebtoken');

const verifyAdmin = (req, res, next) => {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(403).json({ error: "No token provided" });
    }

    try {
        // Decode the token created in the Login API
        const decoded = jwt.verify(token.split(" ")[1], 'your_jwt_secret_key');
        
        // Check if the role is Admin
        if (decoded.role !== 'Admin') {
            return res.status(403).json({ error: "Requires Admin Role" });
        }

        req.user = decoded;
        next(); // User is admin, proceed to the API
    } catch (err) {
        return res.status(401).json({ error: "Unauthorized" });
    }
};

module.exports = verifyAdmin;