const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
const {
    createQuestionSubmodule,
    updateQuestionSubmodule,
    getQuestionSubmodules,
    getSubmoduleByModuleId,
    getQuestionSubmoduleById,
    deleteQuestionSubmodule
} = require('./question_submodule.controller');

router.post("/", checkToken, createQuestionSubmodule);
router.patch("/", checkToken, updateQuestionSubmodule);
router.get("/", checkToken, getQuestionSubmodules);
router.get("/module/:mod_slno", checkToken, getSubmoduleByModuleId);
router.get("/:id", checkToken, getQuestionSubmoduleById);
router.delete("/:id", checkToken, deleteQuestionSubmodule);

module.exports = router;
