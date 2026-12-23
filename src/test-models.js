console.log('Starting model test...');
import sequelize from './config/database.js';

import {
    User,
    Role,
    Clinic,
    Mother,
    Child,
    Visit,
    CalendarRule,
    Reminder,
    Consent,
    FollowUpCase,
    FollowUpAttempt,
    AuditLog,
    SystemSetting
} from './models/index.js';

const testModels = async () => {
    try {
        await sequelize.authenticate();

        console.log('Database connection successful.');

        const models = [
            User,
            Role,
            Clinic,
            Mother,
            Child,
            Visit,
            CalendarRule,
            Reminder,
            Consent,
            FollowUpCase,
            FollowUpAttempt,
            AuditLog,
            SystemSetting
        ];

        console.log(`Total models loaded: ${models.length}`);

        for (const model of models) {
            console.log(`Model loaded: ${model.name}`);
        }

        console.log('\nChecking model associations...');

        for (const model of models) {
        console.log(`${model.name}: ${Object.keys(model.associations).join(', ') || 'No associations'}`);
        }

        console.log('All models and associations loaded successfully.');

    } catch (error) {
        console.error('Model test failed:', error.message);

    } finally {
        await sequelize.close();
    }
};

testModels();