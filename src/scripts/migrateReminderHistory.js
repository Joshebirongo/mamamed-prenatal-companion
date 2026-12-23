import sequelize from '../config/database.js';

try {
  await sequelize.authenticate();

  await sequelize.query(
    'ALTER TABLE reminders DROP CONSTRAINT IF EXISTS uq_reminders_visit_offset'
  );

  await sequelize.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS uq_reminders_visit_offset_scheduled
     ON reminders (visit_id, offset_days)
     WHERE status = 'scheduled'`
  );

  console.log('Reminder history migration completed.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
