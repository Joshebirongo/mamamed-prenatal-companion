import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Child = sequelize.define(
    'Child',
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
        birth_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
    },
    {
        tableName: 'children',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    }
);

export default Child;