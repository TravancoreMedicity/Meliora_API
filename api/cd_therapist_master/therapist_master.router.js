const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
const {
    createTherapist,
    updateTherapist,
    getEmployeeByNo,
    getTherapists,
    getTherapistById,
    deleteTherapist
} = require('./therapist_master.controller');

router.post("/", checkToken, createTherapist);
router.patch("/", checkToken, updateTherapist);
router.get("/empdetails/:em_no", checkToken, getEmployeeByNo);
router.get("/", checkToken, getTherapists);
router.get("/:id", checkToken, getTherapistById);
router.delete("/:id", checkToken, deleteTherapist);

module.exports = router;
