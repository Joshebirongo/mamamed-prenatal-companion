import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const CalendarRule = sequelize.define(
    'CalendarRule',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        visit_type: {
            type: DataTypes.STRING(15),
            allowNull: false,
        },
        label: {
            type: DataTypes.STRING(80),
            allowNull: false,
        },
        anchor: {
            type: DataTypes.STRING(10),
            allowNull: false,
        },
        offset_days: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: 'calendar_rules',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default CalendarRule;