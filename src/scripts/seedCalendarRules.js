import sequelize from '../config/database.js';
import { CalendarRule } from '../models/index.js';

// Keep the original calendar rules and their DOB anchor.
// Matching by visit type, anchor, and offset makes this script idempotent.
const rules = [
    ...[12, 20, 26, 30, 34, 36, 38, 40].map(week => ({
        visit_type: 'ANTENATAL',
        label: `${week} weeks`,
        anchor: 'EDD',
        offset_days: -((40 - week) * 7),
    })),
    ...[3, 10, 42].map(day => ({
        visit_type: 'POSTNATAL',
        label: `Day ${day}`,
        anchor: 'DOB',
        offset_days: day,
    })),
    ...[
        { label: 'At birth', days: 0 },
        { label: '6 weeks', days: 42 },
        { label: '10 weeks', days: 70 },
        { label: '14 weeks', days: 98 },
        { label: '9 months', days: 270 },
    ].map(item => ({
        visit_type: 'IMMUNIZATION',
        label: item.label,
        anchor: 'DOB',
        offset_days: item.days,
    })),
];

try {
    await sequelize.authenticate();

    await sequelize.transaction(async transaction => {
        for (const rule of rules) {
            const matches = await CalendarRule.findAll({
                where: {
                    visit_type: rule.visit_type,
                    anchor: rule.anchor,
                    offset_days: rule.offset_days,
                },
                order: [['id', 'ASC']],
                transaction,
            });

            if (matches.length === 0) {
                await CalendarRule.create(
                    { ...rule, is_active: true },
                    { transaction }
                );
                continue;
            }

            // Keep the oldest matching rule so existing visit references remain valid.
            await matches[0].update({ is_active: true }, { transaction });

            // Deactivate later duplicates without deleting their records.
            for (const duplicate of matches.slice(1)) {
                await duplicate.update({ is_active: false }, { transaction });
            }
        }

        // BIRTH was introduced by the newer seed and is not used by the original data model.
        await CalendarRule.update(
            { is_active: false },
            {
                where: {
                    visit_type: ['POSTNATAL', 'IMMUNIZATION'],
                    anchor: 'BIRTH',
                },
                transaction,
            }
        );
    });

    console.log(`Calendar rules ready (${rules.length}); duplicate and obsolete rules deactivated.`);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
