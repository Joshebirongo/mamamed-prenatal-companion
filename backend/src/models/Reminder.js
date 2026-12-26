import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Reminder = sequelize.define(
    'Reminder',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        visit_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        offset_days: {
            type: DataTypes.SMALLINT,
            allowNull: false,
        },
        scheduled_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        status: {
            type: DataTypes.STRING(10),
            allowNull: false,
        },
        attempts: {
            type: DataTypes.SMALLINT,
            allowNull: false,
            defaultValue: 0,
        },
        sent_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        tableName: 'reminders',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default Reminder;