const { pool } = require('../../config/database');

module.exports = {
    createTherapyType: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_types 
            (therapy_name, description, is_active, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.therapy_name,
                data.description || null,
                data.is_active !== undefined ? data.is_active : 1,
                data.created_by || 1,
                data.edited_by || 1
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    checkInsertVal: (data, callBack) => {
        pool.query(
            `SELECT therapy_type_id, therapy_name FROM therapy_types WHERE therapy_name = ?`,
            [data.therapy_name],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    checkUpdateVal: (data, callBack) => {
        pool.query(
            `SELECT therapy_type_id, therapy_name FROM therapy_types WHERE therapy_name = ? AND therapy_type_id != ?`,
            [
                data.therapy_name,
                data.therapy_type_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateTherapyType: (data, callBack) => {
        pool.query(
            `UPDATE therapy_types 
            SET therapy_name = ?,
                description = ?,
                is_active = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE therapy_type_id = ?`,
            [
                data.therapy_name,
                data.description || null,
                data.is_active !== undefined ? data.is_active : 1,
                data.edited_by || 1,
                data.therapy_type_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyTypes: (callBack) => {
        pool.query(
            `SELECT 
                therapy_type_id,
                therapy_name,
                description,
                is_active,
                created_by,
                created_date,
                edited_by,
                edited_date
            FROM therapy_types 
            ORDER BY therapy_name ASC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyTypeById: (id, callBack) => {
        pool.query(
            `SELECT 
                therapy_type_id,
                therapy_name,
                description,
                is_active,
                created_by,
                created_date,
                edited_by,
                edited_date
            FROM therapy_types 
            WHERE therapy_type_id = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteTherapyType: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_types WHERE therapy_type_id = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    }
};
