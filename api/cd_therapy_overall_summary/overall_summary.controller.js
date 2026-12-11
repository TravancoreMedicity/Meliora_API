const {
    createOverallSummary,
    updateOverallSummary,
    getOverallSummaryByPtNo,
    getOverallSummaryById,
    deleteOverallSummary,
    getAllOverallSummaries
} = require('./overall_summary.service');

module.exports = {
    // Save new or upsert Therapy Overall Summary
    saveOverallSummary: (req, res) => {
        const body = req.body;
        if (!body.pt_no && !body.mrdNo) {
            return res.status(200).json({
                success: 0,
                message: "Patient MRD Number (pt_no) is required"
            });
        }

        createOverallSummary(body, (err, results) => {
            if (err) {
                console.error("Error in saveOverallSummary controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error or insertion failed",
                    error: err.message || err
                });
            }
            return res.status(200).json({
                success: 1,
                message: results.updated ? "Therapy Overall Summary updated successfully" : "Therapy Overall Summary saved successfully",
                data: results
            });
        });
    },

    // Update existing Therapy Overall Summary
    updateOverallSummary: (req, res) => {
        const summarySlno = req.params.summary_slno || req.body.summary_slno;
        const body = req.body;

        if (!summarySlno) {
            return res.status(200).json({
                success: 0,
                message: "Summary Serial Number (summary_slno) is required for update"
            });
        }

        updateOverallSummary(summarySlno, body, (err, results) => {
            if (err) {
                console.error("Error in updateOverallSummary controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error during update",
                    error: err.message || err
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy Overall Summary updated successfully",
                data: results
            });
        });
    },

    // Fetch Overall Summary by Patient MRD Number (pt_no)
    getOverallSummaryByPtNo: (req, res) => {
        const ptNo = req.query.pt_no || req.params.pt_no || req.body.pt_no;
        if (!ptNo) {
            return res.status(200).json({
                success: 0,
                message: "Patient MRD Number (pt_no) is required",
                data: []
            });
        }

        getOverallSummaryByPtNo(ptNo, (err, results) => {
            if (err) {
                console.error("Error in getOverallSummaryByPtNo controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results || []
            });
        });
    },

    // Fetch Overall Summary Record by summary_slno ID
    getOverallSummaryById: (req, res) => {
        const summarySlno = req.params.summary_slno || req.query.summary_slno;
        if (!summarySlno) {
            return res.status(200).json({
                success: 0,
                message: "Summary Serial Number (summary_slno) is required"
            });
        }

        getOverallSummaryById(summarySlno, (err, results) => {
            if (err) {
                console.error("Error in getOverallSummaryById controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results || null
            });
        });
    },

    // Delete Overall Summary Record by summary_slno
    deleteOverallSummary: (req, res) => {
        const summarySlno = req.params.summary_slno || req.body.summary_slno;
        if (!summarySlno) {
            return res.status(200).json({
                success: 0,
                message: "Summary Serial Number (summary_slno) is required"
            });
        }

        deleteOverallSummary(summarySlno, (err, results) => {
            if (err) {
                console.error("Error in deleteOverallSummary controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error during deletion"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy Overall Summary deleted successfully",
                data: results
            });
        });
    },

    // Fetch all Therapy Overall Summaries
    getAllOverallSummaries: (req, res) => {
        getAllOverallSummaries((err, results) => {
            if (err) {
                console.error("Error in getAllOverallSummaries controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results || []
            });
        });
    }
};
