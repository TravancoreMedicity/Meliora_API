const { pool } = require('../../config/database');

module.exports = {
    createTherapist: (data, callBack) => {
        pool.query(
            `INSERT INTO therapist_master 
            (em_dept_id, em_dept_sec, therapist_desig, em_id, therapist_name, description, is_active, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.em_dept_id,
                data.em_dept_sec,
                data.therapist_desig || null,
                data.em_id,
                data.therapist_name,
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
            `SELECT therapist_master_id, therapist_name FROM therapist_master WHERE therapist_name = ?`,
            [data.therapist_name],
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
            `SELECT therapist_master_id, therapist_name FROM therapist_master WHERE therapist_name = ? AND therapist_master_id != ?`,
            [
                data.therapist_name,
                data.therapist_master_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateTherapist: (data, callBack) => {
        pool.query(
            `UPDATE therapist_master 
            SET em_dept_id = ?,
                em_dept_sec = ?,
                therapist_desig = ?,
                em_id = ?,
                therapist_name = ?,
                description = ?,
                is_active = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE therapist_master_id = ?`,
            [
                data.em_dept_id,
                data.em_dept_sec,
                data.therapist_desig || null,
                data.em_id,
                data.therapist_name,
                data.description || null,
                data.is_active !== undefined ? data.is_active : 1,
                data.edited_by || 1,
                data.therapist_master_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getEmployeeByNo: (em_no, callBack) => {
        pool.query(
            `SELECT em_id, em_no, em_name, em_department, em_dept_section, em_designation,
                dept_name, sec_name, desg_name
             FROM co_employee_master
             LEFT JOIN co_department_mast ON co_department_mast.dept_id = co_employee_master.em_department
             LEFT JOIN co_deptsec_mast ON co_deptsec_mast.sec_id = co_employee_master.em_dept_section
             LEFT JOIN co_designation ON co_designation.desg_slno = co_employee_master.em_designation
             WHERE em_no = ? AND em_status = 1`,
            [em_no],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapists: (callBack) => {
        pool.query(
            `SELECT 
                tm.therapist_master_id,
                tm.em_dept_id,
                tm.em_dept_sec,
                tm.therapist_desig,
                tm.em_id,
                tm.therapist_name,
                tm.description,
                tm.is_active,
                tm.created_by,
                tm.created_date,
                tm.edited_by,
                tm.edited_date,
                dept.dept_name,
                sec.sec_name,
                emp.em_no,
                emp.em_name,
                desg.desg_name
            FROM therapist_master tm
            LEFT JOIN co_department_mast dept ON tm.em_dept_id = dept.dept_id
            LEFT JOIN co_deptsec_mast sec ON tm.em_dept_sec = sec.sec_id
            LEFT JOIN co_employee_master emp ON tm.em_id = emp.em_id
            LEFT JOIN co_designation desg ON emp.em_designation = desg.desg_slno
            ORDER BY tm.therapist_name ASC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapistById: (id, callBack) => {
        pool.query(
            `SELECT 
                tm.therapist_master_id,
                tm.em_dept_id,
                tm.em_dept_sec,
                tm.therapist_desig,
                tm.em_id,
                tm.therapist_name,
                tm.description,
                tm.is_active,
                tm.created_by,
                tm.created_date,
                tm.edited_by,
                tm.edited_date,
                dept.dept_name,
                sec.sec_name,
                emp.em_no,
                emp.em_name,
                desg.desg_name
            FROM therapist_master tm
            LEFT JOIN co_department_mast dept ON tm.em_dept_id = dept.dept_id
            LEFT JOIN co_deptsec_mast sec ON tm.em_dept_sec = sec.sec_id
            LEFT JOIN co_employee_master emp ON tm.em_id = emp.em_id
            LEFT JOIN co_designation desg ON emp.em_designation = desg.desg_slno
            WHERE tm.therapist_master_id = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteTherapist: (id, callBack) => {
        pool.query(
            `DELETE FROM therapist_master WHERE therapist_master_id = ?`,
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
