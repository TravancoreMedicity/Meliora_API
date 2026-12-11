const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
const {
    createQuestionModule,
    updateQuestionModule,
    getQuestionModules,
    getQuestionModuleById,
    deleteQuestionModule
} = require('./question_module.controller');

router.post("/", checkToken, createQuestionModule);
router.patch("/", checkToken, updateQuestionModule);
router.get("/", checkToken, getQuestionModules);
router.get("/:id", checkToken, getQuestionModuleById);
router.delete("/:id", checkToken, deleteQuestionModule);

module.exports = router;
