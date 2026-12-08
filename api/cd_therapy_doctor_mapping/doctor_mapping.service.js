const { pool } = require('../../config/database');

module.exports = {
    createDoctorMapping: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_doctor_mapping 
            (em_id, do_code, do_name, status, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                data.em_id,
                data.do_code,
                data.do_name || data.em_name || null,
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
            `SELECT doc_map_slno FROM therapy_doctor_mapping WHERE em_id = ? AND do_code = ?`,
            [data.em_id, data.do_code],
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
            `SELECT doc_map_slno FROM therapy_doctor_mapping WHERE em_id = ? AND do_code = ? AND doc_map_slno != ?`,
            [data.em_id, data.do_code, data.doc_map_slno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateDoctorMapping: (data, callBack) => {
        pool.query(
            `UPDATE therapy_doctor_mapping 
            SET em_id = ?,
                do_code = ?,
                do_name = ?,
                status = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE doc_map_slno = ?`,
            [
                data.em_id,
                data.do_code,
                data.do_name || data.em_name || null,
                data.status !== undefined ? data.status : 1,
                data.edited_by || 1,
                data.doc_map_slno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getDoctorMappings: (callBack) => {
        pool.query(
            `SELECT 
                dm.doc_map_slno,
                dm.em_id,
                em.em_no,
                dm.do_name AS em_name,
                dm.do_code,
                dm.do_name,
                dm.status,
                dm.created_by,
                dm.created_date,
                dm.edited_by,
                dm.edited_date
            FROM therapy_doctor_mapping dm
            LEFT JOIN co_employee_master em ON em.em_id = dm.em_id
            ORDER BY dm.doc_map_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getDoctorMappingById: (id, callBack) => {
        pool.query(
            `SELECT 
                dm.doc_map_slno,
                dm.em_id,
                em.em_no,
                COALESCE(dm.do_name, em.em_name) AS em_name,
                dm.do_code,
                dm.do_name,
                dm.status,
                dm.created_by,
                dm.created_date,
                dm.edited_by,
                dm.edited_date
            FROM therapy_doctor_mapping dm
            LEFT JOIN co_employee_master em ON em.em_id = dm.em_id
            WHERE dm.doc_map_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteDoctorMapping: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_doctor_mapping WHERE doc_map_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getDoctorEmployees: (callBack) => {
        pool.query(
            `SELECT 
                em_id, em_no, em_name, em_department, em_dept_section, em_designation,
                dept_name, sec_name, desg_name
             FROM co_employee_master
             LEFT JOIN co_department_mast ON co_department_mast.dept_id = co_employee_master.em_department
             LEFT JOIN co_deptsec_mast ON co_deptsec_mast.sec_id = co_employee_master.em_dept_section
             LEFT JOIN co_designation ON co_designation.desg_slno = co_employee_master.em_designation
             WHERE em_status = 1 AND co_employee_master.em_department = 100
             ORDER BY em_name ASC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    }
};
