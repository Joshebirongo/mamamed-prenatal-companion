import jwt from 'jsonwebtoken';

// Verify JWT token
export const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'Authentication token is required.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();
    } catch (error) {
        return res.status(401).json({
            status: 'error',
            message: 'Invalid or expired authentication token.'
        });
    }
};

// Check user role
export const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'You are not authorized to access this resource.'
            });
        }

        next();
    };
};

// Restrict access to resources belonging to the user's clinic
export const authorizeClinic = (getResourceClinicId) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Authentication required.'
                });
            }

            // System administrators are not allowed to access clinic records
            if (req.user.role === 'SYSTEM_ADMIN') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Access to clinic resources is forbidden.'
                });
            }

            const resourceClinicId = await getResourceClinicId(req);

            if (!resourceClinicId) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Resource not found.'
                });
            }

            if (Number(req.user.clinicId) !== Number(resourceClinicId)) {
                return res.status(403).json({
                    status: 'error',
                    message: 'You cannot access resources from another clinic.'
                });
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};