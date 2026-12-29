const dietAssessmentService = require("./dietAssessment.service");

// ======================================================
// COMMON RESPONSE HANDLER
// ======================================================

const handleError = (res, error) => {
    console.error("Diet Assessment Controller Error:", error);

    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.statusCode
            ? error.message
            : "Something went wrong. Please try again."
    });
};

// ======================================================
// CONTROLLER
// ======================================================

const dietAssessmentController = {

    // ==============================================
    // CREATE ASSESSMENT
    // ==============================================

    createAssessment: async (req, res) => {
        try {
            const result = await dietAssessmentService.createAssessment(
                req.body
            );

            return res.status(201).json({
                success: true,
                message: "Assessment created successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // GET ASSESSMENTS BY PLAN
    // ==============================================

    getAssessmentsByPlan: async (req, res) => {
        try {
            const result = await dietAssessmentService.getAssessmentsByPlan(
                req.params.planId
            );

            return res.status(200).json({
                success: true,
                message: "Assessments fetched successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // GET SINGLE ASSESSMENT
    // ==============================================

    getAssessmentById: async (req, res) => {
        try {
            const result = await dietAssessmentService.getAssessmentById(
                req.params.assessmentId
            );

            return res.status(200).json({
                success: true,
                message: "Assessment fetched successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // UPDATE ASSESSMENT
    // ==============================================

    updateAssessment: async (req, res) => {
        try {
            const result = await dietAssessmentService.updateAssessment(
                req.params.assessmentId,
                req.body
            );

            return res.status(200).json({
                success: true,
                message: "Assessment updated successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // DELETE ASSESSMENT
    // ==============================================

    deleteAssessment: async (req, res) => {
        try {
            const result = await dietAssessmentService.deleteAssessment(
                req.params.assessmentId
            );

            return res.status(200).json({
                success: true,
                message: "Assessment deleted successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // CREATE DIET INTAKE
    // ==============================================

    createIntake: async (req, res) => {
        try {
            const result = await dietAssessmentService.createIntake(
                req.body
            );

            return res.status(201).json({
                success: true,
                message: "Diet intake saved successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // GET DIET INTAKE BY PLAN
    // ==============================================

    getIntakesByPlan: async (req, res) => {
        try {
            const result = await dietAssessmentService.getIntakesByPlan(
                req.params.planId
            );

            return res.status(200).json({
                success: true,
                message: "Diet intake records fetched successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // UPDATE DIET INTAKE
    // ==============================================

    updateIntake: async (req, res) => {
        try {
            const result = await dietAssessmentService.updateIntake(
                req.params.intakeId,
                req.body
            );

            return res.status(200).json({
                success: true,
                message: "Diet intake updated successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    },

    // ==============================================
    // DELETE DIET INTAKE
    // ==============================================

    deleteIntake: async (req, res) => {
        try {
            const result = await dietAssessmentService.deleteIntake(
                req.params.intakeId
            );

            return res.status(200).json({
                success: true,
                message: "Diet intake deleted successfully",
                data: result
            });

        } catch (error) {
            return handleError(res, error);
        }
    }
};

module.exports = dietAssessmentController;