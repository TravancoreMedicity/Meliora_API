const {
    createTherapyType,
    checkInsertVal,
    checkUpdateVal,
    updateTherapyType,
    getTherapyTypes,
    getTherapyTypeById,
    deleteTherapyType
} = require('./therapy_type.service');
const { validateTherapyType } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createTherapyType: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyType.validate(body);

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
                logger.infologwindow("Therapy Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Therapy Name Already Exists"
                });
            }

            createTherapyType(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapy Type Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateTherapyType: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyType.validate(body);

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
                logger.infologwindow("Therapy Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Therapy Name Already Exists"
                });
            }

            updateTherapyType(body, (err, results) => {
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
                        message: "Therapy Type Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapy Type Updated Successfully"
                });
            });
        });
    },

    getTherapyTypes: (req, res) => {
        getTherapyTypes((err, results) => {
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

    getTherapyTypeById: (req, res) => {
        const id = req.params.id || req.body.therapy_type_id;
        getTherapyTypeById(id, (err, results) => {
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

    deleteTherapyType: (req, res) => {
        const id = req.params.id || req.body.therapy_type_id;
        deleteTherapyType(id, (err, results) => {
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
                message: "Therapy Type Deleted Successfully"
            });
        });
    }
};
