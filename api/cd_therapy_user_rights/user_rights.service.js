const { pool } = require('../../config/database');

module.exports = {
    createUserRights: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_user_rights 
            (em_id, menuslno, status, created_usr, edited_usr)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.em_id,
                data.menuslno,
                data.status !== undefined ? data.status : 1,
                data.created_usr || 1,
                data.edited_usr || null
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
            `SELECT user_slno FROM therapy_user_rights WHERE em_id = ? AND menuslno = ?`,
            [data.em_id, data.menuslno],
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
            `SELECT user_slno FROM therapy_user_rights WHERE em_id = ? AND menuslno = ? AND user_slno != ?`,
            [data.em_id, data.menuslno, data.user_slno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateUserRights: (data, callBack) => {
        pool.query(
            `UPDATE therapy_user_rights 
            SET em_id = ?,
                menuslno = ?,
                status = ?,
                edited_usr = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE user_slno = ?`,
            [
                data.em_id,
                data.menuslno,
                data.status !== undefined ? data.status : 1,
                data.edited_usr || 1,
                data.user_slno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getUserRights: (callBack) => {
        pool.query(
            `SELECT 
                ur.user_slno,
                ur.em_id,
                em.em_name,
                em.em_no,
                ur.menuslno,
                mm.menu_name,
                ur.status,
                ur.created_usr,
                ur.created_date,
                ur.edited_usr,
                ur.edited_date
            FROM therapy_user_rights ur
            LEFT JOIN co_employee_master em ON em.em_id = ur.em_id
            LEFT JOIN menu_master mm ON mm.menu_slno = ur.menuslno
            ORDER BY ur.user_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getUserRightsById: (id, callBack) => {
        pool.query(
            `SELECT 
                ur.user_slno,
                ur.em_id,
                em.em_name,
                em.em_no,
                ur.menuslno,
                mm.menu_name,
                ur.status,
                ur.created_usr,
                ur.created_date,
                ur.edited_usr,
                ur.edited_date
            FROM therapy_user_rights ur
            LEFT JOIN co_employee_master em ON em.em_id = ur.em_id
            LEFT JOIN menu_master mm ON mm.menu_slno = ur.menuslno
            WHERE ur.user_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteUserRights: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_user_rights WHERE user_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getCdcMenuMaster: (callBack) => {
        pool.query(
            `SELECT menu_slno, menu_name FROM menu_master WHERE sub_module_slno = 32 AND menu_status = 1`,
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
