const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
const {
    createQuestionMaster,
    updateQuestionMaster,
    getQuestionMasters,
    getQuestionBySubmoduleId,
    getQuestionsByModuleName,
    getQuestionById,
    deleteQuestionMaster
} = require('./question_master.controller');

router.post("/", checkToken, createQuestionMaster);
router.patch("/", checkToken, updateQuestionMaster);
router.get("/", checkToken, getQuestionMasters);
router.get("/submodule/:submod_slno", checkToken, getQuestionBySubmoduleId);
router.get("/modulename/:mod_name", checkToken, getQuestionsByModuleName);
router.get("/:id", checkToken, getQuestionById);
router.delete("/:id", checkToken, deleteQuestionMaster);

module.exports = router;
