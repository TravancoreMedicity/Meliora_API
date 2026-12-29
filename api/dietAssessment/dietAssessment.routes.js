const express = require("express");
const router = express.Router();

const dietAssessmentController = require("./dietAssessment.controller");


// CREATE
router.post(
    "/assessments",
    dietAssessmentController.createAssessment
);

// GET ALL BY PLAN
router.get(
    "/assessments/plan/:planId",
    dietAssessmentController.getAssessmentsByPlan
);

// GET SINGLE
router.get(
    "/assessments/:assessmentId",
    dietAssessmentController.getAssessmentById
);

// UPDATE
router.put(
    "/assessments/:assessmentId",
    dietAssessmentController.updateAssessment
);

// DELETE
router.delete(
    "/assessments/:assessmentId",
    dietAssessmentController.deleteAssessment
);

// ======================================================
// DIET INTAKE ROUTES
// ======================================================

// CREATE
router.post(
    "/intake",
    dietAssessmentController.createIntake
);

// GET BY PLAN
router.get(
    "/intake/plan/:planId",
    dietAssessmentController.getIntakesByPlan
);

// UPDATE
router.put(
    "/intake/:intakeId",
    dietAssessmentController.updateIntake
);

// DELETE
router.delete(
    "/intake/:intakeId",
    dietAssessmentController.deleteIntake
);

module.exports = router;