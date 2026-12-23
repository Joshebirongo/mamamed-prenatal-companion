import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const FollowUpAttempt = sequelize.define(
    'FollowUpAttempt',
    {
        id: {
            type: DataTypes.BIGINT,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true
        },
        follow_up_case_id: {
            type: DataTypes.BIGINT,
            allowNull: false
        },
        outcome: {
            type: DataTypes.STRING(30),
            allowNull: false
        },
        level: {
            type: DataTypes.STRING(25),
            allowNull: false
        },
        note: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        attempted_by: {
            type: DataTypes.BIGINT,
            allowNull: false
        },
        attempted_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
    },
    {
        tableName: 'follow_up_attempts',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at' 
    }
);

export default FollowUpAttempt;