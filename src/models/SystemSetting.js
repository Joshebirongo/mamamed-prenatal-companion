import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const SystemSetting = sequelize.define(
    'SystemSetting',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            allowNull: false,
            autoIncrement: true
        },
        setting_key: {
            type: DataTypes.STRING(60),
            allowNull: false,
            unique: true
        },
        setting_value: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        updated_by: {
            type: DataTypes.BIGINT,
            allowNull: true
        }
    },
    {
        tableName: 'system_settings',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
);

export default SystemSetting;