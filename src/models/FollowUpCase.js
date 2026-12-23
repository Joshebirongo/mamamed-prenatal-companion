import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const FollowUpCase = sequelize.define(
    'FollowUpCase',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        visit_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
            unique: true,
        },
        status: {
            type: DataTypes.STRING(12),
            allowNull: false,
        },
        attempts_count: {
            type: DataTypes.SMALLINT,
            allowNull: false,
            defaultValue: 0,
            validate: {
                min: 0,
            },
        },
        opened_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        closed_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        tableName: 'follow_up_cases',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default FollowUpCase;