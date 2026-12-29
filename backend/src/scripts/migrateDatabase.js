import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sequelize from '../config/database.js';

const REQUIRED_TABLES = [
  'roles', 'clinics', 'users', 'system_settings', 'audit_logs', 'mothers',
  'consents', 'calendar_rules', 'children', 'visits', 'reminders',
  'follow_up_cases', 'follow_up_attempts',
];

const schemaPath = process.env.DB_SCHEMA_FILE
  ? path.resolve(process.env.DB_SCHEMA_FILE)
  : fileURLToPath(new URL('../../database/schema.sql', import.meta.url));

const tableExists = async (tableName, transaction) => {
  const [rows] = await sequelize.query(
    'SELECT to_regclass(:tableName) AS table_name',
    { replacements: { tableName: `public.${tableName}` }, transaction }
  );
  return Boolean(rows[0]?.table_name);
};

try {
  await sequelize.authenticate();
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      migration_name VARCHAR(150) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const existing = await Promise.all(REQUIRED_TABLES.map((tableName) => tableExists(tableName)));
  const existingCount = existing.filter(Boolean).length;

  if (existingCount === 0) {
    const schemaSql = await readFile(schemaPath, 'utf8');
    await sequelize.transaction(async (transaction) => {
      await sequelize.query(schemaSql, { transaction });
      await sequelize.query(
        "INSERT INTO schema_migrations (migration_name) VALUES ('001_initial_schema') ON CONFLICT (migration_name) DO NOTHING",
        { transaction }
      );
    });
    console.log('Database schema created from the initial PostgreSQL schema.');
  } else if (existingCount === REQUIRED_TABLES.length) {
    await sequelize.query(
      "INSERT INTO schema_migrations (migration_name) VALUES ('001_initial_schema') ON CONFLICT (migration_name) DO NOTHING"
    );
    console.log('Existing complete database schema detected; baseline recorded without changing tables.');
  } else {
    const missing = REQUIRED_TABLES.filter((_, index) => !existing[index]);
    throw new Error(`Database schema is incomplete. Missing tables: ${missing.join(', ')}. No automatic changes were made.`);
  }

  await sequelize.transaction(async (transaction) => {
    await sequelize.query(
      'ALTER TABLE reminders DROP CONSTRAINT IF EXISTS uq_reminders_visit_offset',
      { transaction }
    );
    await sequelize.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS uq_reminders_visit_offset_scheduled ON reminders (visit_id, offset_days) WHERE status = 'scheduled'",
      { transaction }
    );
    await sequelize.query(
      "INSERT INTO schema_migrations (migration_name) VALUES ('002_reminder_history') ON CONFLICT (migration_name) DO NOTHING",
      { transaction }
    );
  });

  await sequelize.transaction(async (transaction) => {
    const [migrationRows] = await sequelize.query(
      "SELECT migration_name FROM schema_migrations WHERE migration_name = '003_visit_status_consistency'",
      { transaction }
    );

    if (migrationRows.length > 0) {
      return;
    }

    const [invalidStatuses] = await sequelize.query(
      `SELECT DISTINCT status
       FROM visits
       WHERE UPPER(BTRIM(status)) NOT IN ('PLANNED', 'ATTENDED', 'ABSENT', 'POSTPONED', 'CLOSED')`,
      { transaction }
    );

    if (invalidStatuses.length > 0) {
      const values = invalidStatuses.map((row) => row.status).join(', ');
      throw new Error(`Visit status migration stopped: unsupported status value(s): ${values}. Review these records before retrying.`);
    }

    await sequelize.query(
      "UPDATE visits SET status = UPPER(BTRIM(status)) WHERE status IS DISTINCT FROM UPPER(BTRIM(status))",
      { transaction }
    );
    await sequelize.query('ALTER TABLE visits DROP CONSTRAINT IF EXISTS chk_visits_status', { transaction });
    await sequelize.query(
      `ALTER TABLE visits
       ADD CONSTRAINT chk_visits_status
       CHECK (status IN ('PLANNED', 'ATTENDED', 'ABSENT', 'POSTPONED', 'CLOSED'))`,
      { transaction }
    );
    await sequelize.query(
      "INSERT INTO schema_migrations (migration_name) VALUES ('003_visit_status_consistency')",
      { transaction }
    );
  });

  console.log('Database migrations completed successfully.');
} catch (error) {
  console.error(`Database migration failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
