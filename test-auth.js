import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { authenticate, authorize } from './src/middlewares/authMiddleware.js';

const validToken = jwt.sign(
    {
        id: 1,
        role: 'CLINIC_MANAGER',
        clinicId: 1
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
);

const testMiddleware = (token) => {
    const req = {
        headers: token
            ? { authorization: `Bearer ${token}` }
            : {}
    };

    const res = {
        statusCode: 200,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            console.log({
                statusCode: this.statusCode,
                response: data
            });
        }
    };

    const next = () => {
        console.log({
            statusCode: 200,
            message: 'Authentication successful',
            user: req.user
        });
    };

    authenticate(req, res, next);
};

console.log('\n--- TEST 1: VALID TOKEN ---');
testMiddleware(validToken);

console.log('\n--- TEST 2: INVALID TOKEN ---');
testMiddleware('invalid.token.value');

console.log('\n--- TEST 3: MISSING TOKEN ---');
testMiddleware(null);

const testAuthorization = (role, allowedRoles) => {
    const req = {
        user: {
            id: 1,
            role
        }
    };

    const res = {
        statusCode: 200,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            console.log({
                statusCode: this.statusCode,
                response: data
            });
        }
    };

    const next = () => {
        console.log({
            statusCode: 200,
            message: 'Authorization successful'
        });
    };

    authorize(...allowedRoles)(req, res, next);
};

console.log('\n--- TEST 4: AUTHORIZED ROLE ---');
testAuthorization('CLINIC_MANAGER', ['CLINIC_MANAGER']);

console.log('\n--- TEST 5: UNAUTHORIZED ROLE ---');
testAuthorization('HEALTH_WORKER', ['SYSTEM_ADMIN']);