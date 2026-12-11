const {
    getTherapyPatients,
    getTherapyVisits,
    getTherapyVisitDetails,
    assignTherapy,
    setTherapyNotRequired,
    getTherapyAssignments,
    updateTherapyAssignment,
    startTherapySession,
    pauseTherapySession,
    restartTherapySession,
    completeTherapySession,
    getTherapyRoomLiveStatus,
    saveClinicalAssessment,
    getClinicalAssessmentsByDate,
    saveDevAssessment,
    getDevAssessmentsByDate,
    saveLestAssessment,
    getLestAssessmentsByDate,
    saveTdscAssessment,
    getTdscAssessmentsByDate,
    saveDenverAssessment,
    getDenverAssessmentsByDate,
    saveMChatAssessment,
    getMChatAssessmentsByDate,
    saveVsmsAssessment,
    getVsmsAssessmentsByDate,
    saveTabcAssessment,
    getTabcAssessmentsByDate,
    getAssignedPatientsByDate,
    saveOraclePatientsData,
    saveGrowthRecord,
    getGrowthRecordsByPatient,
    deleteGrowthRecord,
    saveParentVitals,
    getParentVitalsByPatient
} = require('./patient.service');

module.exports = {
    getTherapyPatients: (req, res) => {
        getTherapyPatients((err, results) => {
            if (err) {
                console.error("Error fetching therapy patients:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getTherapyVisits: (req, res) => {
        getTherapyVisits((err, results) => {
            if (err) {
                console.error("Error fetching therapy visits:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getTherapyVisitDetails: (req, res) => {
        getTherapyVisitDetails((err, results) => {
            if (err) {
                console.error("Error fetching therapy visit details:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    assignTherapy: (req, res) => {
        const body = req.body;
        assignTherapy(body, (err, results) => {
            if (err) {
                console.error("Error assigning therapy:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to assign therapy"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy assigned successfully",
                data: results
            });
        });
    },

    setTherapyNotRequired: (req, res) => {
        const body = req.body;
        setTherapyNotRequired(body, (err, results) => {
            if (err) {
                console.error("Error marking therapy not required:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to update therapy status"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy status updated to Not Required",
                data: results
            });
        });
    },

    getTherapyAssignments: (req, res) => {
        getTherapyAssignments((err, results) => {
            if (err) {
                console.error("Error fetching therapy assignments:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    updateTherapyAssignment: (req, res) => {
        const body = req.body;
        updateTherapyAssignment(body, (err, results) => {
            if (err) {
                console.error("Error updating therapy assignment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to update therapy assignment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy assignment updated successfully",
                data: results
            });
        });
    },

    startTherapySession: (req, res) => {
        const body = req.body;
        startTherapySession(body, (err, results) => {
            if (err) {
                console.error("Error starting therapy session:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to start therapy session"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy session started successfully",
                data: results
            });
        });
    },

    pauseTherapySession: (req, res) => {
        const body = req.body;
        pauseTherapySession(body, (err, results) => {
            if (err) {
                console.error("Error pausing therapy session:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to pause therapy session"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy session paused successfully",
                data: results
            });
        });
    },

    restartTherapySession: (req, res) => {
        const body = req.body;
        restartTherapySession(body, (err, results) => {
            if (err) {
                console.error("Error restarting therapy session:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to restart therapy session"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy session restarted successfully",
                data: results
            });
        });
    },

    completeTherapySession: (req, res) => {
        const body = req.body;
        completeTherapySession(body, (err, results) => {
            if (err) {
                console.error("Error completing therapy session:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to complete therapy session"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapy session completed successfully",
                data: results
            });
        });
    },

    getTherapyRoomLiveStatus: (req, res) => {
        getTherapyRoomLiveStatus((err, results) => {
            if (err) {
                console.error("Error fetching therapy room live status:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveClinicalAssessment: (req, res) => {
        const body = req.body;
        saveClinicalAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving clinical assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save clinical assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Clinical assessment saved successfully",
                data: results
            });
        });
    },

    getClinicalAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getClinicalAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching clinical assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveDevAssessment: (req, res) => {
        const body = req.body;
        saveDevAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving developmental assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save developmental assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Developmental assessment saved successfully",
                data: results
            });
        });
    },

    getDevAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getDevAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching developmental assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveLestAssessment: (req, res) => {
        const body = req.body;
        saveLestAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving LEST assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save LEST assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "LEST scale assessment saved successfully",
                data: results
            });
        });
    },

    getLestAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getLestAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching LEST scale assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getAssignedPatientsByDate: (req, res) => {
        const { date } = req.query;
        getAssignedPatientsByDate(date, (err, results) => {
            if (err) {
                console.error("Error fetching assigned patients by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveTdscAssessment: (req, res) => {
        const body = req.body;
        saveTdscAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving TDSC assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save TDSC assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "TDSC scale assessment saved successfully",
                data: results
            });
        });
    },

    getTdscAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getTdscAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching TDSC scale assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveDenverAssessment: (req, res) => {
        const body = req.body;
        saveDenverAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving Denver II assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save Denver II assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Denver II scale assessment saved successfully",
                data: results
            });
        });
    },

    getDenverAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getDenverAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching Denver II scale assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveMChatAssessment: (req, res) => {
        const body = req.body;
        saveMChatAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving M-CHAT assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save M-CHAT assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "M-CHAT-R screening assessment saved successfully",
                data: results
            });
        });
    },

    getMChatAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getMChatAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching M-CHAT assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveVsmsAssessment: (req, res) => {
        const body = req.body;
        saveVsmsAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving VSMS assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save VSMS assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "VSMS assessment saved successfully",
                data: results
            });
        });
    },

    getVsmsAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getVsmsAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching VSMS assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveTabcAssessment: (req, res) => {
        const body = req.body;
        saveTabcAssessment(body, (err, results) => {
            if (err) {
                console.error("Error saving TABC assessment:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save TABC assessment"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "TABC assessment saved successfully",
                data: results
            });
        });
    },

    getTabcAssessmentsByDate: (req, res) => {
        const { fromDate, toDate } = req.query;
        getTabcAssessmentsByDate(fromDate, toDate, (err, results) => {
            if (err) {
                console.error("Error fetching TABC assessments by date:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    saveOraclePatients: (req, res) => {
        const body = req.body;
        const patientList = body.patientList || body.data || body;
        saveOraclePatientsData(patientList, (err, results) => {
            if (err) {
                console.error("Error in saveOraclePatients controller:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database insertion error! Rollback executed.",
                    error: err.message
                });
            }
            return res.status(200).json({
                success: 1,
                message: results.message || "Successfully saved Oracle HIS patient records to database",
                data: results
            });
        });
    },

    saveGrowthRecord: (req, res) => {
        const body = req.body;
        saveGrowthRecord(body, (err, results) => {
            if (err) {
                console.error("Error saving growth record:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save growth record",
                    error: err.message
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Growth record saved successfully",
                data: results
            });
        });
    },

    getGrowthRecordsByPatient: (req, res) => {
        const { pt_no, mrdNo } = req.query;
        const patientNo = pt_no || mrdNo || null;
        getGrowthRecordsByPatient(patientNo, (err, results) => {
            if (err) {
                console.error("Error fetching growth records by patient:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database connection error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    deleteGrowthRecord: (req, res) => {
        const { growth_id } = req.params;
        deleteGrowthRecord(growth_id, (err, results) => {
            if (err) {
                console.error("Error deleting growth record:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to delete growth record"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Growth record deleted successfully",
                data: results
            });
        });
    },

    saveParentVitals: (req, res) => {
        const body = req.body;
        saveParentVitals(body, (err, results) => {
            if (err) {
                console.error("Error saving parent vitals:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Failed to save parent vitals to therapy_visits",
                    error: err.message
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Parent height & weight values saved successfully to therapy_visits",
                data: results
            });
        });
    },

    getParentVitalsByPatient: (req, res) => {
        const { pt_no, mrdNo } = req.query;
        const patientNo = pt_no || mrdNo || null;
        if (!patientNo) {
            return res.status(400).json({
                success: 0,
                message: "pt_no parameter is required"
            });
        }
        getParentVitalsByPatient(patientNo, (err, results) => {
            if (err) {
                console.error("Error fetching parent vitals by patient:", err);
                return res.status(500).json({
                    success: 0,
                    message: "Database error fetching parent vitals"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results || {}
            });
        });
    }
};
