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
        return res.status(error.statusCode || 500).json({
            status: 'error',
            message: error.message || 'An unexpected error occurred.'
        });
    }
};