import { login } from '../../services/authService.js';

// Staff login
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await login(email, password);

        return res.status(200).json({
            status: 'success',
            message: 'Login successful.',
            data: result
        });

    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({ status: 'error', message: statusCode < 500 ? (error.message || 'Request could not be processed.') : 'An unexpected error occurred.' });
    }
};