const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
const {
    createTherapyType,
    updateTherapyType,
    getTherapyTypes,
    getTherapyTypeById,
    deleteTherapyType
} = require('./therapy_type.controller');

router.post("/", checkToken, createTherapyType);
router.patch("/", checkToken, updateTherapyType);
router.get("/", checkToken, getTherapyTypes);
router.get("/:id", checkToken, getTherapyTypeById);
router.delete("/:id", checkToken, deleteTherapyType);

module.exports = router;
