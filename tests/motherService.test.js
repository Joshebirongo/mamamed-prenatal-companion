import test from 'node:test';
import assert from 'node:assert/strict';
import sequelize from '../src/config/database.js';
import {
    Mother,
    Child,
    Consent,
    Visit,
    CalendarRule,
    AuditLog
} from '../src/models/index.js';
import {
    registerMother,
    hasActiveConsent
} from '../src/services/motherService.js';
import { authorizeClinic } from '../src/middlewares/authMiddleware.js';

const healthWorker = {
    id: 71,
    role: 'HEALTH_WORKER',
    clinicId: 12
};

const dateInDays = (days) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

const validMother = () => ({
    full_name: 'Test Mother',
    phone: '+243812345678',
    expected_due_date: dateInDays(30),
    consent_given: true,
    consent_channel: 'SMS'
});

test('registers a pregnant mother and records consent in one transaction', async (t) => {
    let motherCreated;
    let consentCreated;
    let auditCreated;

    t.mock.method(sequelize, 'transaction', async (callback) => callback({}));
    t.mock.method(Mother, 'create', async (data) => {
        motherCreated = data;
        return { id: 101, ...data };
    });
    t.mock.method(Child, 'create', async () => {
        assert.fail('A child must not be created for a pregnancy registration.');
    });
    t.mock.method(Consent, 'create', async (data) => {
        consentCreated = data;
        return { id: 201, ...data };
    });
    t.mock.method(AuditLog, 'create', async (data) => {
        auditCreated = data;
        return data;
    });
    // Keep this registration test isolated from the calendar service's database queries.
    t.mock.method(Mother, 'findByPk', async () => ({ id: 101, expected_due_date: validMother().expected_due_date }));
    t.mock.method(Child, 'findAll', async () => []);
    t.mock.method(CalendarRule, 'findAll', async () => []);

    const result = await registerMother(validMother(), healthWorker);

    assert.equal(motherCreated.clinic_id, healthWorker.clinicId);
    assert.equal(consentCreated.given_by, healthWorker.id);
    assert.equal(consentCreated.channel, 'SMS');
    assert.equal(result.consent.active, true);
    assert.equal(auditCreated.entity, 'MOTHER');
});

test('registers a mother with an already-born child', async (t) => {
    let childCreated;

    t.mock.method(sequelize, 'transaction', async (callback) => callback({}));
    t.mock.method(Mother, 'create', async (data) => ({ id: 102, ...data }));
    t.mock.method(Child, 'create', async (data) => {
        childCreated = data;
        return { id: 202, ...data };
    });
    t.mock.method(Consent, 'create', async (data) => ({ id: 203, ...data }));
    t.mock.method(AuditLog, 'create', async (data) => data);

    const data = {
        full_name: 'Test Mother',
        phone: '+243812345678',
        birth_date: dateInDays(-10),
        consent_given: true,
        consent_channel: 'WHATSAPP'
    };

    // Mock calendar dependencies so this test focuses on registration and consent.
    t.mock.method(Mother, 'findByPk', async () => ({ id: 102, expected_due_date: null }));
    t.mock.method(Child, 'findAll', async () => [{ id: 202, birth_date: data.birth_date }]);
    t.mock.method(Visit, 'findAll', async () => []);
    t.mock.method(Visit, 'update', async () => [0]);
    t.mock.method(CalendarRule, 'findAll', async () => []);

    const result = await registerMother(data, healthWorker);

    assert.equal(childCreated.mother_id, 102);
    assert.equal(childCreated.birth_date, data.birth_date);
    assert.equal(result.child.birth_date, data.birth_date);
    assert.equal(result.consent.channel, 'WHATSAPP');
});

test('rejects registration when explicit consent is missing', async () => {
    const data = { ...validMother(), consent_given: false };

    await assert.rejects(
        registerMother(data, healthWorker),
        { statusCode: 400, message: 'Explicit consent is required to register a mother.' }
    );
});

test('rejects invalid phone numbers', async () => {
    const data = { ...validMother(), phone: 'not-a-phone' };

    await assert.rejects(
        registerMother(data, healthWorker),
        { statusCode: 400, message: 'A valid phone number is required.' }
    );
});

test('rejects a registration with both due date and birth date', async () => {
    const data = {
        ...validMother(),
        birth_date: dateInDays(-10)
    };

    await assert.rejects(
        registerMother(data, healthWorker),
        { statusCode: 400 }
    );
});

test('rejects registration by a user who is not a health worker', async () => {
    await assert.rejects(
        registerMother(validMother(), {
            ...healthWorker,
            role: 'CLINIC_MANAGER'
        }),
        { statusCode: 403 }
    );
});

test('checks whether a mother has active consent', async (t) => {
    t.mock.method(Consent, 'findOne', async () => ({ id: 1, withdrawn_at: null }));

    assert.equal(await hasActiveConsent(101), true);
});

test('blocks access to a mother belonging to another clinic', async () => {
    const middleware = authorizeClinic(async () => 99);
    const req = { user: { id: 1, role: 'HEALTH_WORKER', clinicId: 12 } };
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
    let nextCalled = false;

    await middleware(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
});
