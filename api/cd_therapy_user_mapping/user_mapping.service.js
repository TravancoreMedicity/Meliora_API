const { pool } = require('../../config/database');

module.exports = {
    createUserMapping: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_user_mapping 
            (doc_map_slno, map_emp_id, status, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.doc_map_slno,
                data.map_emp_id,
                data.status !== undefined ? data.status : 1,
                data.created_by || 1,
                data.edited_by || null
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
            `SELECT usr_map_slno FROM therapy_user_mapping WHERE doc_map_slno = ? AND map_emp_id = ?`,
            [data.doc_map_slno, data.map_emp_id],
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
            `SELECT usr_map_slno FROM therapy_user_mapping WHERE doc_map_slno = ? AND map_emp_id = ? AND usr_map_slno != ?`,
            [data.doc_map_slno, data.map_emp_id, data.usr_map_slno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateUserMapping: (data, callBack) => {
        pool.query(
            `UPDATE therapy_user_mapping 
            SET doc_map_slno = ?,
                map_emp_id = ?,
                status = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE usr_map_slno = ?`,
            [
                data.doc_map_slno,
                data.map_emp_id,
                data.status !== undefined ? data.status : 1,
                data.edited_by || 1,
                data.usr_map_slno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getUserMappings: (callBack) => {
        pool.query(
            `SELECT 
                um.usr_map_slno,
                um.doc_map_slno,
                dm.do_code,
                doc_em.em_name AS doctor_name,
                doc_em.em_no AS doctor_emp_no,
                um.map_emp_id,
                map_em.em_name AS mapped_user_name,
                map_em.em_no AS mapped_user_emp_no,
                um.status,
                um.created_by,
                um.created_date,
                um.edited_by,
                um.edited_date
            FROM therapy_user_mapping um
            LEFT JOIN therapy_doctor_mapping dm ON dm.doc_map_slno = um.doc_map_slno
            LEFT JOIN co_employee_master doc_em ON doc_em.em_id = dm.em_id
            LEFT JOIN co_employee_master map_em ON map_em.em_id = um.map_emp_id
            ORDER BY um.usr_map_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getUserMappingById: (id, callBack) => {
        pool.query(
            `SELECT 
                um.usr_map_slno,
                um.doc_map_slno,
                dm.do_code,
                doc_em.em_name AS doctor_name,
                doc_em.em_no AS doctor_emp_no,
                um.map_emp_id,
                map_em.em_name AS mapped_user_name,
                map_em.em_no AS mapped_user_emp_no,
                um.status,
                um.created_by,
                um.created_date,
                um.edited_by,
                um.edited_date
            FROM therapy_user_mapping um
            LEFT JOIN therapy_doctor_mapping dm ON dm.doc_map_slno = um.doc_map_slno
            LEFT JOIN co_employee_master doc_em ON doc_em.em_id = dm.em_id
            LEFT JOIN co_employee_master map_em ON map_em.em_id = um.map_emp_id
            WHERE um.usr_map_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteUserMapping: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_user_mapping WHERE usr_map_slno = ?`,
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
