const {
    createDevFollowUp,
    updateDevFollowUp,
    getAllDevFollowUpHistory,
    getDevFollowUpByPtNo,
    getDevFollowUpById,
    deleteDevFollowUp
} = require('./followup.service');

module.exports = {
    // Save new Development Assessment Follow-Up Form
    saveDevFollowUp: (req, res) => {
        const body = req.body;
        if (!body.pt_no && !body.mrdNo) {
            return res.status(200).json({
                success: 0,
                message: "Patient MRD Number (pt_no) is required"
            });
        }

        createDevFollowUp(body, (err, results) => {
            if (err) {
                console.error("Error in saveDevFollowUp controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error or insertion failed",
                    error: err.message || err
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Development Assessment Follow-Up Form saved successfully",
                data: results
            });
        });
    },

    // Update existing Development Assessment Follow-Up Form
    updateDevFollowUp: (req, res) => {
        const followupId = req.params.followupId || req.body.followup_id;
        const body = req.body;

        if (!followupId) {
            return res.status(200).json({
                success: 0,
                message: "Follow-up ID is required for update"
            });
        }

        updateDevFollowUp(followupId, body, (err, results) => {
            if (err) {
                console.error("Error in updateDevFollowUp controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error during update",
                    error: err.message || err
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Development Assessment Follow-Up Form updated successfully",
                data: results
            });
        });
    },

    // Fetch all Follow-Up History
    getAllDevFollowUpHistory: (req, res) => {
        getAllDevFollowUpHistory((err, results) => {
            if (err) {
                console.error("Error in getAllDevFollowUpHistory controller:", err);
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

    // Fetch Follow-Up Records by Patient MRD Number (pt_no)
    getDevFollowUpByPtNo: (req, res) => {
        const ptNo = req.query.pt_no || req.params.pt_no || req.body.pt_no;
        if (!ptNo) {
            return res.status(200).json({
                success: 0,
                message: "Patient MRD Number (pt_no) is required",
                data: []
            });
        }

        getDevFollowUpByPtNo(ptNo, (err, results) => {
            if (err) {
                console.error("Error in getDevFollowUpByPtNo controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database query error",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results || []
            });
        });
    },

    // Fetch Single Follow-Up Record by ID
    getDevFollowUpById: (req, res) => {
        const followupId = req.params.followupId || req.body.followup_id;
        if (!followupId) {
            return res.status(200).json({
                success: 0,
                message: "Follow-up ID is required"
            });
        }

        getDevFollowUpById(followupId, (err, result) => {
            if (err) {
                console.error("Error in getDevFollowUpById controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error"
                });
            }
            if (!result) {
                return res.status(200).json({
                    success: 0,
                    message: "Follow-up record not found"
                });
            }
            return res.status(200).json({
                success: 1,
                data: result
            });
        });
    },

    // Delete (Soft Delete) Development Assessment Follow-Up Form
    deleteDevFollowUp: (req, res) => {
        const followupId = req.params.followupId || req.body.followup_id;
        if (!followupId) {
            return res.status(200).json({
                success: 0,
                message: "Follow-up ID is required for deletion"
            });
        }

        deleteDevFollowUp(followupId, (err, results) => {
            if (err) {
                console.error("Error in deleteDevFollowUp controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error during deletion"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Development Assessment Follow-Up Form deleted successfully"
            });
        });
    }
};
