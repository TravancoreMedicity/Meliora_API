const {
    createUserRights,
    checkInsertVal,
    checkUpdateVal,
    updateUserRights,
    getUserRights,
    getUserRightsById,
    deleteUserRights,
    getCdcMenuMaster
} = require('./user_rights.service');
const { validateTherapyUserRights } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createUserRights: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyUserRights.validate(body);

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
                logger.infologwindow("User Right for this menu already exists for employee");
                return res.status(200).json({
                    success: 7,
                    message: "User Right for this menu already exists for employee"
                });
            }

            createUserRights(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "User Right Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateUserRights: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyUserRights.validate(body);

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
                logger.infologwindow("User Right for this menu already exists for employee");
                return res.status(200).json({
                    success: 7,
                    message: "User Right for this menu already exists for employee"
                });
            }

            updateUserRights(body, (err, results) => {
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
                        message: "User Right Record Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "User Right Updated Successfully"
                });
            });
        });
    },

    getUserRights: (req, res) => {
        getUserRights((err, results) => {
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

    getUserRightsById: (req, res) => {
        const id = req.params.id || req.body.user_slno;
        getUserRightsById(id, (err, results) => {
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

    deleteUserRights: (req, res) => {
        const id = req.params.id || req.body.user_slno;
        deleteUserRights(id, (err, results) => {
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
                message: "User Right Deleted Successfully"
            });
        });
    },

    getCdcMenuMaster: (req, res) => {
        getCdcMenuMaster((err, results) => {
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
                    message: "No Menus Found",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    }
};
