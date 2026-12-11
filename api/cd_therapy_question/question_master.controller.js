const {
    createQuestionMaster,
    updateQuestionMaster,
    getQuestionMasters,
    getQuestionBySubmoduleId,
    getQuestionsByModuleName,
    getQuestionById,
    deleteQuestionMaster
} = require('./question_master.service');
const { validateTherapyQuestionMaster } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createQuestionMaster: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionMaster.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 2,
                message: body_result.error.details[0].message
            });
        }

        createQuestionMaster(body, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Question Created Successfully",
                insertId: results.insertId
            });
        });
    },

    updateQuestionMaster: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyQuestionMaster.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 3,
                message: body_result.error.details[0].message
            });
        }

        updateQuestionMaster(body, (err, results) => {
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
                    message: "Question Not Found"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Question Updated Successfully"
            });
        });
    },

    getQuestionMasters: (req, res) => {
        getQuestionMasters((err, results) => {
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

    getQuestionBySubmoduleId: (req, res) => {
        const submodSlno = req.params.submod_slno;
        getQuestionBySubmoduleId(submodSlno, (err, results) => {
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
                    message: "No Records Found for Submodule",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getQuestionsByModuleName: (req, res) => {
        const modName = req.params.mod_name;
        getQuestionsByModuleName(modName, (err, results) => {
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
                    message: "No Records Found for Module Name",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getQuestionById: (req, res) => {
        const id = req.params.id || req.body.quest_slno;
        getQuestionById(id, (err, results) => {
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

    deleteQuestionMaster: (req, res) => {
        const id = req.params.id || req.body.quest_slno;
        deleteQuestionMaster(id, (err, results) => {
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
                message: "Question Deleted Successfully"
            });
        });
    }
};
