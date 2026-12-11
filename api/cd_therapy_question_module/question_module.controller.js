const {
    createQuestionModule,
    checkInsertVal,
    checkUpdateVal,
    updateQuestionModule,
    getQuestionModules,
    getQuestionModuleById,
    deleteQuestionModule
} = require('./question_module.service');
const { validateTherapyQuestionModule } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createQuestionModule: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionModule.validate(body);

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
                logger.infologwindow("Question Module Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Question Module Name Already Exists"
                });
            }

            createQuestionModule(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Question Module Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateQuestionModule: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionModule.validate(body);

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
                logger.infologwindow("Question Module Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Question Module Name Already Exists"
                });
            }

            updateQuestionModule(body, (err, results) => {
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
                        message: "Question Module Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Question Module Updated Successfully"
                });
            });
        });
    },

    getQuestionModules: (req, res) => {
        getQuestionModules((err, results) => {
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

    getQuestionModuleById: (req, res) => {
        const id = req.params.id || req.body.quest_mod_slno;
        getQuestionModuleById(id, (err, results) => {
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

    deleteQuestionModule: (req, res) => {
        const id = req.params.id || req.body.quest_mod_slno;
        deleteQuestionModule(id, (err, results) => {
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
                message: "Question Module Deleted Successfully"
            });
        });
    }
};
