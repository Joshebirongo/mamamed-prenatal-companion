import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

export const VISIT_STATUSES = Object.freeze([
    'PLANNED',
    'ATTENDED',
    'ABSENT',
    'POSTPONED',
    'CLOSED',
]);

const Visit = sequelize.define(
    'Visit',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        mother_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        child_id: {
            type: DataTypes.BIGINT,
            allowNull: true,
        },
        rule_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        visit_type: {
            type: DataTypes.STRING(15),
            allowNull: false,
        },
        scheduled_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        original_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },
        status: {
            type: DataTypes.STRING(10),
            allowNull: false,
            set(value) {
                this.setDataValue(
                    'status',
                    typeof value === 'string' ? value.trim().toUpperCase() : value
                );
            },
            validate: {
                isIn: [VISIT_STATUSES],
            },
        },
        updated_by: {
            type: DataTypes.BIGINT,
            allowNull: true,
        },
    },
    {
        tableName: 'visits',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default Visit;
