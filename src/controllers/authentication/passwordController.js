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
        return res.status(error.statusCode || 500).json({
            status: 'error',
            message: error.message || 'An unexpected error occurred.'
        });
    }
};