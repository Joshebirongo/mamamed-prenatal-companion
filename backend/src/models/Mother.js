import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Mother = sequelize.define(
    'Mother',
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        clinic_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        full_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        phone: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },
        expected_due_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },
        status: {
            type: DataTypes.STRING(15),
            allowNull: false,
        },
    },
    {
        tableName: 'mothers',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default Mother;