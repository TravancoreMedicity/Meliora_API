const { pool } = require('../../config/database');

module.exports = {
    // 1. Create or Save New Therapy Overall Summary
    createOverallSummary: (data, callBack) => {
        const {
            pt_no,
            mrdNo,
            assessment_date,
            date,
            overall_summary,
            summaryText,
            created_by = 1
        } = data;

        const validPtNo = String(pt_no || mrdNo || '').trim();
        const validDate = assessment_date || date ? new Date(assessment_date || date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const validSummary = overall_summary !== undefined ? overall_summary : (summaryText || '');

        if (!validPtNo) {
            return callBack(new Error("pt_no is required"));
        }

        // Check if an overall summary record already exists for this patient and date
        pool.query(
            `SELECT summary_slno FROM therapy_overall_summary WHERE pt_no = ? AND assessment_date = ?`,
            [validPtNo, validDate],
            (selectErr, selectResults) => {
                if (selectErr) {
                    console.error("Error checking existing therapy_overall_summary:", selectErr);
                    return callBack(selectErr);
                }

                if (selectResults && selectResults.length > 0) {
                    // Update existing record for the same date
                    const existingSlno = selectResults[0].summary_slno;
                    pool.query(
                        `UPDATE therapy_overall_summary 
                         SET overall_summary = ?, last_edited_date = CURRENT_TIMESTAMP(), last_edited_by = ? 
                         WHERE summary_slno = ?`,
                        [validSummary, created_by, existingSlno],
                        (updateErr, updateResults) => {
                            if (updateErr) {
                                console.error("Error updating therapy_overall_summary:", updateErr);
                                return callBack(updateErr);
                            }
                            return callBack(null, { insertId: existingSlno, affectedRows: updateResults.affectedRows, updated: true });
                        }
                    );
                } else {
                    // Insert new record
                    pool.query(
                        `INSERT INTO therapy_overall_summary 
                         (pt_no, assessment_date, overall_summary, create_date, created_by) 
                         VALUES (?, ?, ?, CURRENT_TIMESTAMP(), ?)`,
                        [validPtNo, validDate, validSummary, created_by],
                        (insertErr, insertResults) => {
                            if (insertErr) {
                                console.error("Error inserting into therapy_overall_summary:", insertErr);
                                return callBack(insertErr);
                            }
                            return callBack(null, { insertId: insertResults.insertId, affectedRows: insertResults.affectedRows, updated: false });
                        }
                    );
                }
            }
        );
    },

    // 2. Update existing Therapy Overall Summary by summary_slno
    updateOverallSummary: (summary_slno, data, callBack) => {
        const {
            overall_summary,
            summaryText,
            last_edited_by = 1
        } = data;

        const validSummary = overall_summary !== undefined ? overall_summary : (summaryText || '');

        pool.query(
            `UPDATE therapy_overall_summary 
             SET overall_summary = ?, last_edited_date = CURRENT_TIMESTAMP(), last_edited_by = ? 
             WHERE summary_slno = ?`,
            [validSummary, last_edited_by, summary_slno],
            (error, results) => {
                if (error) {
                    console.error("Error in updateOverallSummary service:", error);
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    // 3. Get overall summary records by Patient MRD / pt_no
    getOverallSummaryByPtNo: (pt_no, callBack) => {
        const validPtNo = String(pt_no || '').trim();
        pool.query(
            `SELECT 
                summary_slno, 
                pt_no, 
                DATE_FORMAT(assessment_date, '%Y-%m-%d') AS assessment_date, 
                overall_summary, 
                DATE_FORMAT(create_date, '%Y-%m-%d %H:%i:%s') AS create_date, 
                created_by, 
                DATE_FORMAT(last_edited_date, '%Y-%m-%d %H:%i:%s') AS last_edited_date, 
                last_edited_by 
             FROM therapy_overall_summary 
             WHERE pt_no = ? 
             ORDER BY assessment_date DESC, summary_slno DESC`,
            [validPtNo],
            (error, results) => {
                if (error) {
                    console.error("Error in getOverallSummaryByPtNo service:", error);
                    return callBack(error);
                }
                return callBack(null, results || []);
            }
        );
    },

    // 4. Get overall summary by summary_slno ID
    getOverallSummaryById: (summary_slno, callBack) => {
        pool.query(
            `SELECT 
                summary_slno, 
                pt_no, 
                DATE_FORMAT(assessment_date, '%Y-%m-%d') AS assessment_date, 
                overall_summary, 
                DATE_FORMAT(create_date, '%Y-%m-%d %H:%i:%s') AS create_date, 
                created_by, 
                DATE_FORMAT(last_edited_date, '%Y-%m-%d %H:%i:%s') AS last_edited_date, 
                last_edited_by 
             FROM therapy_overall_summary 
             WHERE summary_slno = ?`,
            [summary_slno],
            (error, results) => {
                if (error) {
                    console.error("Error in getOverallSummaryById service:", error);
                    return callBack(error);
                }
                return callBack(null, results && results[0] ? results[0] : null);
            }
        );
    },

    // 5. Delete overall summary by summary_slno
    deleteOverallSummary: (summary_slno, callBack) => {
        pool.query(
            `DELETE FROM therapy_overall_summary WHERE summary_slno = ?`,
            [summary_slno],
            (error, results) => {
                if (error) {
                    console.error("Error in deleteOverallSummary service:", error);
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    // 6. Get all overall summary records across all patients
    getAllOverallSummaries: (callBack) => {
        pool.query(
            `SELECT 
                summary_slno, 
                pt_no, 
                DATE_FORMAT(assessment_date, '%Y-%m-%d') AS assessment_date, 
                overall_summary, 
                DATE_FORMAT(create_date, '%Y-%m-%d %H:%i:%s') AS create_date, 
                created_by, 
                DATE_FORMAT(last_edited_date, '%Y-%m-%d %H:%i:%s') AS last_edited_date, 
                last_edited_by 
             FROM therapy_overall_summary 
             ORDER BY assessment_date DESC, summary_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    console.error("Error in getAllOverallSummaries service:", error);
                    return callBack(error);
                }
                return callBack(null, results || []);
            }
        );
    }
};

