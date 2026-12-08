const { pool } = require('../../config/database');

module.exports = {
    createQuestionModule: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_question_module_master 
            (quest_mod_name, quest_mod_status, created_by, edited_by)
            VALUES (?, ?, ?, ?)`,
            [
                data.quest_mod_name,
                data.quest_mod_status !== undefined ? data.quest_mod_status : 1,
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
            `SELECT quest_mod_slno, quest_mod_name FROM therapy_question_module_master WHERE LOWER(quest_mod_name) = LOWER(?)`,
            [data.quest_mod_name],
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
            `SELECT quest_mod_slno, quest_mod_name FROM therapy_question_module_master WHERE LOWER(quest_mod_name) = LOWER(?) AND quest_mod_slno != ?`,
            [data.quest_mod_name, data.quest_mod_slno],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateQuestionModule: (data, callBack) => {
        pool.query(
            `UPDATE therapy_question_module_master 
            SET quest_mod_name = ?, quest_mod_status = ?, edited_by = ?, edited_date = CURRENT_TIMESTAMP
            WHERE quest_mod_slno = ?`,
            [
                data.quest_mod_name,
                data.quest_mod_status !== undefined ? data.quest_mod_status : 1,
                data.edited_by || 1,
                data.quest_mod_slno
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionModules: (callBack) => {
        pool.query(
            `SELECT quest_mod_slno, quest_mod_name, quest_mod_status, created_by, created_date, edited_by, edited_date 
            FROM therapy_question_module_master 
            ORDER BY quest_mod_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getQuestionModuleById: (id, callBack) => {
        pool.query(
            `SELECT quest_mod_slno, quest_mod_name, quest_mod_status, created_by, created_date, edited_by, edited_date 
            FROM therapy_question_module_master 
            WHERE quest_mod_slno = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteQuestionModule: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_question_module_master WHERE quest_mod_slno = ?`,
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
