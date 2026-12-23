import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Consent = sequelize.define(
    'Consent',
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
        channel: {
            type: DataTypes.STRING(10),
            allowNull: false,
        },
        given_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        given_by: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        withdrawn_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        withdrawn_by: {
            type: DataTypes.BIGINT,
            allowNull: true,
        },
    },
    {
        tableName: 'consents',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default Consent;