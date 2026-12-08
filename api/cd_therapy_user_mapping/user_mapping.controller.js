const {
    createUserMapping,
    checkInsertVal,
    checkUpdateVal,
    updateUserMapping,
    getUserMappings,
    getUserMappingById,
    deleteUserMapping
} = require('./user_mapping.service');
const { validateTherapyUserMapping } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createUserMapping: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyUserMapping.validate(body);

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
                logger.infologwindow("User Mapping already exists for this Doctor Mapping and Employee");
                return res.status(200).json({
                    success: 7,
                    message: "User Mapping already exists for this Doctor Mapping and Employee"
                });
            }

            createUserMapping(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "User Mapping Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateUserMapping: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyUserMapping.validate(body);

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
                logger.infologwindow("User Mapping already exists for this Doctor Mapping and Employee");
                return res.status(200).json({
                    success: 7,
                    message: "User Mapping already exists for this Doctor Mapping and Employee"
                });
            }

            updateUserMapping(body, (err, results) => {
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
                        message: "User Mapping Record Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "User Mapping Updated Successfully"
                });
            });
        });
    },

    getUserMappings: (req, res) => {
        getUserMappings((err, results) => {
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

    getUserMappingById: (req, res) => {
        const id = req.params.id || req.body.usr_map_slno;
        getUserMappingById(id, (err, results) => {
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

    deleteUserMapping: (req, res) => {
        const id = req.params.id || req.body.usr_map_slno;
        deleteUserMapping(id, (err, results) => {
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
                message: "User Mapping Deleted Successfully"
            });
        });
    }
};
