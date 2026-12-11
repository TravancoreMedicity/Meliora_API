const { pool } = require('../../config/database');

module.exports = {
    createQuestionMaster: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_question_master 
            (quest_submodslno, quest_desc, quest_status, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.quest_submodslno,
                data.quest_desc,
                data.quest_status !== undefined ? data.quest_status : 1,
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

    updateQuestionMaster: (data, callBack) => {
        pool.query(
            `UPDATE therapy_question_master 
            SET quest_submodslno = ?, quest_desc = ?, quest_status = ?, edited_by = ?, edited_date = CURRENT_TIMESTAMP
            WHERE quest_slno = ?`,
            [
                data.quest_submodslno,
                data.quest_desc,
                data.quest_status !== undefined ? data.quest_status : 1,
                data.edited_by || 1,
                data.quest_slno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionMasters: (callBack) => {
        pool.query(
            `SELECT q.quest_slno, q.quest_submodslno, q.quest_desc, q.quest_status, q.created_by, q.created_date, q.edited_by, q.edited_date,
                    s.quest_submod_name, s.quest_mod_slno, m.quest_mod_name
            FROM therapy_question_master q
            LEFT JOIN therapy_question_submodule_master s ON q.quest_submodslno = s.quest_submodslno
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            ORDER BY q.quest_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionBySubmoduleId: (submodSlno, callBack) => {
        pool.query(
            `SELECT q.quest_slno, q.quest_submodslno, q.quest_desc, q.quest_status, q.created_by, q.created_date, q.edited_by, q.edited_date,
                    s.quest_submod_name, s.quest_mod_slno, m.quest_mod_name
            FROM therapy_question_master q
            LEFT JOIN therapy_question_submodule_master s ON q.quest_submodslno = s.quest_submodslno
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            WHERE q.quest_submodslno = ?
            ORDER BY q.quest_slno ASC`,
            [submodSlno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionsByModuleName: (modName, callBack) => {
        pool.query(
            `SELECT q.quest_slno, q.quest_submodslno, q.quest_desc, q.quest_status, q.created_by, q.created_date, q.edited_by, q.edited_date,
                    s.quest_submod_name, s.quest_mod_slno, m.quest_mod_name
            FROM therapy_question_master q
            LEFT JOIN therapy_question_submodule_master s ON q.quest_submodslno = s.quest_submodslno
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            WHERE LOWER(m.quest_mod_name) LIKE LOWER(?) AND q.quest_status = 1
            ORDER BY s.quest_submodslno ASC, q.quest_slno ASC`,
            [`%${modName}%`],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionById: (id, callBack) => {
        pool.query(
            `SELECT q.quest_slno, q.quest_submodslno, q.quest_desc, q.quest_status, q.created_by, q.created_date, q.edited_by, q.edited_date,
                    s.quest_submod_name, s.quest_mod_slno, m.quest_mod_name
            FROM therapy_question_master q
            LEFT JOIN therapy_question_submodule_master s ON q.quest_submodslno = s.quest_submodslno
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            WHERE q.quest_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteQuestionMaster: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_question_master WHERE quest_slno = ?`,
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
