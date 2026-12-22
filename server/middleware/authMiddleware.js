
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    try {
        // 1. Get the Authorization header
        const authHeader = req.headers.authorization;

        // 2. Check that a token was provided
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Not authorized, no token provided'
            });
        }

        // 3. Extract the token
        const token = authHeader.split(' ')[1];

        // 4. Verify the token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 5. Find the user associated with this token
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: 'User no longer exists'
            });
        }

        // 6. Attach the user to the request
        req.user = user;

        // 7. Continue to the requested endpoint
        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Not authorized, invalid or expired token'
        });
    }
};

module.exports = protect;
