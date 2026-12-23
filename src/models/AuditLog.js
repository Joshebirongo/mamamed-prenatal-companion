import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AuditLog = sequelize.define (
    'AuditLog',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            allowNull: false,
            autoIncrement: true
        },
        user_id: {
            type: DataTypes.BIGINT,
            allowNull: true,
        },
        action: {
            type: DataTypes.STRING(60),
            allowNull: false
        },
        entity: {
            type: DataTypes.STRING(60),
            allowNull: false
        },
        entity_id: {
            type: DataTypes.BIGINT,
            allowNull: true
        },
        old_value: {
            type: DataTypes.JSONB,
            allowNull: true
        },
        new_value: {
            type: DataTypes.JSONB,
            allowNull: true
        },
    },
    {
        tableName: "audit_logs",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at"
    }
);

export default AuditLog;