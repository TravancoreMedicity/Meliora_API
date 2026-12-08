const {
    createTherapyRoom,
    checkInsertVal,
    checkUpdateVal,
    updateTherapyRoom,
    updateRoomStatus,
    getTherapyRooms,
    getTherapyRoomById,
    deleteTherapyRoom
} = require('./therapy_room.service');
const { validateTherapyRoom } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createTherapyRoom: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyRoom.validate(body);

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
                logger.infologwindow("Room Number Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Room Number Already Exists"
                });
            }

            createTherapyRoom(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapy Room Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateTherapyRoom: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyRoom.validate(body);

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
                logger.infologwindow("Room Number Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Room Number Already Exists"
                });
            }

            updateTherapyRoom(body, (err, results) => {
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
                        message: "Therapy Room Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapy Room Updated Successfully"
                });
            });
        });
    },

    updateStatusOnly: (req, res) => {
        const body = req.body;
        if (!body.room_id || !body.room_status) {
            return res.status(200).json({
                success: 2,
                message: "Room ID and Room Status are required"
            });
        }

        updateRoomStatus(body, (err, results) => {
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
                    message: "Therapy Room Not Found"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Room Status Updated Successfully"
            });
        });
    },

    getTherapyRooms: (req, res) => {
        getTherapyRooms((err, results) => {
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

    getTherapyRoomById: (req, res) => {
        const id = req.params.id || req.body.room_id;
        getTherapyRoomById(id, (err, results) => {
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

    deleteTherapyRoom: (req, res) => {
        const id = req.params.id || req.body.room_id;
        deleteTherapyRoom(id, (err, results) => {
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
                message: "Therapy Room Deleted Successfully"
            });
        });
    }
};
