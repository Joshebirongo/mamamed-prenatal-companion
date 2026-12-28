import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

// The root .env is shared with Docker Compose; deployment environments
// should inject variables directly instead of relying on a local .env file.
if (process.env.NODE_ENV !== 'test') {
    dotenv.config({ path: process.env.ENV_FILE || '../.env' });
}

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        dialect: 'postgres',
        logging: false,
    }
);

export default sequelize;
