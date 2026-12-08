const {
    createQuestionSubmodule,
    checkInsertVal,
    checkUpdateVal,
    updateQuestionSubmodule,
    getQuestionSubmodules,
    getSubmoduleByModuleId,
    getQuestionSubmoduleById,
    deleteQuestionSubmodule
} = require('./question_submodule.service');
const { validateTherapyQuestionSubmodule } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createQuestionSubmodule: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionSubmodule.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 2,
                message: body_result.error.details[0].message
            });
        }

        checkInsertVal(body, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }

            const value = JSON.parse(JSON.stringify(results));
            if (Object.keys(value).length > 0) {
                logger.infologwindow("Question Submodule Name Already Exists for this Module");
                return res.status(200).json({
                    success: 7,
                    message: "Question Submodule Name Already Exists for this Module"
                });
            }

            createQuestionSubmodule(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Question Submodule Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateQuestionSubmodule: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionSubmodule.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 3,
                message: body_result.error.details[0].message
            });
        }

        checkUpdateVal(body, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }

            const value = JSON.parse(JSON.stringify(results));
            if (Object.keys(value).length > 0) {
                logger.infologwindow("Question Submodule Name Already Exists for this Module");
                return res.status(200).json({
                    success: 7,
                    message: "Question Submodule Name Already Exists for this Module"
                });
            }

            updateQuestionSubmodule(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                if (!results || results.affectedRows === 0) {
                    return res.status(200).json({
                        success: 0,
                        message: "Question Submodule Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Question Submodule Updated Successfully"
                });
            });
        });
    },

    getQuestionSubmodules: (req, res) => {
        getQuestionSubmodules((err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "No Records Found",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getSubmoduleByModuleId: (req, res) => {
        const modSlno = req.params.mod_slno;
        getSubmoduleByModuleId(modSlno, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "No Records Found for Module",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getQuestionSubmoduleById: (req, res) => {
        const id = req.params.id || req.body.quest_submodslno;
        getQuestionSubmoduleById(id, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results) {
                return res.status(200).json({
                    success: 0,
                    message: "No Record Found"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    deleteQuestionSubmodule: (req, res) => {
        const id = req.params.id || req.body.quest_submodslno;
        deleteQuestionSubmodule(id, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.affectedRows === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Question Submodule Deleted Successfully"
            });
        });
    }
};
