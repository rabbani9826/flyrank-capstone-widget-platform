import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Check Authorization header
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Authentication token required'
        });
    }

    // Extract token
    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Authentication token missing'
        });
    }

    // Check JWT secret
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not configured');

        return res.status(500).json({
            success: false,
            message: 'Server authentication configuration error'
        });
    }

    try {
        // Verify token and expiration
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (!decoded.sub) {
            return res.status(401).json({
                success: false,
                message: 'Invalid authentication token'
            });
        }

        // Attach authenticated user
        req.user = {
            id: decoded.sub
        };

        next();

    } catch (error) {
        console.error('JWT verification failed:', error.message);

        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        });
    }
};