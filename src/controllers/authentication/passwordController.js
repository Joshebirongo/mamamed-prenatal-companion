import { changePassword } from '../../services/authService.js';

// Change the authenticated user's password
export const updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        const result = await changePassword(
            req.user.id,
            currentPassword,
            newPassword
        );

        return res.status(200).json({
            status: 'success',
            ...result
        });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({ status: 'error', message: statusCode < 500 ? (error.message || 'Request could not be processed.') : 'An unexpected error occurred.' });
    }
};