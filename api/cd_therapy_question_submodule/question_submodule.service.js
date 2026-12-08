const { pool } = require('../../config/database');

module.exports = {
    createQuestionSubmodule: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_question_submodule_master 
            (quest_mod_slno, quest_submod_name, quest_submod_status, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.quest_mod_slno,
                data.quest_submod_name,
                data.quest_submod_status !== undefined ? data.quest_submod_status : 1,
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
            `SELECT quest_submodslno, quest_submod_name FROM therapy_question_submodule_master WHERE LOWER(quest_submod_name) = LOWER(?) AND quest_mod_slno = ?`,
            [data.quest_submod_name, data.quest_mod_slno],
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
            `SELECT quest_submodslno, quest_submod_name FROM therapy_question_submodule_master WHERE LOWER(quest_submod_name) = LOWER(?) AND quest_mod_slno = ? AND quest_submodslno != ?`,
            [data.quest_submod_name, data.quest_mod_slno, data.quest_submodslno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateQuestionSubmodule: (data, callBack) => {
        pool.query(
            `UPDATE therapy_question_submodule_master 
            SET quest_mod_slno = ?, quest_submod_name = ?, quest_submod_status = ?, edited_by = ?, edited_date = CURRENT_TIMESTAMP
            WHERE quest_submodslno = ?`,
            [
                data.quest_mod_slno,
                data.quest_submod_name,
                data.quest_submod_status !== undefined ? data.quest_submod_status : 1,
                data.edited_by || 1,
                data.quest_submodslno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionSubmodules: (callBack) => {
        pool.query(
            `SELECT s.quest_submodslno, s.quest_mod_slno, s.quest_submod_name, s.quest_submod_status, s.created_by, s.created_date, s.edited_by, s.edited_date,
                    m.quest_mod_name
            FROM therapy_question_submodule_master s
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            ORDER BY s.quest_submodslno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getSubmoduleByModuleId: (modSlno, callBack) => {
        pool.query(
            `SELECT s.quest_submodslno, s.quest_mod_slno, s.quest_submod_name, s.quest_submod_status, s.created_by, s.created_date, s.edited_by, s.edited_date,
                    m.quest_mod_name
            FROM therapy_question_submodule_master s
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            WHERE s.quest_mod_slno = ?
            ORDER BY s.quest_submodslno ASC`,
            [modSlno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionSubmoduleById: (id, callBack) => {
        pool.query(
            `SELECT s.quest_submodslno, s.quest_mod_slno, s.quest_submod_name, s.quest_submod_status, s.created_by, s.created_date, s.edited_by, s.edited_date,
                    m.quest_mod_name
            FROM therapy_question_submodule_master s
            LEFT JOIN therapy_question_module_master m ON s.quest_mod_slno = m.quest_mod_slno
            WHERE s.quest_submodslno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteQuestionSubmodule: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_question_submodule_master WHERE quest_submodslno = ?`,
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
